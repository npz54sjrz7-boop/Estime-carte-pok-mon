// Les vrais emballages, posés sur les modèles 3D. Une photo de trois quarts est redressée : sa face avant et sa tranche deviennent deux textures.
// Fiche d'un visuel : [chemin sur Poképédia, largeur d'origine, largeur ÷ hauteur de la face, face avant (4 coins) ou 0, tranche (4 coins) ou 0]
import { image, toile } from './boite.mjs';
const BASE = 'https://www.pokepedia.fr/images/';
export const DOS = 'https://www.pokepedia.fr/images/thumb/a/a0/Verso_d%27une_carte_JCC.png/500px-Verso_d%27une_carte_JCC.png'; // le vrai dos d'une carte
export const adresse = (v, l) => { if (v[0][0] === '/') return v[0]; const f = v[0].slice(v[0].lastIndexOf('/') + 1); return v[1] > l ? `${BASE}thumb/${v[0]}/${l}px-${f}` : BASE + v[0]; };
const gardees = new Map();
function lire(u) { if (!gardees.has(u)) { gardees.set(u, image(u).catch(e => { gardees.delete(u); throw e; })); if (gardees.size > 60) gardees.delete(gardees.keys().next().value); } return gardees.get(u); }
const points = (i, l = i.width) => { const h = Math.round(i.height * l / i.width), c = toile(l, h, g => g.drawImage(i, 0, 0, l, h)); return { l, h, d: c.getContext('2d').getImageData(0, 0, l, h).data }; };
// Redresse le quadrilatère q (coins haut gauche, haut droit, bas droit, bas gauche, de 0 à 1) dans un rectangle de L sur H
function redresser(P, q, L, H) {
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
// Tranche et dessus : la vraie tranche quand on la voit, sinon la bordure de la face avant qu'on prolonge
function bords(av, cote) { return toile(1024, 512, g => { const L = av.width, H = av.height; if (cote) g.drawImage(cote, 0, 0, 512, 512); else { g.drawImage(av, 2, 0, Math.max(2, L * .012), H, 0, 0, 512, 512); g.fillStyle = '#0003'; g.fillRect(0, 0, 512, 512); } g.drawImage(av, 0, 2, L, Math.max(2, H * .012), 512, 0, 512, 512); }); }
// Rend { av, co, poly, decoupe } : les toiles à poser. urlDe relaie l'adresse de l'image.
export async function habiller(v, genre, net, urlDe) {
  const i = await lire(urlDe(adresse(v, net ? 800 : 300))), H = net ? 900 : 380, dim = r => r > 1 ? [H, Math.round(H / r)] : [Math.round(H * r), H];
  if (v[3]) { const P = points(i), [L, h] = dim(v[2]), av = redresser(P, v[3], L, h); return { av, co: bords(av, v[4] && redresser(P, v[4], 128, 512)) }; }
  const c = contour(i), b = c?.b || [0, 0, 1, 1], [L, h] = dim(c?.r || i.width / i.height), coupe = genre === 'blister', av = toile(L, h, g => { g.drawImage(i, b[0] * i.width, b[1] * i.height, b[2] * i.width, b[3] * i.height, 0, 0, L, h); if (!coupe) combler(g, L, h); });
  return { av, co: genre === 'booster' || coupe ? null : bords(av), poly: c && genre !== 'booster' && !coupe ? aretes(c.E) : null, decoupe: coupe };
}
export async function dos(v, urlDe, net) { const i = await lire(urlDe(adresse(v, net ? 800 : 300))), c = contour(i), b = c?.b || [0, 0, 1, 1], L = net ? 640 : 300, h = Math.round(L / (c?.r || i.width / i.height)); return toile(L, h, g => { g.drawImage(i, b[0] * i.width, b[1] * i.height, b[2] * i.width, b[3] * i.height, 0, 0, L, h); combler(g, L, h); }); }
