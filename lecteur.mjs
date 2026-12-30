// Lit le texte d'une photo de carte directement dans le navigateur (PP-OCRv4 + ONNX Runtime).
// La photo ne quitte pas l'appareil.
const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
const MODELES = 'https://cdn.jsdelivr.net/npm/@gutenye/ocr-models@1.4.2/assets/';
let pret;

// Les modèles (15 Mo, version figée) ne sont téléchargés qu'une fois par appareil
async function garder(u) {
  let c, r;
  try { c = await caches.open('lecteur-1'); r = await c.match(u); } catch {}
  if (r) return r;
  r = await fetch(u);
  if (!r.ok) throw Error('modele');
  if (c) await c.put(u, r.clone()).catch(() => {});
  return r;
}
const octets = async u => new Uint8Array(await (await garder(u)).arrayBuffer());

export function preparer() {
  return pret ??= (async () => {
    const ort = await import(ORT + 'ort.wasm.min.mjs');
    ort.env.wasm.wasmPaths = ORT;
    ort.env.wasm.numThreads = 1;
    const [det, rec, cles] = await Promise.all([
      octets(MODELES + 'ch_PP-OCRv4_det_infer.onnx').then(b => ort.InferenceSession.create(b)),
      octets(MODELES + 'ch_PP-OCRv4_rec_infer.onnx').then(b => ort.InferenceSession.create(b)),
      garder(MODELES + 'ppocr_keys_v1.txt').then(r => r.text())]);
    return { ort, det, rec, cles: ['', ...cles.split('\n').map(s => s.replace('\r', '')), ' '] };
  })().catch(e => { pret = null; throw e; });
}

function toile(l, h) { const c = self.document ? document.createElement('canvas') : new OffscreenCanvas(l, h); c.width = l; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; }
function decouper(src, x, y, l, h, L, H) { const [c, g] = toile(L, H); g.drawImage(src, x, y, l, h, 0, 0, L, H); return c; }
function tenseur(ort, c, moy, ec) {
  const { width: l, height: h } = c, d = c.getContext('2d').getImageData(0, 0, l, h).data, n = l * h, f = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) f[k * n + i] = (d[i * 4 + k] / 255 - moy[k]) / ec[k];
  return new ort.Tensor('float32', f, [1, 3, h, l]);
}

// Zones de texte d'une partie de l'image, en coordonnées de l'image, avec leur inclinaison
async function zones(m, src, x, y, l, h, grand) {
  const k = grand / Math.max(l, h), L = Math.max(32, Math.round(l * k / 32) * 32), H = Math.max(32, Math.round(h * k / 32) * 32);
  const sortie = await m.det.run({ [m.det.inputNames[0]]: tenseur(m.ort, decouper(src, x, y, l, h, L, H), [.485, .456, .406], [.229, .224, .225]) });
  const o = sortie[m.det.outputNames[0]].data, vu = new Uint8Array(L * H), liste = [];
  for (let i = 0; i < L * H; i++) {
    if (vu[i] || o[i] < .3) continue;
    const pile = [i]; vu[i] = 1;
    let a = L, b = 0, e = H, g = 0, n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
    while (pile.length) {
      const p = pile.pop(), X = p % L, Y = p / L | 0;
      n++; sx += X; sy += Y; sxx += X * X; sxy += X * Y;
      if (X < a) a = X; if (X > b) b = X; if (Y < e) e = Y; if (Y > g) g = Y;
      const voir = q => { if (!vu[q] && o[q] >= .3) { vu[q] = 1; pile.push(q); } };
      if (X) voir(p - 1); if (X < L - 1) voir(p + 1); if (Y) voir(p - L); if (Y < H - 1) voir(p + L);
    }
    const bl = b - a + 1, bh = g - e + 1;
    if (bh < 4 || bl < 6) continue;
    const marge = bh * .65, ex = l / L, ey = h / H, vx = sxx / n - (sx / n) ** 2;
    liste.push({ x: x + Math.max(0, a - marge) * ex, y: y + Math.max(0, e - marge) * ey, l: (bl + 2 * marge) * ex, h: (bh + 2 * marge) * ey,
      long: bl, pente: vx ? (sxy / n - sx * sy / n / n) / vx : 0 });
  }
  return liste;
}

// Numéro de promo complet : « SWSH020 », ou bien « SVP FR » et « 053 » lus tous les deux
function promo(l) {
  const b = l.filter(x => x.bas).map(x => x.texte);
  return /^\W*(SWSH|SM|XY|BW|HGSS|DP)\d{2,3}\W*$/.test(b[b.length - 1] || '') || b.some(t => /SVP|MEP/.test(t)) && b.some(t => /(^|\D)\d{3}\W*$/.test(t));
}

async function mots(m, src, z) {
  const L = Math.min(1600, Math.max(48, Math.round(48 * z.l / z.h)));
  const r = await m.rec.run({ [m.rec.inputNames[0]]: tenseur(m.ort, decouper(src, z.x, z.y, z.l, z.h, L, 48), [.5, .5, .5], [.5, .5, .5]) });
  const t = r[m.rec.outputNames[0]], [, T, C] = t.dims;
  let s = '', avant = 0;
  for (let k = 0; k < T; k++) {
    let bi = 0, bv = -1;
    for (let j = 0; j < C; j++) { const v = t.data[k * C + j]; if (v > bv) { bv = v; bi = j; } }
    if (bi && bi !== avant) s += m.cles[bi] ?? '';
    avant = bi;
  }
  return s.trim();
}

