// Reconnaissance d'un emballage scellé par son image. Des points précis (coins de lettres, de dessins, de logos) sont décrits puis retrouvés
// sur les vraies boîtes, même de biais, de loin ou avec un reflet. Tout se passe sur l'appareil, la photo n'est envoyée nulle part.
const FICHIER = '/boites-1.bin', NP = 120;
const toile = (a, b) => { const c = self.document ? document.createElement('canvas') : new OffscreenCanvas(a, b); c.width = a; c.height = b; return c; };
export function pixels(i, max) { const k = Math.min(1, max / Math.max(i.width, i.height)); let s = i, l = i.width, h = i.height; const L = Math.round(l * k), H = Math.round(h * k); while (l > L * 2) { l = Math.round(l / 2); h = Math.round(h / 2); const c = toile(l, h); c.getContext('2d').drawImage(s, 0, 0, l, h); s = c; } const c = toile(L, H), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#888'; g.fillRect(0, 0, L, H); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, L, H); return { l: L, h: H, d: g.getImageData(0, 0, L, H).data }; }
function gris(p) { const o = new Float32Array(p.l * p.h); for (let i = 0; i < o.length; i++) o[i] = .299 * p.d[i * 4] + .587 * p.d[i * 4 + 1] + .114 * p.d[i * 4 + 2]; return { l: p.l, h: p.h, d: o }; }
function reduire(a, k) { const l = Math.round(a.l / k), h = Math.round(a.h / k), d = new Float32Array(l * h), fx = a.l / l, fy = a.h / h; for (let y = 0; y < h; y++) { const Y = Math.min(a.h - 1.001, Math.max(0, (y + .5) * fy - .5)), j = Y | 0, v = Y - j; for (let x = 0; x < l; x++) { const X = Math.min(a.l - 1.001, Math.max(0, (x + .5) * fx - .5)), i = X | 0, u = X - i, q = j * a.l + i; d[y * l + x] = (a.d[q] * (1 - u) + a.d[q + 1] * u) * (1 - v) + (a.d[q + a.l] * (1 - u) + a.d[q + a.l + 1] * u) * v; } } return { l, h, d }; }
function flou(a) { const { l, h, d } = a, t = new Float32Array(l * h), o = new Float32Array(l * h); for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) { const q = y * l, e = i => d[q + Math.min(l - 1, Math.max(0, i))]; t[q + x] = (e(x - 2) + 4 * e(x - 1) + 6 * d[q + x] + 4 * e(x + 1) + e(x + 2)) / 16; } for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) { const e = j => t[Math.min(h - 1, Math.max(0, j)) * l + x]; o[y * l + x] = (e(y - 2) + 4 * e(y - 1) + 6 * t[y * l + x] + 4 * e(y + 1) + e(y + 2)) / 16; } return { l, h, d: o }; }
// 256 paires de points, tirées une fois pour toutes
const PAIRES = (() => { let s = 20270101; const r = () => (s = (s * 48271) % 2147483647) / 2147483647, g = () => { for (;;) { const v = Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(6.2831853 * r()) * 5.6; if (Math.abs(v) < 13) return v; } }; return Float32Array.from({ length: 1024 }, g); })();
// Coins de Harris, répartis sur toute l'image, à plusieurs échelles. Rend { n, x, y (pixels d'origine), D : 8 entiers par point }
export function points(p, max, echelles = 6) {
  let a = gris(p); const T = [], R = 16; let k = 1;
  for (let e = 0; e < echelles && Math.min(a.l, a.h) > 44; e++) {
    const f = flou(a), { l, h, d } = f, n = l * h, xx = new Float32Array(n), yy = new Float32Array(n), xy = new Float32Array(n);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < l - 1; x++) { const q = y * l + x, u = d[q + 1] - d[q - 1], v = d[q + l] - d[q - l]; xx[q] = u * u; yy[q] = v * v; xy[q] = u * v; }
    const A = flou({ l, h, d: xx }).d, B = flou({ l, h, d: yy }).d, C = flou({ l, h, d: xy }).d, H = new Float32Array(n); for (let q = 0; q < n; q++) { const t = A[q] + B[q]; H[q] = t > 4 ? (A[q] * B[q] - C[q] * C[q]) / t : 0; }
    for (let y = R; y < h - R; y++) for (let x = R; x < l - R; x++) { const q = y * l + x, v = H[q]; if (v < 2) continue; if (v <= H[q - 1] || v < H[q + 1] || v <= H[q - l] || v < H[q + l] || v <= H[q - l - 1] || v < H[q + l + 1] || v <= H[q - l + 1] || v < H[q + l - 1]) continue; T.push({ x, y, v: v / (k > 1 ? 1 : 1.15), f, k }); }
    a = reduire(a, 1.28); k *= 1.28;
  }
  // On garde les plus nets dans chaque case, pour couvrir toute la boîte
  const G = 7, cases = Array.from({ length: G * G }, () => []); for (const t of T) cases[Math.min(G - 1, t.y * t.k / p.h * G | 0) * G + Math.min(G - 1, t.x * t.k / p.l * G | 0)].push(t); for (const c of cases) c.sort((a, b) => b.v - a.v);
  const S = []; for (let r = 0; S.length < max; r++) { const t = cases.map(c => c[r]).filter(Boolean).sort((a, b) => b.v - a.v); if (!t.length) break; for (const z of t) if (S.length < max && !S.some(s => Math.abs(s.x * s.k - z.x * z.k) + Math.abs(s.y * s.k - z.y * z.k) < 2.5 * z.k && Math.abs(s.k / z.k - 1) < .1)) S.push(z); }
  const n = S.length, X = new Float32Array(n), Y = new Float32Array(n), D = new Uint32Array(n * 8);
  S.forEach((t, i) => { const { l, h, d } = t.f; let mx = 0, my = 0; for (let y = -12; y <= 12; y++) for (let x = -12; x <= 12; x++) if (x * x + y * y < 150) { const v = d[(t.y + y) * l + t.x + x]; mx += x * v; my += y * v; } const m = Math.hypot(mx, my) || 1, c = mx / m, s = my / m, lu = (u, v) => d[Math.min(h - 1, Math.max(0, Math.round(t.y + u * s + v * c))) * l + Math.min(l - 1, Math.max(0, Math.round(t.x + u * c - v * s)))]; for (let b = 0; b < 256; b++) if (lu(PAIRES[b * 4], PAIRES[b * 4 + 1]) < lu(PAIRES[b * 4 + 2], PAIRES[b * 4 + 3])) D[i * 8 + (b >> 5)] |= 1 << (b & 31); X[i] = (t.x + .5) * t.k; Y[i] = (t.y + .5) * t.k; });
  return { n, x: X, y: Y, D };
}
const bits = v => { v -= v >>> 1 & 0x55555555; v = (v & 0x33333333) + (v >>> 2 & 0x33333333); return Math.imul(v + (v >>> 4) & 0x0f0f0f0f, 0x01010101) >>> 24; };
// Transformation de la boîte de référence (0 à 1) vers la photo, d'après 4 points ou plus
function homographie(P) { const A = Array.from({ length: 8 }, () => new Float64Array(9)); for (const [x, y, u, v] of P) for (const r of [[x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]]) for (let i = 0; i < 8; i++) for (let j = 0; j < 9; j++) A[i][j] += r[i] * r[j]; for (let i = 0; i < 8; i++) { let m = i; for (let j = i + 1; j < 8; j++) if (Math.abs(A[j][i]) > Math.abs(A[m][i])) m = j; if (Math.abs(A[m][i]) < 1e-9) return null; [A[i], A[m]] = [A[m], A[i]]; for (let j = 0; j < 8; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let k = i; k < 9; k++) A[j][k] -= f * A[i][k]; } } return A.map((r, i) => r[8] / r[i]); }
const vers = (M, x, y) => { const w = M[6] * x + M[7] * y + 1; return [(M[0] * x + M[1] * y + M[2]) / w, (M[3] * x + M[4] * y + M[5]) / w, w]; };
function affine(a, b, c) { const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(d) < .004) return null; const f = k => { const p = ((b[k] - a[k]) * (c[1] - a[1]) - (c[k] - a[k]) * (b[1] - a[1])) / d, q = ((b[0] - a[0]) * (c[k] - a[k]) - (c[0] - a[0]) * (b[k] - a[k])) / d; return [p, q, a[k] - p * a[0] - q * a[1]]; }; const u = f(2), v = f(3); return [...u, ...v, 0, 0]; }
// Une forme plausible : convexe, à l'endroit, ni écrasée ni minuscule
function plausible(M, r, L) { const C = [[0, 0], [1, 0], [1, 1], [0, 1]].map(c => vers(M, ...c)); if (C.some(c => c[2] < .25 || c[2] > 4)) return 0; for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4], c = C[(i + 2) % 4]; if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) <= 0) return 0; } const e = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), l = (e(C[0], C[1]) + e(C[2], C[3])) / 2, h = (e(C[1], C[2]) + e(C[3], C[0])) / 2, q = l / h / r; return l > L * .09 && h > L * .09 && q > .4 && q < 1.7; }
function geometrie(P, r, L) { // P : [x, y (référence), u, v (photo)]
  if (P.length < 5) return null; let s = 7; const al = () => (s = (s * 48271) % 2147483647) % P.length, tour = Math.min(500, P.length * 24); let b = null, n = 0;
  for (let t = 0; t < tour; t++) { const M = affine(P[al()], P[al()], P[al()]); if (!M || !plausible(M, r, L)) continue; const l = Math.hypot(M[0], M[3]), e = Math.max(4, l * .035), e2 = e * e; let k = 0; for (const p of P) { const u = M[0] * p[0] + M[1] * p[1] + M[2] - p[2], v = M[3] * p[0] + M[4] * p[1] + M[5] - p[3]; if (u * u + v * v < e2) k++; } if (k > n) { n = k; b = { M, e }; } }
  if (n < 5) return null; let I = P.filter(p => { const [u, v] = vers(b.M, p[0], p[1]); return Math.hypot(u - p[2], v - p[3]) < b.e; }), M = b.M;
  for (let t = 0; t < 3 && I.length > 7; t++) { const H = homographie(I); if (!H || !plausible(H, r, L)) break; const J = P.filter(p => { const [u, v] = vers(H, p[0], p[1]); return Math.hypot(u - p[2], v - p[3]) < b.e * .8; }); if (J.length < I.length * .8) break; M = H; I = J; }
  return { M, I };
}
// Allure générale de la face, redressée en 48 x 48 : contours par direction (8 x 8 cases x 4), lumière (12 x 12), couleurs (6 x 6 x 3).
// Les contours ne dépendent pas du signe du contraste : un brillant qui s'inverse dans un reflet reste reconnu.
export const AL = 256 + 144 + 108; const GL = 48, lum = new Float32Array(GL * GL), rvb = new Float32Array(GL * GL * 3);
export function allure(p, M, o = new Float32Array(AL)) {
  o.fill(0); for (let j = 0; j < GL; j++) for (let i = 0; i < GL; i++) { const x = (i + .5) / GL, y = (j + .5) / GL; let u, v; if (M) { const w = M[6] * x + M[7] * y + 1; u = (M[0] * x + M[1] * y + M[2]) / w - .5; v = (M[3] * x + M[4] * y + M[5]) / w - .5; } else { u = x * p.l - .5; v = y * p.h - .5; } u = Math.min(p.l - 1.01, Math.max(0, u)); v = Math.min(p.h - 1.01, Math.max(0, v)); const a = u | 0, b = v | 0, f = u - a, g = v - b, q = (b * p.l + a) * 4, r = q + p.l * 4, k = j * GL + i; for (let c = 0; c < 3; c++) rvb[k * 3 + c] = (p.d[q + c] * (1 - f) + p.d[q + 4 + c] * f) * (1 - g) + (p.d[r + c] * (1 - f) + p.d[r + 4 + c] * f) * g; lum[k] = .299 * rvb[k * 3] + .587 * rvb[k * 3 + 1] + .114 * rvb[k * 3 + 2]; }
  for (let j = 0; j < GL; j++) for (let i = 0; i < GL; i++) { const k = j * GL + i; o[256 + (j >> 2) * 12 + (i >> 2)] += lum[k]; const c = 400 + ((j >> 3) * 6 + (i >> 3)) * 3, m = (rvb[k * 3] + rvb[k * 3 + 1] + rvb[k * 3 + 2]) / 3; for (let z = 0; z < 3; z++) o[c + z] += rvb[k * 3 + z] - m; if (i && j && i < GL - 1 && j < GL - 1) { const dx = lum[k + 1] - lum[k - 1], dy = lum[k + GL] - lum[k - GL], e = (Math.floor(j / 6) * 8 + Math.floor(i / 6)) * 4; o[e] += Math.abs(dx); o[e + 1] += Math.abs(dy); o[e + 2] += Math.abs(dx + dy) * .7071; o[e + 3] += Math.abs(dx - dy) * .7071; } }
  for (let i = 0; i < 256; i++) o[i] = Math.sqrt(o[i]);
  for (const [a, b, w] of [[0, 256, .72], [256, 400, .46], [400, 508, .52]]) { let m = 0, v = 1e-3; for (let i = a; i < b; i++) m += o[i]; m /= b - a; for (let i = a; i < b; i++) { o[i] -= m; v += o[i] * o[i]; } const k = w / Math.sqrt(v); for (let i = a; i < b; i++) o[i] *= k; } return o;
}
const ECH = 320, produit = (a, V, o) => { let t = 0; for (let i = 0; i < AL; i++) t += a[i] * V[o + i]; return t / ECH; };
export const ranger = a => Int8Array.from(a, v => Math.max(-127, Math.min(127, Math.round(v * ECH))));
// Les cadres possibles de la boîte : ce qui tranche avec le fond, à plusieurs seuils
function cadres(p) {
  const { l: w, h, d } = p, out = [], bd = [[], [], []], pose = (x, y) => { for (let c = 0; c < 3; c++) bd[c].push(d[(y * w + x) * 4 + c]); }; for (let x = 0; x < w; x++) { pose(x, 1); pose(x, h - 2); } for (let y = 0; y < h; y++) { pose(1, y); pose(w - 2, y); } const f = bd.map(l => l.sort((a, b) => a - b)[l.length >> 1]);
  for (const s of [18, 28, 42, 62]) { const M = new Uint8Array(w * h), vu = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) M[i] = Math.max(Math.abs(d[i * 4] - f[0]), Math.abs(d[i * 4 + 1] - f[1]), Math.abs(d[i * 4 + 2] - f[2])) > s ? 1 : 0;
    for (let i = 0; i < w * h; i++) { if (!M[i] || vu[i]) continue; const F = [i]; vu[i] = 1; for (let k = 0; k < F.length; k++) { const q = F[k], x = q % w; for (const [r, ok] of [[q - 1, x > 0], [q + 1, x < w - 1], [q - w, q >= w], [q + w, q < w * (h - 1)]]) if (ok && M[r] && !vu[r]) { vu[r] = 1; F.push(r); } } if (F.length < w * h * .05) continue;
      // Coins extrêmes en diagonale (boîte droite ou un peu tournée), et rectangle sans les 2 % de points qui dépassent
      const X = Int32Array.from(F, q => q % w).sort(), Y = Int32Array.from(F, q => q / w | 0).sort(), c = (a, b) => a[Math.min(a.length - 1, a.length * b | 0)], x0 = c(X, .015), x1 = c(X, .985) + 1, y0 = c(Y, .015), y1 = c(Y, .985) + 1; out.push([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
      const e = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => { let m = 1e9, r = 0; for (const q of F) { const v = a * (q % w) + b * (q / w | 0); if (v < m) { m = v; r = q; } } return [r % w + (a < 0 ? 1 : 0), (r / w | 0) + (b < 0 ? 1 : 0)]; }); out.push(e); } }
  return out;
}
const COINS = [[0, 0], [1, 0], [1, 1], [0, 1]], duQuad = Q => homographie(Q.map((c, i) => [...COINS[i], ...c]));
const forme = Q => { const e = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); return (e(Q[0], Q[1]) + e(Q[2], Q[3])) / (e(Q[1], Q[2]) + e(Q[3], Q[0]) || 1); };
// Cherche la boîte par son allure : [{ r, g : ressemblance, Q }]
function parAllure(p, { I, V }) {
  const H = cadres(p), N = I.length, best = new Float32Array(N), ou = new Array(N), o = new Float32Array(AL), essai = (Q, tous) => { const M = duQuad(Q); if (!M) return; allure(p, M, o); const q = forme(Q); for (let r = 0; r < N; r++) { if (!tous && Math.abs(Math.log(q / I[r].r)) > .36) continue; const t = produit(o, V, r * AL); if (t > best[r]) { best[r] = t; ou[r] = Q; } } };
  for (const Q of H) essai(Q); for (const r of [.55, .74, 1.17, 1.36, 1.75]) for (const s of [.5, .6, .72, .86, .98]) { const l = Math.min(p.l, p.h * r) * s, h = l / r, nx = Math.ceil((p.l - l) / (l * .13)) + 1, ny = Math.ceil((p.h - h) / (h * .13)) + 1; for (let a = 0; a < Math.min(nx, 6); a++) for (let b = 0; b < Math.min(ny, 6); b++) { const x = nx > 1 ? (p.l - l) * a / (Math.min(nx, 6) - 1) : 0, y = ny > 1 ? (p.h - h) * b / (Math.min(ny, 6) - 1) : 0; essai([[x, y], [x + l, y], [x + l, y + h], [x, y + h]]); } }
  // Les meilleures pistes sont recadrées finement, coin par coin
  const S = [...best.keys()].sort((a, b) => best[b] - best[a]).slice(0, 24).map(r => { let Q = ou[r], g = best[r]; if (!Q) return null; const note = K => { const M = duQuad(K); return M ? produit(allure(p, M, o), V, r * AL) : 0; }, T = Math.hypot(Q[2][0] - Q[0][0], Q[2][1] - Q[0][1]);
    for (const k of [.05, .022, .01]) for (let tour = 0; tour < 2; tour++) { const av = g; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const qui of [[0, 1, 2, 3], [0, 3], [1, 2], [0, 1], [2, 3], [0], [1], [2], [3]]) { const K = Q.map((c, i) => qui.includes(i) ? [c[0] + dx * k * T, c[1] + dy * k * T] : c), n = note(K); if (n > g) { g = n; Q = K; } } if (g === av) break; } return { r, g, Q }; }).filter(Boolean);
  return S.sort((a, b) => b.g - a.g);
}
// --- Les empreintes de référence ---
let pret;
async function charger() {
  let c, r; try { c = await caches.open('boites-1'); r = await c.match(FICHIER); } catch {}
  if (!r) { r = await fetch(FICHIER); if (!r.ok) throw Error('empreintes'); if (c) await c.put(FICHIER, r.clone()).catch(() => {}); } return ouvrir(await r.arrayBuffer());
}
export function ouvrir(b) { const [lon] = new Uint32Array(b, 0, 1), I = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, lon))), o = Math.ceil((4 + lon) / 4) * 4; let t = 0; for (const r of I) { r.o = t; t += r.n; } return { I, D: new Uint32Array(b, o, t * 8), P: new Uint8Array(b, o + t * 32, t * 2), V: new Int8Array(b, o + t * 34, I.length * AL) }; }
export const preparer = () => pret ??= charger().catch(e => { pret = null; throw e; });
// Rend les emballages les plus proches : [{ q : produits, n : points d'accord, c : accord des couleurs, s : note, M }]
export async function chercher(image, { max = 960, nb = 1100, seuil = 50 } = {}) {
  const gr = max / Math.max(image.width, image.height); if (gr > 1.15) { const c = toile(Math.round(image.width * gr), Math.round(image.height * gr)), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(image, 0, 0, c.width, c.height); image = c; }
  const ref = await preparer(), p = pixels(image, max), F = points(p, nb, 8), { I, D, P, V } = ref, N = F.n, E = F.D, R = [];
  for (let r = 0; r < I.length; r++) {
    const { o, n } = I[r], M = [];
    for (let i = o; i < o + n; i++) { let b = 999, b2 = 999, w = -1; const a = i * 8, a0 = D[a], a1 = D[a + 1], a2 = D[a + 2], a3 = D[a + 3], a4 = D[a + 4], a5 = D[a + 5], a6 = D[a + 6], a7 = D[a + 7];
      for (let j = 0, z = 0; j < N; j++, z += 8) { let d = bits(a0 ^ E[z]) + bits(a1 ^ E[z + 1]); if (d > 24) continue; d += bits(a2 ^ E[z + 2]) + bits(a3 ^ E[z + 3]); if (d > 42) continue; d += bits(a4 ^ E[z + 4]) + bits(a5 ^ E[z + 5]) + bits(a6 ^ E[z + 6]) + bits(a7 ^ E[z + 7]); if (d < b) { if (w < 0 || Math.hypot(F.x[w] - F.x[j], F.y[w] - F.y[j]) > 6) b2 = b; b = d; w = j; } else if (d < b2 && Math.hypot(F.x[w] - F.x[j], F.y[w] - F.y[j]) > 6) b2 = d; }
      if (w >= 0 && b < 72 && b < b2 * .88) M.push([P[i * 2] / 255, P[i * 2 + 1] / 255, F.x[w], F.y[w]]); }
    if (M.length > 4) R.push([r, M]);
  }
  const S = new Map(), pt = pixels(image, 240), k = p.l / pt.l, o = new Float32Array(AL);
  R.sort((a, b) => b[1].length / Math.sqrt(I[b[0]].n) - a[1].length / Math.sqrt(I[a[0]].n));
  for (const [r, M] of R.slice(0, 120)) { const g = geometrie(M, I[r].r, Math.max(p.l, p.h)); if (!g) continue; const G = new Set(g.I.map(m => (m[0] * 4 | 0) + 4 * (m[1] * 4 | 0))), m = g.M, pm = [m[0] / k, m[1] / k, m[2] / k, m[3] / k, m[4] / k, m[5] / k, m[6], m[7]]; S.set(r, { r, n: g.I.length, z: G.size, c: produit(allure(pt, pm, o), V, r * AL), g: 0, M: m }); }
  // Vérification guidée : la boîte est localisée, chaque détail est cherché là où il doit être. m : accords, moins ceux qu'on trouve par hasard au mauvais endroit
  const guider = (r, M) => { const { o: a, n } = I[r], [x0, y0] = vers(M, 0, 0), [x1, y1] = vers(M, 1, 1), R = Math.max(8, Math.hypot(x1 - x0, y1 - y0) * .035); let m = 0; for (const saut of [0, 17, 53]) for (let i = a; i < a + n; i++) { const e = a + (i - a + saut) % n, [u, v] = vers(M, P[e * 2] / 255, P[e * 2 + 1] / 255); for (let j = 0; j < N; j++) { if (Math.abs(F.x[j] - u) > R || Math.abs(F.y[j] - v) > R) continue; let d = 0; for (let z = 0; z < 8; z++) d += bits(D[i * 8 + z] ^ E[j * 8 + z]); if (d < seuil) { m += saut ? -.5 : 1; break; } } } return m; };
  for (const { r, g, Q } of parAllure(pt, ref)) { const s = S.get(r) || { r, n: 0, z: 0, c: 0 }; s.g = g; S.set(r, s); const M = duQuad(Q.map(c => [c[0] * k, c[1] * k])); if (M) s.m = guider(r, M); }
  for (const s of S.values()) if (s.M) s.m = Math.max(s.m || 0, guider(s.r, s.M));
  // n : points retrouvés au bon endroit, z : étendue, c et g : ressemblance générale
  return [...S.values()].map(s => { const a = Math.max(s.c, s.g); return { ...s, M: 0, q: I[s.r].q, a, s: Math.min(s.n, 50) / 12 * (.4 + Math.min(s.z, 10) / 16) * (.25 + Math.max(0, s.c)) + Math.max(0, a - .3) * 4 + Math.min(40, Math.max(0, (s.m || 0) - 2)) / 6 * Math.min(1, Math.max(0, (a - .35) * 4)) }; }).sort((a, b) => b.s - a.s).slice(0, 30);
}
export const reglages = { NP };
if (!self.document) self.onmessage = async ({ data: { n, image, reg } }) => { try { const r = image ? await chercher(image, reg) : (await preparer(), []); image?.close?.(); self.postMessage({ n, r }); } catch (e) { self.postMessage({ n, erreur: e.message }); } };
