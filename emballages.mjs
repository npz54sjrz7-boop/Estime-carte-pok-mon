// Les vrais emballages, posés sur les modèles 3D. Une photo de trois quarts est redressée : sa face avant et sa tranche deviennent deux textures.
// Fiche d'un visuel : [chemin sur Poképédia, largeur d'origine, largeur ÷ hauteur de la face, face avant (4 coins) ou 0, tranche (4 coins) ou 0]
import { image, toile } from './boite.mjs';
const BASE = 'https://www.pokepedia.fr/images/';
export const DOS = 'https://www.pokepedia.fr/images/thumb/a/a0/Verso_d%27une_carte_JCC.png/500px-Verso_d%27une_carte_JCC.png'; // le vrai dos d'une carte
export const adresse = (v, l) => { if (v[0][0] === '/' || v[0].startsWith('data:')) return v[0]; const f = v[0].slice(v[0].lastIndexOf('/') + 1); return v[1] > l ? `${BASE}thumb/${v[0]}/${l}px-${f}` : BASE + v[0]; };
const gardees = new Map();
function lire(u) { if (!gardees.has(u)) { gardees.set(u, image(u).catch(e => { gardees.delete(u); throw e; })); if (gardees.size > 60) gardees.delete(gardees.keys().next().value); } return gardees.get(u); }
export const points = (i, l = i.width) => { const h = Math.round(i.height * l / i.width), c = toile(l, h, g => g.drawImage(i, 0, 0, l, h)); return { l, h, d: c.getContext('2d').getImageData(0, 0, l, h).data }; };
// Redresse le quadrilatère q (coins haut gauche, haut droit, bas droit, bas gauche, de 0 à 1) dans un rectangle de L sur H
export function redresser(P, q, L, H) {
  const [a, b, c, d] = [0, 1, 2, 3].map(i => [q[i * 2] * P.l, q[i * 2 + 1] * P.h]), x1 = b[0] - c[0], x2 = d[0] - c[0], x3 = a[0] - b[0] + c[0] - d[0], y1 = b[1] - c[1], y2 = d[1] - c[1], y3 = a[1] - b[1] + c[1] - d[1], k = x1 * y2 - x2 * y1, g = (x3 * y2 - x2 * y3) / k, h = (x1 * y3 - x3 * y1) / k, A = b[0] - a[0] + g * b[0], B = d[0] - a[0] + h * d[0], D = b[1] - a[1] + g * b[1], E = d[1] - a[1] + h * d[1];
  return toile(L, H, ctx => { const o = ctx.createImageData(L, H), T = o.data, S = P.d, W = P.l; for (let y = 0, n = 0; y < H; y++) for (let x = 0; x < L; x++, n += 4) { const u = (x + .5) / L, v = (y + .5) / H, w = g * u + h * v + 1, X = Math.max(0, Math.min(W - 1.01, (A * u + B * v + a[0]) / w - .5)), Y = Math.max(0, Math.min(P.h - 1.01, (D * u + E * v + a[1]) / w - .5)), i = X | 0, j = Y | 0, p = X - i, r = Y - j, m = (j * W + i) * 4, z = m + W * 4; for (let e = 0; e < 4; e++) T[n + e] = (S[m + e] * (1 - p) + S[m + 4 + e] * p) * (1 - r) + (S[z + e] * (1 - p) + S[z + 4 + e] * p) * r; } ctx.putImageData(o, 0, 0); combler(ctx, L, H); });
}
// Les coins restés vides prennent la couleur du bord
function combler(g, L, H) { const c = toile(8, 8, k => k.drawImage(g.canvas, 0, 0, 8, 8)), d = c.getContext('2d').getImageData(0, 0, 8, 8).data; let r = 0, v = 0, b = 0, n = 0; for (let i = 0; i < 256; i += 4) { const a = d[i + 3]; r += d[i] * a; v += d[i + 1] * a; b += d[i + 2] * a; n += a; } g.globalCompositeOperation = 'destination-over'; g.fillStyle = n ? `rgb(${r / n | 0},${v / n | 0},${b / n | 0})` : '#888'; g.fillRect(0, 0, L, H); g.globalCompositeOperation = 'source-over'; }
// Le contour d'un produit photographié de face (une Pokébox a des pans coupés)
function contour(i) {
  const { l: W, h: H, d } = points(i, 150), m = new Uint8Array(W * H).fill(1), F = [], vide = k => d[k * 4 + 3] < 110 || d[k * 4] > 247 && d[k * 4 + 1] > 247 && d[k * 4 + 2] > 247;
  for (let x = 0; x < W; x++) F.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) F.push(y * W, y * W + W - 1); while (F.length) { const k = F.pop(); if (!m[k] || !vide(k)) continue; m[k] = 0; const x = k % W; if (x) F.push(k - 1); if (x < W - 1) F.push(k + 1); if (k >= W) F.push(k - W); if (k < W * (H - 1)) F.push(k + W); }
  const P = []; for (let y = 0; y < H; y++) { let a = -1, b = -1, n = 0; for (let x = 0; x < W; x++) if (m[y * W + x]) { if (a < 0) a = x; b = x; n++; } if (n > 3) P.push([a, y], [b + 1, y], [a, y + 1], [b + 1, y + 1]); } if (P.length < 20) return null;
  P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const t = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), f = L => { const R = []; for (const p of L) { while (R.length > 1 && t(R.at(-2), R.at(-1), p) <= 0) R.pop(); R.push(p); } R.pop(); return R; }, E = [...f(P), ...f([...P].reverse())];
  const X = E.map(p => p[0]), Y = E.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); return { E: E.map(p => [(p[0] - x0) / (x1 - x0) - .5, .5 - (p[1] - y0) / (y1 - y0)]), b: [x0 / W, y0 / H, (x1 - x0) / W, (y1 - y0) / H], r: (x1 - x0) / (y1 - y0) };
}
// Chaque arête garde sa propre orientation, pour que la lumière dessine les pans. Sens inverse des aiguilles d'une montre.
function aretes(E) { let A = 0; E.forEach((p, i) => { const q = E[(i + 1) % E.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A < 0) E = [...E].reverse(); return E.flatMap((p, i) => { const q = E[(i + 1) % E.length], x = q[0] - p[0], y = q[1] - p[1], m = Math.hypot(x, y) || 1; return [[p[0], p[1], y / m, -x / m], [q[0], q[1], y / m, -x / m]]; }); }
// Le logo officiel, pour les faces qu'aucune photo ne montre
const LOGO = BASE + 'thumb/5/53/Logo_Pok%C3%A9mon.png/500px-Logo_Pok%C3%A9mon.png';
const logo = urlDe => lire(urlDe(LOGO)).catch(() => null);
// Une matière douce tirée d'une zone de l'image (x, y, l, h de 0 à 1) : les couleurs de la boîte, sans motif étiré
function matiere(i, z, n = 7) { const a = toile(n, n, g => { g.imageSmoothingQuality = 'high'; g.drawImage(i, z[0] * i.width, z[1] * i.height, Math.max(1, z[2] * i.width), Math.max(1, z[3] * i.height), 0, 0, n, n); }); return toile(64, 64, g => { g.imageSmoothingQuality = 'high'; g.drawImage(a, .5, .5, n - 1, n - 1, 0, 0, 64, 64); }); }
const moyenne = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let r = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) r[k] += d[i + k]; return r.map(x => x / (d.length / 4)); };
// La couleur la plus vive et la plus présente d'une image
export function vive(i) { const d = toile(40, 40, g => g.drawImage(i, 0, 0, 40, 40)).getContext('2d').getImageData(0, 0, 40, 40).data, S = Array.from({ length: 12 }, () => [0, 0, 0, 0]); for (let k = 0; k < d.length; k += 4) { const [a, b, c] = [d[k], d[k + 1], d[k + 2]], M = Math.max(a, b, c), m = Math.min(a, b, c), e = M - m; if (e < 50) continue; const h = M === a ? ((b - c) / e + 6) % 6 : M === b ? (c - a) / e + 2 : (a - b) / e + 4, s = S[Math.floor(h * 2) % 12]; s[0] += a * e; s[1] += b * e; s[2] += c * e; s[3] += e; } const s = S.sort((a, b) => b[3] - a[3])[0]; return s[3] ? toile(4, 4, g => { g.fillStyle = `rgb(${s.slice(0, 3).map(x => x / s[3] | 0).join(',')})`; g.fillRect(0, 0, 4, 4); }) : null; }
const clarte = c => c[0] * .3 + c[1] * .59 + c[2] * .11;
function lignes(g, s, l) { const R = []; let a = ''; for (const m of s.split(' ')) { const b = a ? a + ' ' + m : m; if (a && g.measureText(b).width > l) { R.push(a); a = m; } else a = b; } return a ? [...R, a] : R; }
// Le titre imprimé : blanc cerné de noir, comme sur les vraies boîtes
function titre(g, s, x, y, l, h, max = 2) { let c = h, L; for (; c > 7; c *= .93) { g.font = `800 ${c}px Poppins, system-ui, sans-serif`; L = lignes(g, s, l); if (L.length <= max && L.every(m => g.measureText(m).width <= l)) break; } g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; L.forEach((m, i) => { const Y = y + (i - (L.length - 1) / 2) * c * 1.08; g.lineWidth = c * .26; g.strokeStyle = '#0b0b14'; g.strokeText(m, x, Y); g.fillStyle = '#fff'; g.fillText(m, x, Y); }); return L.length * c * 1.08; }
function poserLogo(g, lo, x, y, l) { if (lo) g.drawImage(lo, x - l / 2, y - l * lo.height / lo.width / 2, l, l * lo.height / lo.width); }
// Une face qu'on ne voit pas : la couleur de la boîte, le logo et le nom
function face(g, L, H, m, lo, nom) {
  g.drawImage(m, 0, 0, L, H); const c = moyenne(m); g.fillStyle = `rgba(${c.map(x => x * .8 | 0).join(',')},.68)`; g.fillRect(0, 0, L, H); const d = g.createLinearGradient(0, 0, 0, H); d.addColorStop(0, '#fff1'); d.addColorStop(1, '#0003'); g.fillStyle = d; g.fillRect(0, 0, L, H); if (!nom) return;
  const debout = H > L * 2.2; g.save(); g.translate(L / 2, H / 2); if (debout) g.rotate(-Math.PI / 2); const a = debout ? H : L, b = debout ? L : H;
  if (a > b * 2) { const w = Math.min(a * .24, b * 1.5); poserLogo(g, lo, -a / 2 + a * .05 + w / 2, 0, w); titre(g, nom, a * .05 + w / 2, 0, a * .84 - w, b * .3); } else { poserLogo(g, lo, 0, -b * .25, Math.min(a * .55, b * .95)); titre(g, nom, 0, b * .17, a * .84, Math.min(a * .12, b * .15), 3); } g.restore();
}
// Le dessus d'une ETB reprend le logo de sa vraie tranche, posé sur le même fond
function dessusVrai(g, L, H, cote, T) { const k = Math.min(1, T[2] / T[1] * .95), h = k * cote.height, w = H * T[2] / (T[1] * k), b = cote.width * .12, x0 = (L - w) / 2; for (let x = x0, s = 1; x > -b * 2; s = -s) { const e = w * .12; x -= e; g.save(); g.translate(s > 0 ? x + e : x, 0); g.scale(-s, 1); g.drawImage(cote, 0, 0, b, h, 0, 0, e + .6, H); g.restore(); } for (let x = x0 + w, s = 1; x < L + b; s = -s) { const e = w * .12; g.save(); g.translate(s > 0 ? x + e : x, 0); g.scale(-s, 1); g.drawImage(cote, cote.width - b, 0, b, h, 0, 0, e + .6, H); g.restore(); x += e; } g.drawImage(cote, 0, 0, cote.width, h, x0, 0, w, H); }
// Tranche (à gauche) et dessus (à droite). La vraie tranche quand une photo la montre.
function bords(av, cote, T, genre, lo, nom) {
  const V = genre === 'bundle' && vive(av), q = 512 / Math.max(T[1], 1), nu = genre === 'pokebox' ? '' : nom, E = [Math.max(40, Math.round(T[2] * q * 1.6)), Math.round(T[1] * q * 1.6)], D = [Math.round(T[0] * q * 1.6), Math.max(40, Math.round(T[2] * q * 1.6))];
  return toile(1024, 512, g => { g.imageSmoothingQuality = 'high';
    g.drawImage(cote || toile(...E, (k, l, h) => { const a = V || matiere(av, [0, 0, .07, 1]); face(k, l, h, a, lo, nu); }), 0, 0, 512, 512);
    g.drawImage(toile(...D, (k, l, h) => { k.imageSmoothingQuality = 'high'; if (cote && genre === 'etb') dessusVrai(k, l, h, cote, T); else face(k, l, h, V || matiere(av, [0, 0, 1, .07]), lo, nu); }), 512, 0, 512, 512); });
}
// Le dos refait, quand personne ne l'a photographié : mêmes couleurs, vrais boosters, vrai contenu, mise en page des dos français
export async function dosRefait(av, T, o, urlDe) {
  const lo = await logo(urlDe), B = (await Promise.all((o.boosters || []).slice(0, 5).map(v => lire(urlDe(adresse(v, 300))).catch(() => null)))).filter(Boolean), r = T[0] / T[1], H = r > 1 ? Math.round(900 / r) : 900, L = Math.round(H * r), f = matiere(av, [0, .1, 1, .8]), cl = clarte(moyenne(f)), booster = o.genre === 'booster';
  return toile(L, H, g => {
    g.imageSmoothingQuality = 'high'; g.drawImage(f, 0, 0, L, H); if (cl > 170) { g.fillStyle = '#0000001c'; g.fillRect(0, 0, L, H); }
    const m = Math.min(L, H) * .045, t = H * .2, w = Math.min(L * .24, t * 1.9); poserLogo(g, lo, m + w / 2, t / 2, w); titre(g, o.nom, m + w + (L - m * 2 - w) / 2, t / 2, L - w - m * 3, t * .34);
    const y = t, h = H * .68; g.fillStyle = '#fffffff2'; g.beginPath(); g.roundRect(m, y, L - 2 * m, h, m * .9); g.fill(); g.lineWidth = Math.max(2, m * .12); g.strokeStyle = '#00000030'; g.stroke();
    const large = L > H * .9, zx = m * 1.7, zl = large ? L * .42 : L - m * 3.4, zy = y + m * .7, zh = large ? h - m * 1.4 : h * .44;
    if (!booster) { const b = B.length, n = b || 1, H2 = zh * (b ? .56 : 0), W2 = H2 * .54; B.forEach((i, j) => { g.save(); g.translate(zx + zl * (n === 1 ? .28 : .14 + .72 * j / (n - 1)), zy + H2 * .55); g.rotate(((j - (n - 1) / 2) * .09)); g.shadowColor = '#0006'; g.shadowBlur = 12; g.drawImage(i, -W2 / 2, -H2 / 2, W2, H2); g.restore(); });
      const k = Math.min(zl * .62 / av.width, zh * (b ? .5 : .9) / av.height), a = av.width * k, c = av.height * k; g.save(); g.shadowColor = '#0008'; g.shadowBlur = 16; g.drawImage(av, zx + zl / 2 - a / 2, zy + zh - c, a, c); g.restore(); }
    const tx = large && !booster ? zx + zl + m : zx, tl = L - m * 1.8 - tx, ty = large || booster ? zy + m * .5 : zy + zh + m * .7, place = y + h - ty - m; let c = Math.min(H * .05, L * .046); g.textAlign = 'left'; g.textBaseline = 'top'; g.fillStyle = '#17171c';
    for (;; c *= .93) { let hh = 0; const X = []; for (const [i, s] of [o.accroche, ...o.lignes.map(s => '• ' + s)].entries()) { g.font = `${i ? 500 : 800} ${c * (i ? 1 : 1.12)}px Poppins, system-ui, sans-serif`; for (const z of lignes(g, s, tl)) { X.push([g.font, z, hh]); hh += c * 1.42; } hh += c * (i ? .22 : .55); } if (hh <= place || c < 8) { for (const [p, z, yy] of X) { g.font = p; g.fillText(z, tx, ty + yy); } break; } }
    const by = y + h + m * .55, bh = H - by - m * .7; g.fillStyle = '#fff'; g.fillRect(L - m - bh * 2.1, by, bh * 2.1, bh); g.fillStyle = '#111'; for (let a = L - m - bh * 2, i = 0; a < L - m - bh * .12; i++) { const e = (1 + (i * 7 % 5) * .8) * bh / 70; g.fillRect(a, by + bh * .1, e, bh * .8); a += e + (1.4 + i * 5 % 4) * bh / 70; }
    titre(g, 'Jeu de cartes à collectionner', m + (L - m * 2 - bh * 2.1) / 2, by + bh / 2, (L - m * 2 - bh * 2.1) * .86, bh * .3, 1);
  });
}
const rogner = ([ax, ay, bx, by, cx, cy, dx, dy], k = .05) => { const m = (a, b) => a + (b - a) * k; return [m(ax, bx), m(ay, by), m(bx, ax), m(by, ay), m(cx, dx), m(cy, dy), m(dx, cx), m(dy, cy)]; };
// Rend { av, co, poly, decoupe } : les toiles à poser. urlDe relaie l'adresse de l'image.
export async function habiller(v, genre, net, urlDe, T = [1, 1, .3], nom = '') {
  const [i, lo] = await Promise.all([lire(urlDe(adresse(v, net ? 1000 : 500))), logo(urlDe)]), H = net ? 900 : 560, dim = r => r > 1 ? [H, Math.round(H / r)] : [Math.round(H * r), H];
  if (v[3]) { const P = points(i), [L, h] = dim(v[2]), av = redresser(P, v[3], L, h); return { av, co: bords(av, v[4] && redresser(P, rogner(v[4]), net ? 320 : 128, net ? 640 : 256), T, genre, lo, nom) }; }
  const c = contour(i), b = c?.b || [0, 0, 1, 1], [L, h] = dim(c?.r || i.width / i.height), coupe = genre === 'blister', av = toile(L, h, g => { g.drawImage(i, b[0] * i.width, b[1] * i.height, b[2] * i.width, b[3] * i.height, 0, 0, L, h); if (!coupe) combler(g, L, h); });
  return { av, co: genre === 'booster' || coupe ? null : bords(av, null, T, genre, lo, nom), poly: c && genre !== 'booster' && !coupe ? aretes(c.E) : null, decoupe: coupe };
}
// Le vrai dos. Celui des boosters français est imprimé en largeur : on le redresse dans le sens du sachet (R : largeur ÷ hauteur de la face)
export async function dos(v, urlDe, net, R = 0) {
  const i = await lire(urlDe(adresse(v, net ? 1000 : 300))), c = contour(i), b = c?.b || [0, 0, 1, 1], r = c?.r || i.width / i.height, tourne = R && (R < .8 && r > 1.2 || R > 1.2 && r < .8), G = net ? 900 : 300, L = Math.round(r > 1 ? G : G * r), h = Math.round(L / r), p = toile(L, h, g => { g.drawImage(i, b[0] * i.width, b[1] * i.height, b[2] * i.width, b[3] * i.height, 0, 0, L, h); combler(g, L, h); });
  return tourne ? toile(h, L, g => { g.translate(0, L); g.rotate(-Math.PI / 2); g.drawImage(p, 0, 0); }) : p;
}