// vif : image de la caméra, lue avec des tailles réduites pour aller vite
export async function lire(fichier, vif) {
  const tout = vif === 'tout'; if (tout) vif = false; // lire aussi le milieu de la carte
  const G = vif ? 640 : 960;
  const m = await preparer();
  let im;
  try { im = await createImageBitmap(fichier); } catch { throw Error('photo'); }
  const k = Math.min(1, 2600 / Math.max(im.width, im.height));
  let [c, g] = toile(Math.round(im.width * k), Math.round(im.height * k));
  g.drawImage(im, 0, 0, c.width, c.height); im.close?.();
  // 1. Repérer la carte grâce à son texte, et la redresser
  let z = await zones(m, c, 0, 0, c.width, c.height, G);
  if (!z.length) return [];
  const pentes = z.filter(q => q.long > 60).map(q => q.pente).sort((a, b) => a - b), angle = Math.atan(pentes[pentes.length >> 1] || 0);
  if (Math.abs(angle) > .012 && Math.abs(angle) < .45) {
    const [d, q] = toile(c.width, c.height);
    q.translate(c.width / 2, c.height / 2); q.rotate(-angle); q.drawImage(c, -c.width / 2, -c.height / 2);
    c = d; z = await zones(m, c, 0, 0, c.width, c.height, G);
    if (!z.length) return [];
  }
  const x0 = Math.min(...z.map(q => q.x)), x1 = Math.max(...z.map(q => q.x + q.l)), y0 = Math.min(...z.map(q => q.y)), y1 = Math.max(...z.map(q => q.y + q.h));
  const mx = (x1 - x0) * .05, my = (y1 - y0) * .04, h = y1 - y0 + 2 * my;
  const X = Math.max(0, x0 - mx), l = Math.min(c.width, x1 + mx) - X, haut = Math.max(0, y0 - my), bas = Math.min(c.height, y1 + my);
  // 2. Relire de près le haut (nom) et le bas (numéro)
  const lignes = [];
  for (const [y, hh, taille] of tout ? [[haut, h * .3, 960], [haut + h * .45, h * .3, 960], [haut + h * .7, h * .32, 960]] : [[haut, h * .2, vif ? 640 : 960], [bas - h * .17, h * .17, vif ? 1120 : 1440]])
  {
    const q = await zones(m, c, X, y, l, Math.min(hh, c.height - y), taille);
    // Caméra : on lit d'abord les zones qui ont la forme d'un numéro, et on s'arrête dès qu'il est trouvé
    if (vif && y !== haut) q.sort((a, b) => Math.abs(a.l / a.h - 5) - Math.abs(b.l / b.h - 5));
    for (const w of q) {
      const t = await mots(m, c, w);
      if (t) lignes.push({ texte: t, bas: y !== haut });
      if (vif && y !== haut && /\d{1,3}[a-z]?\s?\/\s?[A-Z]{0,4}\d{2,3}(?!\d)/.test(t) || vif && promo(lignes)) break;
    }
  }
  return lignes;
}

// Étiquette d'un boîtier : tout le texte du haut de la photo, avec sa place et sa taille (de 0 à 1 dans l'image)
export async function lireEtiquette(fichier) {
  const m = await preparer(), im = await createImageBitmap(fichier), k = Math.min(1, 2600 / Math.max(im.width, im.height)); let [c, g] = toile(Math.round(im.width * k), Math.round(im.height * k)); g.drawImage(im, 0, 0, c.width, c.height); im.close?.();
  const partie = c.height > c.width * 1.15 ? .45 : c.height > c.width * .8 ? .5 : 1, haut = () => zones(m, c, 0, 0, c.width, c.height * partie, 1280); let z = await haut();
  const pentes = z.filter(q => q.long > 60).map(q => q.pente).sort((a, b) => a - b), angle = Math.atan(pentes[pentes.length >> 1] || 0);
  if (Math.abs(angle) > .012 && Math.abs(angle) < .45) { const [d, q] = toile(c.width, c.height); q.translate(c.width / 2, c.height / 2); q.rotate(-angle); q.drawImage(c, -c.width / 2, -c.height / 2); c = d; z = await haut(); }
  const lignes = []; for (const w of z.slice(0, 60)) { const t = await mots(m, c, w); if (t) lignes.push({ texte: t, x: w.x / c.width, y: w.y / c.height, l: w.l / c.width, h: w.h / c.height }); }
  return lignes;
}

// Chargé en arrière-plan (Worker) : la caméra et les boutons restent fluides pendant la lecture
if (!self.document) self.onmessage = async ({ data: { n, image, vif } }) => {
  try { const lignes = image ? await (vif === 'etiquette' ? lireEtiquette(image) : lire(image, vif)) : (await preparer(), []); image?.close?.(); self.postMessage({ n, lignes }); }
  catch (e) { self.postMessage({ n, erreur: e.message }); }
};
