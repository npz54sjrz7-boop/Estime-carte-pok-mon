// Recherche par image : compare ce que voit la caméra à l'empreinte visuelle de chaque carte du catalogue.
// Tout se passe sur l'appareil, l'image n'est envoyée nulle part.
const FICHIER = '/cartes-1.bin', W = 40, H = 56, CX = 132, F = 560;
let pret;

async function charger() {
  let c, r;
  try { c = await caches.open('oeil-1'); r = await c.match(FICHIER); } catch {}
  if (!r) { r = await fetch(FICHIER); if (!r.ok) throw Error('empreintes'); if (c) await c.put(FICHIER, r.clone()).catch(() => {}); }
  const b = await r.arrayBuffer(), [N, D] = new Int32Array(b, 0, 3), m = 12 + F * 4, e = m + D * F * 4;
  return { N, D, moy: new Float32Array(b, 12, F), M: new Float32Array(b, m, D * F), E: new Int8Array(b, e, N * D), ids: new TextDecoder().decode(new Uint8Array(b, e + N * D)).split('\n') };
}
export const preparer = () => pret ??= charger().catch(e => { pret = null; throw e; });

// Couleurs en 10 x 14 (luminosité et deux teintes) et contours en 5 x 7 cases x 4 directions
const y = new Float32Array(W * H);
function brut(p, o) {
  o.fill(0);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = (j * W + i) * 3, r = p[k], g = p[k + 1], b = p[k + 2], c = (j >> 2) * 10 + (i >> 2), l = .299 * r + .587 * g + .114 * b;
    y[j * W + i] = l; o[c] += l; o[140 + c] += r - g; o[280 + c] += (r + g) / 2 - b;
  }
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
    const a = j * W + i, dx = y[a + 1] - y[a - 1], dy = y[a + W] - y[a - W], c = 420 + ((j >> 3) * 5 + (i >> 3)) * 4;
    o[c] += Math.abs(dx); o[c + 1] += Math.abs(dy); o[c + 2] += Math.abs(dx + dy) * .7071; o[c + 3] += Math.abs(dx - dy) * .7071;
  }
  for (let i = 420; i < F; i++) o[i] = Math.sqrt(o[i]);
  for (const [a, b, w] of [[0, 140, 1], [140, 280, .7], [280, 420, .7], [420, 560, .8]]) {
    let m = 0, v = 1e-3; for (let i = a; i < b; i++) m += o[i]; m /= b - a;
    for (let i = a; i < b; i++) { o[i] -= m; v += o[i] * o[i]; }
    const k = w / Math.sqrt(v); for (let i = a; i < b; i++) o[i] *= k;
  }
}

// Repère la carte dans la photo : ce qui tranche avec la couleur du fond, prise sur les bords
function reperer(px, CX, CY) {
  const bord = [[], [], []], pose = (i, j) => { const q = (j * CX + i) * 4; for (let k = 0; k < 3; k++) bord[k].push(px[q + k]); };
  for (let i = 0; i < CX; i++) { pose(i, 1); pose(i, CY - 2); } for (let j = 0; j < CY; j++) { pose(1, j); pose(CX - 2, j); }
  const f = bord.map(l => l.sort((a, b) => a - b)[l.length >> 1]), out = [];
  for (const seuil of [30, 60]) {
    const X = new Array(CX).fill(0), Y = new Array(CY).fill(0);
    for (let j = 0; j < CY; j++) for (let i = 0; i < CX; i++) { const q = (j * CX + i) * 4; if (Math.max(Math.abs(px[q] - f[0]), Math.abs(px[q + 1] - f[1]), Math.abs(px[q + 2] - f[2])) > seuil) { X[i]++; Y[j]++; } }
    const bornes = l => { const m = Math.max(...l) * .3; return [l.findIndex(v => v > m), l.length - 1 - [...l].reverse().findIndex(v => v > m)]; };
    const [x0, x1] = bornes(X), [y0, y1] = bornes(Y), l = x1 - x0 + 1, h = y1 - y0 + 1;
    if (x0 < 0 || y0 < 0 || l < 25 || h < 35) continue;
    for (const s of [l / CX, h / 1.39 / CX]) for (const z of [.95, 1.01]) for (const a of [-.03, 0, .03]) for (const b of [-.03, 0, .03]) out.push([s * z, (x0 + x1 + 1) / 2 / CX - .5 + a * s, (y0 + y1 + 1) / 2 / CY - .5 + b * s * CX * 1.39 / CY]);
  }
  return out;
}

