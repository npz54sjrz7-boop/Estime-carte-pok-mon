// Trouve la boîte sur ta photo : on apprend les couleurs du fond sur les bords, puis on cherche les quatre côtés droits de ce qui n'est pas le fond.
// Rend { q : coins (haut gauche, haut droit, bas droit, bas gauche, de 0 à 1), r : largeur ÷ hauteur } ou null si ce n'est pas net.
import { image } from './boite.mjs';
import { redresser, points } from './emballages.mjs';
const med = (l, p = .5) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
function pixels(i, L) { const k = L / Math.max(i.width, i.height), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); return { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data }; }
// Les points loin des couleurs du fond, regroupés ; on garde le plus gros groupe
function forme({ w, h, d }, force) {
  const B = [], e = Math.max(2, Math.round(Math.min(w, h) * .035)); for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (x < e || y < e || x >= w - e || y >= h - e) { const k = (y * w + x) * 4; B.push([d[k], d[k + 1], d[k + 2]]); }
  let C = [.1, .4, .6, .9].map(p => [...B].sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2])[Math.floor((B.length - 1) * p)]), N = []; const ec = (a, b) => { const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2], l = (x + y + z) / 3; return Math.sqrt(l * l * .55 + 1.6 * ((x - l) ** 2 + (y - l) ** 2 + (z - l) ** 2)); };
  for (let t = 0; t < 8; t++) { const S = C.map(() => [0, 0, 0, 0]); for (const b of B) { let m = 0, v = 1e9; C.forEach((c, i) => { const q = ec(b, c); if (q < v) { v = q; m = i; } }); S[m][0] += b[0]; S[m][1] += b[1]; S[m][2] += b[2]; S[m][3]++; } C = C.map((c, i) => S[i][3] ? S[i].slice(0, 3).map(x => x / S[i][3]) : c); N = S.map(s => s[3] / B.length); }
  C = C.filter((_, i) => N[i] > .08); const D = B.map(b => Math.min(...C.map(c => ec(b, c)))), seuil = Math.max(9, med(D, .85) * force), M = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) { const p = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]; M[i] = C.every(c => ec(p, c) > seuil) ? 1 : 0; }
  // Les fils et les ombres fines disparaissent, puis les trous sombres se referment
  const passe = (A, r, mini) => { const S = new Int32Array((w + 1) * (h + 1)), R = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0, s = 0; x < w; x++) { s += A[y * w + x]; S[(y + 1) * (w + 1) + x + 1] = S[y * (w + 1) + x + 1] + s; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = Math.max(0, x - r), b = Math.min(w, x + r + 1), c = Math.max(0, y - r), e = Math.min(h, y + r + 1); R[y * w + x] = S[e * (w + 1) + b] - S[c * (w + 1) + b] - S[e * (w + 1) + a] + S[c * (w + 1) + a] >= mini * (b - a) * (e - c) ? 1 : 0; } return R; };
  const O = passe(M, 2, .5), G = passe(passe(O, 4, .25), 4, .75), vu = new Uint8Array(w * h); let best = null;
  for (let i = 0; i < w * h; i++) { if (!G[i] || vu[i]) continue; const P = [i], L = []; vu[i] = 1; let cx = 0, cy = 0; while (P.length) { const q = P.pop(), x = q % w, y = q / w | 0; L.push(q); cx += x; cy += y; if (x && G[q - 1] && !vu[q - 1]) { vu[q - 1] = 1; P.push(q - 1); } if (x < w - 1 && G[q + 1] && !vu[q + 1]) { vu[q + 1] = 1; P.push(q + 1); } if (y && G[q - w] && !vu[q - w]) { vu[q - w] = 1; P.push(q - w); } if (y < h - 1 && G[q + w] && !vu[q + w]) { vu[q + w] = 1; P.push(q + w); } } const n = L.length, loin = Math.hypot(cx / n / w - .5, cy / n / h - .5), s = n * (1 - loin); if (!best || s > best.s) best = { s, L, n }; }
  return best;
}
// La droite qui passe par le plus de points du bord
function droite(P, pas, L) { let m = null; const n = P.length; if (n < 12) return null; for (let t = 0; t < 420; t++) { const a = P[(t * 7919) % n], b = P[(t * 104729 + 13) % n], dt = b[0] - a[0]; if (Math.abs(dt) < L * .25) continue; const k = (b[1] - a[1]) / dt; if (Math.abs(k) > .45) continue; const q = a[1] - k * a[0]; let s = 0; for (const p of P) { const e = Math.abs(p[1] - k * p[0] - q); if (e < pas) s += 1 - e / pas * .5; } if (!m || s > m.s) m = { s, k, q }; }
  if (!m) return null; const I = P.filter(p => Math.abs(p[1] - m.k * p[0] - m.q) < pas); let x = 0, y = 0, xx = 0, xy = 0; for (const [a, b] of I) { x += a; y += b; xx += a * a; xy += a * b; } const N = I.length, k = (N * xy - x * y) / (N * xx - x * x || 1); return { k, q: (y - k * x) / N, part: N / n }; }