// large : photo quelconque, la carte peut être petite et décentrée ; sinon elle remplit à peu près le cadre
export async function voir(image, large) {
  const m = await preparer(), { N, D, moy, M, E } = m, CY = Math.round(CX * image.height / image.width);
  let src = image, l = image.width, h = image.height;
  const toile = (a, b) => { const c = self.document ? document.createElement('canvas') : new OffscreenCanvas(a, b); c.width = a; c.height = b; return c; };
  while (l > CX * 2) { const a = Math.round(l / 2), b = Math.round(h / 2), c = toile(a, b); c.getContext('2d').drawImage(src, 0, 0, a, b); src = c; l = a; h = b; }
  const c = toile(CX, CY), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, CX, CY);
  const px = g.getImageData(0, 0, CX, CY).data, vues = [];
  if (large) for (let s = .36; s <= 1.001; s *= 1.1) { const vh = s * CX * 1.39 / CY; if (vh > 1.08) break; const nx = Math.ceil((1 - s) / (s * .08)) + 1, ny = Math.ceil(Math.max(0, 1 - vh) / (vh * .08)) + 1; for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) vues.push([s, nx > 1 ? (a / (nx - 1) - .5) * (1 - s) : 0, ny > 1 ? (b / (ny - 1) - .5) * (1 - vh) : 0]); }
  else for (const s of [.67, .73, .79, .85, .91, .97]) for (const dx of [-.045, 0, .045]) for (const dy of [-.045, 0, .045]) vues.push([s, dx, dy]);
  const best = new Float32Array(N).fill(-1), p = new Float32Array(W * H * 3), o = new Float32Array(F), e = new Float32Array(D), ou = new Array(N);
  // Photo quelconque : beaucoup de positions, on commence par une carte sur quatre du catalogue pour trouver les bonnes positions
  const comparer = (v, pas) => {
    const [s, dx, dy] = v, vh = s * CX * 1.39 / CY; p.fill(0);
    for (let j = 0; j < H * 2; j++) { const Y = Math.min(CY - 1, Math.max(0, ((j + .5) / (H * 2) - .5) * vh * CY + (.5 + dy) * CY | 0)) * CX;
      for (let i = 0; i < W * 2; i++) { const q = (Y + Math.min(CX - 1, Math.max(0, ((i + .5) / (W * 2) - .5) * s * CX + (.5 + dx) * CX | 0))) * 4, k = ((j >> 1) * W + (i >> 1)) * 3; p[k] += px[q] / 4; p[k + 1] += px[q + 1] / 4; p[k + 2] += px[q + 2] / 4; } }
    brut(p, o); let n = 0, haut = -1;
    for (let d = 0; d < D; d++) { let t = 0; const b = d * F; for (let i = 0; i < F; i++) t += M[b + i] * (o[i] - moy[i]); e[d] = t; n += t * t; }
    n = 1 / (Math.sqrt(n) * 254 || 1); for (let d = 0; d < D; d++) e[d] *= n;
    for (let a = 0; a < N; a += pas) { let t = 0; const b = a * D; for (let d = 0; d < D; d++) t += E[b + d] * e[d]; if (t > best[a]) { best[a] = t; ou[a] = v; } if (t > haut) haut = t; }
    return haut;
  };
  if (large && vues.length > 60) {
    for (const v of reperer(px, CX, CY)) comparer(v, 1);
    if (best.reduce((a, b) => Math.max(a, b)) < .8) { const r = vues.map(v => [comparer(v, 12), v]).sort((a, b) => b[0] - a[0]).slice(0, 60); for (const [, v] of r) comparer(v, 1); }
    // Puis on ajuste le cadrage autour des meilleures pistes, de plus en plus finement
    for (const [p, max] of [[.05, 14], [.025, 4]]) {
      if (best.reduce((a, b) => Math.max(a, b)) > .92) break;
      const vus = new Set();
      for (const a of [...best.keys()].sort((a, b) => best[b] - best[a]).slice(0, 60)) {
        const v = ou[a], c = v.join(); if (vus.has(c)) continue; vus.add(c); if (vus.size > max) break;
        for (const k of [1 - p, 1, 1 + p]) for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) if (k !== 1 || x || y) comparer([v[0] * k, v[1] + x * v[0] * p * .8, v[2] + y * v[0] * p * .8 * CX * 1.39 / CY], 1);
      }
    }
  }
  else for (const v of vues) comparer(v, 1);
  const ordre = [...best.keys()].sort((a, b) => best[b] - best[a]).slice(0, 80), t = ordre[0];
  const jumelle = a => { let s = 0; for (let d = 0; d < D; d++) s += E[a * D + d] * E[t * D + d]; return s / 64516 > .8; };
  // s : ressemblance, j : même illustration que la première (réédition)
  return ordre.map(a => ({ id: m.ids[a], s: best[a], j: a === t || jumelle(a), v: ou[a] }));
}
// Ajuste finement le cadre (taille, position, inclinaison) sur une carte déjà reconnue, pour découper sa photo
export async function cadrer(image, id, v) {
  const { D, moy, M, E, ids } = await preparer(), a = ids.indexOf(id); if (a < 0) return v;
  const CY = Math.round(CX * image.height / image.width), c = self.document ? document.createElement('canvas') : new OffscreenCanvas(CX, CY); c.width = CX; c.height = CY;
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(image, 0, 0, CX, CY);
  const px = g.getImageData(0, 0, CX, CY).data, p = new Float32Array(W * H * 3), o = new Float32Array(F);
  const note = ([s, dx, dy, r]) => {
    const L = s * CX, cs = Math.cos(r), sn = Math.sin(r); p.fill(0);
    for (let j = 0; j < H * 2; j++) for (let i = 0; i < W * 2; i++) { const x = ((i + .5) / (W * 2) - .5) * L, z = ((j + .5) / (H * 2) - .5) * L * 1.39, X = Math.min(CX - 1, Math.max(0, x * cs - z * sn + (.5 + dx) * CX | 0)), Y = Math.min(CY - 1, Math.max(0, x * sn + z * cs + (.5 + dy) * CY | 0)), q = (Y * CX + X) * 4, k = ((j >> 1) * W + (i >> 1)) * 3; p[k] += px[q] / 4; p[k + 1] += px[q + 1] / 4; p[k + 2] += px[q + 2] / 4; }
    brut(p, o); let t = 0, m = 0; for (let d = 0; d < D; d++) { let e = 0; for (let i = 0; i < F; i++) e += M[d * F + i] * (o[i] - moy[i]); m += e * e; t += e * E[a * D + d]; } return t / (Math.sqrt(m) * 254 || 1);
  };
  let b = [v[0], v[1], v[2], 0], n = note(b);
  for (const k of [.03, .015, .008]) for (let tour = 0; tour < 3; tour++) { const avant = n; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) for (let q = 0; q < 3; q++) { const t = [...b]; t[i] += s * k; const m = note(t); if (m <= n) break; n = m; b = t; } if (n === avant) break; }
  return b;
}
if (!self.document) self.onmessage = async ({ data: { n, image, large, id, v } }) => {
  try { const r = id ? await cadrer(image, id, v) : image ? await voir(image, large) : (await preparer(), []); image?.close?.(); self.postMessage({ n, r }); }
  catch (e) { self.postMessage({ n, erreur: e.message }); }
};