export function cadrer(img) {
  const p = pixels(img, 420), { w, h } = p; let bon = null;
  for (const force of [1.5, 2.1, 1.1, 2.9]) {
    const f = forme(p, force); if (!f || f.n < w * h * .06) continue; const G = new Int32Array(h).fill(w), D = new Int32Array(h).fill(-1), T = new Int32Array(w).fill(h), B = new Int32Array(w).fill(-1); for (const q of f.L) { const x = q % w, y = q / w | 0; if (x < G[y]) G[y] = x; if (x > D[y]) D[y] = x; if (y < T[x]) T[x] = y; if (y > B[x]) B[x] = y; }
    const pts = (F, vide) => [...F].map((v, i) => [i, v]).filter(a => a[1] !== vide), g = droite(pts(G, w), 2.2, h * .6), d = droite(pts(D, -1), 2.2, h * .6), t = droite(pts(T, h), 2.2, w * .6), b = droite(pts(B, -1), 2.2, w * .6); if (!g || !d || !t || !b) continue;
    const X = (a, c) => { const y = (c.k * a.q + c.q) / (1 - c.k * a.k); return [a.k * y + a.q, y]; }, Q = [X(g, t), X(d, t), X(d, b), X(g, b)], l = (a, c) => Math.hypot(Q[a][0] - Q[c][0], Q[a][1] - Q[c][1]), l1 = l(0, 1), l2 = l(3, 2), h1 = l(0, 3), h2 = l(1, 2); if (Math.min(l1, l2, h1, h2) < Math.min(w, h) * .2 || Math.max(l1 / l2, l2 / l1, h1 / h2, h2 / h1) > 1.5 || Q.some(([x, y]) => x < -w * .06 || y < -h * .06 || x > w * 1.06 || y > h * 1.06)) continue;
    let A = 0; Q.forEach((a, i) => { const c = Q[(i + 1) % 4]; A += a[0] * c[1] - c[0] * a[1]; }); A = Math.abs(A) / 2; let dans = 0; const S = Q.map((a, i) => { const c = Q[(i + 1) % 4]; return [c[0] - a[0], c[1] - a[1], a[0], a[1]]; }); for (const q of f.L) { const x = q % w, y = q / w | 0; if (S.every(([u, v, a, c]) => u * (y - c) - v * (x - a) > -2)) dans++; }
    const plein = dans / A, note = Math.min(1, plein) * (dans / f.n) * (.4 + .6 * Math.min(g.part, d.part, t.part, b.part)) * (A > w * h * .93 ? .3 : 1); if (!bon || note > bon.note) bon = { note, plein, q: Q.flatMap(([x, y]) => [(x + .5) / w, (y + .5) / h]), r: (l1 + l2) / (h1 + h2) };
  }
  return bon && bon.note > .42 ? { ...bon, r: Math.round(Math.max(.3, Math.min(3.5, bon.r)) * 1000) / 1000 } : null;
}

// La photo d'un produit, réduite à la boîte : { v : fiche du visuel pour la 3D, url : image recadrée pour les listes }. Une seule fois par photo.
const faits = new Map();
export function boiteDe(x) {
  const c = x.img + (x.cq || ''); if (!faits.has(c)) faits.set(c, (async () => {
    const i = await image(x.img), z = x.cq ? { q: x.cq } : cadrer(i), q = z?.q || [0, 0, 1, 0, 1, 1, 0, 1], l = (a, b) => Math.hypot((q[a * 2] - q[b * 2]) * i.width, (q[a * 2 + 1] - q[b * 2 + 1]) * i.height), r = Math.max(.3, Math.min(3.5, (l(0, 1) + l(3, 2)) / (l(0, 3) + l(1, 2)))), G = 420;
    return { q, r, sur: !!z, v: [x.img, 1, r, q, 0], url: redresser(points(i), q, Math.round(r > 1 ? G : G * r), Math.round(r > 1 ? G / r : G)).toDataURL('image/jpeg', .82) };
  })().catch(e => { faits.delete(c); throw e; })); return faits.get(c);
}
