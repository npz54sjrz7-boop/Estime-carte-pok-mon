// Mesures sur les photos d'une carte et calcul du score. Tout se passe sur l'appareil.
import { ETAPES, FAMILLES, MAX, AXES, MESURES, groupe } from '/controles.mjs';
const toile = (l, h) => { const c = document.createElement('canvas'); c.width = Math.round(l); c.height = Math.round(h); return c; };
const ctx = c => c.getContext('2d', { willReadFrequently: true });
const med = (l, q = .5) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : 0; };
export const pause = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });

// ---------- Score ----------
// Réponses : 1 conforme, .5 doute, 0 anomalie, rien si non vérifié.
// Une famille sans anomalie rapporte peu et de façon limitée ; une anomalie retire beaucoup ; une anomalie grave plafonne le score.
export function controles(type, x) { return ETAPES.map(e => ({ ...e, l: e.l.filter(k => k.ou.split(' ').includes(type) && MESURES[type].includes(k.id) && (!k.si || k.si(x))) })).filter(e => e.l.length); }
export function noter(type, x, rep) {
  const et = controles(type, x), axes = {}, noms = AXES[groupe(type)]; let fait = 0, tout = 0; const graves = [], doutes = [], manque = [];
  for (const a in noms) axes[a] = { nom: noms[a], L: 0, plaf: 100, fam: {}, vus: 0 };
  const etapes = et.map(e => {
    const A = axes[e.ax || 'A']; let s = 0, n = 0, t = 0;
    for (const k of e.l) {
      const v = rep[k.id]?.v, F = A.fam[k.f] ??= { plus: 0, sur: 0, moins: 0 }, ess = k.ess; F.sur += v == null ? k.c * .5 : k.c; t += k.c; // un contrôle non fait pèse moitié moins
      if (v == null) { if (ess) manque.push(k); continue; }
      n += k.c; s += k.c * v; A.vus++;
      // Proxy collé sur une vraie carte : dos et cœur sombre sont authentiques, ils ne rassurent presque plus
      if (v === 1) F.plus += k.c * (x.collage && ['verso', 'dosforme', 'dosbleu', 'dosbrille', 'tranche'].includes(k.id) ? .25 : 1); else { F.moins += k.c * (v ? .32 : .95); doutes.push([k, v]); }
      if (v < 1) A.plaf = Math.min(A.plaf, v ? ['scintille', 'zone'].includes(k.id) && x.collage && rep.epais?.v !== 1 ? 45 : k.gd || 80 : 60); // un doute ou une anomalie se voit toujours dans le score
      if (v === 0 && k.g) { A.plaf = Math.min(A.plaf, k.g); graves.push(k); }
    }
    fait += n; tout += t; return { nom: e.nom, cle: e.cle, ax: e.ax || 'A', l: e.l, pct: n ? Math.round(100 * s / n) : null, faits: e.l.filter(k => rep[k.id]?.v != null).length, coef: t };
  });
  // Sans gros plan net du texte noir, le contrôle le plus solide manque : pas de « très probablement authentique »
  const mat = rep.epais?.v === 1, avant = rep.scintille?.v === 1, max = x.collage && type === 'nue' ? mat && avant ? 88 : mat || rep.couche?.v === 1 ? avant ? 82 : 75 : avant ? 72 : 65 : type === 'nue' && rep.noir?.v == null || x.copie ? Math.min(80, MAX[type]) : MAX[type];
  for (const a in axes) { const A = axes[a]; for (const f in A.fam) { const F = A.fam[f]; A.L += (FAMILLES[f] || .5) * F.plus / F.sur - Math.min(5, F.moins); } A.score = A.vus ? Math.max(1, Math.round(Math.min(max, A.plaf, 100 / (1 + Math.exp(-A.L))))) : null; }
  // La modification ne compte que si on a regardé ; les autres axes manquants laissent le résultat non concluant
  const l = Object.entries(axes).filter(([, A]) => A.score != null), pire = l.sort((a, b) => a[1].score - b[1].score)[0], bas = l.filter(([a, A]) => a === 'A' || a !== 'M' || A.score < 50);
  const score = l.length ? Math.min(...(bas.length ? bas : l).map(([, A]) => A.score)) : null, couv = tout ? Math.round(100 * fait / tout) : 0, vide = Object.entries(axes).some(([a, A]) => A.score == null && a !== 'M');
  let ton, titre;
  if (score == null) { ton = 'vide'; titre = 'À toi de jouer'; }
  else {
    // On tranche toujours, sauf si presque rien n'a pu être comparé
    const faux = score < 50, sur = faux ? 100 - score : score, quoi = !faux ? 'authentique' : pire[0] === 'B' ? 'un faux slab' : pire[0] === 'C' ? 'pas la carte du certificat' : 'une contrefaçon';
    if (couv < 35 && !doutes.length) { ton = 'vide'; titre = 'Pas assez d\'images pour trancher'; }
    else { ton = faux ? 'faux' : score >= 70 ? 'vrai' : 'doute'; titre = (sur >= 85 ? 'Très probablement ' : sur >= 70 ? 'Probablement ' : 'Plutôt ') + quoi; }
  }
  return { score, couv, ton, titre, etapes, axes, graves, doutes, manque, max };
}

// ---------- Images ----------
export async function charger(f, max = 2400) {
  const b = await createImageBitmap(f), k = Math.min(1, max / Math.max(b.width, b.height)), c = toile(b.width * k, b.height * k), g = ctx(c); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, c.width, c.height); b.close?.(); return c;
}
function gris(c) { const d = ctx(c).getImageData(0, 0, c.width, c.height).data, o = new Float32Array(c.width * c.height); for (let i = 0; i < o.length; i++) o[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; return o; }
const reduire = (c, L) => { while (c.width > L * 2) { const p = toile(c.width / 2, c.height / 2); p.getContext('2d').drawImage(c, 0, 0, p.width, p.height); c = p; } const o = toile(L, c.height * L / c.width); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); return o; };
// Photo exploitable ? netteté (variance du laplacien, carreaux les plus nets), reflets brûlés, lumière
export function qualite(c, gros) {
  const r = c.width > 900 ? reduire(c, gros ? 900 : 760) : c, w = r.width, h = r.height, g = gris(r), T = 48, v = []; let clair = 0, m = 0;
  for (const x of g) { if (x > 250) clair++; m += x; }
  for (let y = 1; y + T < h; y += T) for (let x = 1; x + T < w; x += T) { let s = 0, q = 0, n = 0; for (let j = y; j < y + T; j++) for (let i = x; i < x + T; i++) { const p = j * w + i; if (g[p] > 248) continue; const l = 4 * g[p] - g[p - 1] - g[p + 1] - g[p - w] - g[p + w]; s += l; q += l * l; n++; } if (n > T * T / 2) v.push(q / n - (s / n) ** 2); }
  const net = med(v, .9), moy = m / g.length, blanc = clair / g.length;
  return { net, moy, blanc, pb: moy < 35 ? 'Trop sombre' : net < (gros ? 25 : 90) ? 'Floue' : blanc > .22 ? 'Trop de reflet blanc' : '' };
}

// Résolution d'un petit système linéaire
function resoudre(A, b) { const n = b.length; for (let i = 0; i < n; i++) { let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j; [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]]; if (Math.abs(A[i][i]) < 1e-12) return null; for (let j = i + 1; j < n; j++) { const k = A[j][i] / A[i][i]; for (let q = i; q < n; q++) A[j][q] -= k * A[i][q]; b[j] -= k * b[i]; } } const x = new Array(n); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j]; x[i] = s / A[i][i]; } return x; }
// Passage d'un plan à l'autre (perspective) à partir de points correspondants [x, y, X, Y]
export function perspective(P) {
  const A = Array.from({ length: 8 }, () => new Array(8).fill(0)), b = new Array(8).fill(0);
  for (const [x, y, X, Y, p = 1] of P) for (const [l, v] of [[[x, y, 1, 0, 0, 0, -x * X, -y * X], X], [[0, 0, 0, x, y, 1, -x * Y, -y * Y], Y]]) for (let i = 0; i < 8; i++) { b[i] += p * l[i] * v; for (let j = 0; j < 8; j++) A[i][j] += p * l[i] * l[j]; }
  const h = resoudre(A, b); return h && [...h, 1];
}
export const vers = (H, x, y) => { const w = H[6] * x + H[7] * y + 1; return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w]; };
// Redresse : H va du plan de la carte (0..1) vers la photo
export const RL = 480, RH = 670;
function redresser(d, W, H0, H, L = RL, Ht = RH) {
  const o = new Uint8ClampedArray(L * Ht * 4);
  for (let j = 0; j < Ht; j++) for (let i = 0; i < L; i++) { const [X, Y] = vers(H, (i + .5) / L, (j + .5) / Ht), x = X - .5, y = Y - .5, a = Math.floor(x), b = Math.floor(y), k = (j * L + i) * 4; if (a < 0 || b < 0 || a >= W - 1 || b >= H0 - 1) { o[k + 3] = 0; continue; } const u = x - a, v = y - b, q = (b * W + a) * 4; for (let c = 0; c < 3; c++) o[k + c] = (d[q + c] * (1 - u) + d[q + 4 + c] * u) * (1 - v) + (d[q + W * 4 + c] * (1 - u) + d[q + W * 4 + 4 + c] * u) * v; o[k + 3] = 255; }
  return o;
}
const enToile = (o, L = RL, H = RH) => { const c = toile(L, H); c.getContext('2d').putImageData(new ImageData(o, L, H), 0, 0); return c; };
export const vueNette = (c, H) => enToile(redresser(ctx(c).getImageData(0, 0, c.width, c.height).data, c.width, c.height, H, 960, 1340), 960, 1340);
function contours(o) { const g = new Float32Array(RL * RH), e = new Float32Array(RL * RH); for (let i = 0; i < g.length; i++) g[i] = o[i * 4 + 3] ? .299 * o[i * 4] + .587 * o[i * 4 + 1] + .114 * o[i * 4 + 2] : 0; for (let j = 1; j < RH - 1; j++) for (let i = 1; i < RL - 1; i++) { const p = j * RL + i; e[p] = Math.abs(g[p + 1] - g[p - 1]) + Math.abs(g[p + RL] - g[p - RL]); } return e; }
// Meilleure position d'un carreau de A dans B : [ressemblance, dx, dy]
function caler(A, B, x, y, T, R, pas = 1) {
  if (pas > 1 || R < 4) return calerA(A, B, x, y, T, R, pas, 0, 0);
  const g = calerA(A, B, x, y, T, R, 2, 0, 0); return g && calerA(A, B, x, y, T, 1, 1, g[1], g[2]);
}
function calerA(A, B, x, y, T, R, pas, ox, oy) {
  let ma = 0, va = 0; const n = (T / pas) ** 2; for (let j = 0; j < T; j += pas) for (let i = 0; i < T; i += pas) ma += A[(y + j) * RL + x + i]; ma /= n; for (let j = 0; j < T; j += pas) for (let i = 0; i < T; i += pas) va += (A[(y + j) * RL + x + i] - ma) ** 2;
  if (va / n < 20) return null; let b = [-1, 0, 0];
  for (let dy = oy - R; dy <= oy + R; dy += pas) for (let dx = ox - R; dx <= ox + R; dx += pas) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X + T > RL || Y + T > RH) continue; let m = 0, s = 0, v = 0; for (let j = 0; j < T; j += pas) for (let i = 0; i < T; i += pas) { const q = B[(Y + j) * RL + X + i]; m += q; v += q * q; s += q * (A[(y + j) * RL + x + i] - ma); } const e = s / Math.sqrt(va * Math.max(1, v - m * m / n)); if (e > b[0]) b = [e, dx, dy]; }
  return b;
}
// Superpose la photo à une référence : H de départ approximatif, puis affiné par petits carreaux
export async function superposer(photo, H, ref, vite) {
  const W = photo.width, Ht = photo.height, d = ctx(photo).getImageData(0, 0, W, Ht).data, r = toile(RL, RH); const rg = ctx(r); rg.imageSmoothingQuality = 'high'; rg.drawImage(ref, 0, 0, RL, RH);
  const ro = rg.getImageData(0, 0, RL, RH).data, A = contours(ro); let o, B, l;
  for (const [T, R, pas] of vite ? [[80, 20, 4], [64, 6, 2]] : [[80, 20, 2], [64, 8, 1], [48, 5, 1]]) {
    o = redresser(d, W, Ht, H); B = contours(o); l = [];
    for (let y = 4; y + T < RH - 3; y += T * .75 | 0) for (let x = 4; x + T < RL - 3; x += T * .75 | 0) { const m = caler(A, B, x, y, T, R, pas); if (m) l.push({ x, y, T, e: m[0], dx: m[1], dy: m[2] }); }
    await pause(); const bons = l.filter(t => t.e > .3); if (bons.length < 8) return { ok: false, l, vue: enToile(o), ref: r };
    // Ajuste la perspective sur les carreaux qui sont d'accord entre eux
    let P = bons.map(t => { const cx = (t.x + T / 2) / RL, cy = (t.y + T / 2) / RH; return [cx, cy, ...vers(H, cx + t.dx / RL, cy + t.dy / RH), t.e]; }), N;
    for (let k = 0; k < 4; k++) { N = perspective(P); if (!N) break; const er = P.map(p => { const [X, Y] = vers(N, p[0], p[1]); return Math.hypot(X - p[2], Y - p[3]); }), s = Math.max(1.2, med(er) * 2.5), Q = P.filter((p, i) => er[i] <= s); if (Q.length < 8 || Q.length === P.length) break; P = Q; }
    if (N) H = N;
  }
  if (vite) return { ok: true, H };
  o = redresser(d, W, Ht, H); B = contours(o); l = []; const T = 40;
  for (let y = 5; y + T < RH - 4; y += T / 2) for (let x = 5; x + T < RL - 4; x += T / 2) { let br = 0; for (let j = 0; j < T; j += 4) for (let i = 0; i < T; i += 4) { const k = ((y + j) * RL + x + i) * 4; if (o[k] > 245 && o[k + 1] > 245 && o[k + 2] > 245 && ro[k] < 225) br++; } if (br > 12) continue; const m = caler(A, B, x, y, T, 12); if (m) l.push({ x, y, T, e: m[0], mm: Math.hypot(m[1] / RL * 63, m[2] / RH * 88) }); }
  const C2 = contours(ro); let fa = 0, fb = 0; for (let i = 0; i < B.length; i++) { fa += B[i] ** 2; fb += C2[i] ** 2; }
  return { ok: true, H, l, o, ro, fin: Math.sqrt(fa / fb), vue: enToile(o), ref: r };
}
// Lecture de la superposition : décalages en millimètres et zones différentes
export function lireSuperposition(s) {
  if (!s.ok) return { ok: false };
  const e = med(s.l.map(t => t.e)), sur = s.l.filter(t => t.e > .5), dec = sur.filter(t => t.mm > .75), diff = s.l.filter(t => t.e < Math.min(.34, e * .5));
  // Une différence isolée est du bruit : on ne garde que les carreaux voisins d'un autre
  const amas = l => l.filter(t => l.some(u => u !== t && Math.abs(u.x - t.x) <= 20 && Math.abs(u.y - t.y) <= 20)), D = amas(dec), Z = amas(diff);
  return { ok: e > .4 && sur.length > 60, e, med: med(sur.map(t => t.mm)), decale: D, differe: Z, part: D.length / Math.max(1, sur.length), zones: Z.length / Math.max(1, s.l.length) };
}
const lab = (r, g, b) => { const f = v => (v /= 255) > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92, R = f(r), G = f(g), B = f(b), t = v => v > .008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116, x = t((.4124 * R + .3576 * G + .1805 * B) / .95047), y = t(.2126 * R + .7152 * G + .0722 * B), z = t((.0193 * R + .1192 * G + .9505 * B) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
// Écart de couleur, par blocs. libre : corrige d'abord la lumière de la photo
export function couleur(s, libre) {
  const P = [], T = 24; for (let y = 8; y + T < RH; y += T) for (let x = 8; x + T < RL; x += T) { const a = [0, 0, 0], b = [0, 0, 0]; let n = 0; for (let j = 0; j < T; j += 3) for (let i = 0; i < T; i += 3) { const k = ((y + j) * RL + x + i) * 4; if (s.o[k] > 250 && s.o[k + 1] > 250 || !s.o[k + 3]) continue; n++; for (let c = 0; c < 3; c++) { a[c] += s.o[k + c]; b[c] += s.ro[k + c]; } } if (n > 40) P.push([a.map(v => v / n), b.map(v => v / n)]); }
  const F = [0, 1, 2].map(c => { if (!libre) return [1, 0]; let x = 0, y = 0, q = 0, m = 0; for (const [a, b] of P) { x += a[c]; y += b[c]; q += a[c] * a[c]; m += a[c] * b[c]; } const n = P.length, k = (n * m - x * y) / (n * q - x * x || 1); return [k, (y - k * x) / n]; });
  return med(P.map(([a, b]) => { const u = lab(...a.map((v, c) => Math.max(0, Math.min(255, v * F[c][0] + F[c][1])))), v = lab(...b); return Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]); }));
}

// Teintes du dos, ramenées au gris de la Poké Ball pour effacer la lumière : [bleu du bord, pureté du rouge]
export function teintesDos(c) {
  let brule = false;
  const W = c.width, H = c.height, d = ctx(c).getImageData(0, 0, W, H).data, Z = (x0, y0, x1, y1) => { const m = [0, 0, 0]; let n = 0, t = 0; for (let y = y0 * H | 0; y < y1 * H; y += 2) for (let x = x0 * W | 0; x < x1 * W; x += 2) { const k = (y * W + x) * 4; t++; if (d[k] + d[k + 1] + d[k + 2] > 735) continue; for (let i = 0; i < 3; i++) m[i] += d[k + i]; n++; } if (n < t * .3) brule = true; return m.map(v => v / n || 1); };
  const g = Z(.45, .6, .6, .64), r = Z(.55, .36, .65, .4), a = Z(.012, .3, .035, .7), b = Z(.965, .3, .988, .7), G = (g[0] + g[1] + g[2]) / 3; return { brule, gris: G, bleu: (a[2] + b[2]) / 2 / g[2], rouge: r[1] / r[0] / (g[1] / g[0]) };
}

// Cartes posées sur un fond uni : renvoie leurs 4 coins, de gauche à droite
export function reperer(c, max = 2) {
  const p = reduire(c, Math.min(c.width, 700)), w = p.width, h = p.height, k = c.width / w, d = ctx(p).getImageData(0, 0, w, h).data, bd = [[], [], []];
  const pose = (x, y) => { for (let i = 0; i < 3; i++) bd[i].push(d[(y * w + x) * 4 + i]); }; for (let x = 0; x < w; x += 2) { pose(x, 2); pose(x, h - 3); } for (let y = 0; y < h; y += 2) { pose(2, y); pose(w - 3, y); }
  const f = bd.map(l => med(l)), ec = med(bd[0].map((_, i) => Math.max(...[0, 1, 2].map(c => Math.abs(bd[c][i] - f[c])))), .9), seuil = Math.max(26, ec * 1.6), M = new Uint8Array(w * h), vu = new Uint8Array(w * h), out = [];
  for (let i = 0; i < w * h; i++) M[i] = Math.max(Math.abs(d[i * 4] - f[0]), Math.abs(d[i * 4 + 1] - f[1]), Math.abs(d[i * 4 + 2] - f[2])) > seuil;
  for (let i = 0; i < w * h; i++) {
    if (!M[i] || vu[i]) continue; const pile = [i]; vu[i] = 1; let n = 0; const G = new Int32Array(h).fill(w), D = new Int32Array(h).fill(-1), Ht = new Int32Array(w).fill(h), B = new Int32Array(w).fill(-1);
    while (pile.length) { const q = pile.pop(), x = q % w, y = q / w | 0; n++; if (x < G[y]) G[y] = x; if (x > D[y]) D[y] = x; if (y < Ht[x]) Ht[x] = y; if (y > B[x]) B[x] = y; for (const [r, ok] of [[q - 1, x], [q + 1, x < w - 1], [q - w, y], [q + w, y < h - 1]]) if (ok && M[r] && !vu[r]) { vu[r] = 1; pile.push(r); } }
    if (n < w * h * .03) continue;
    // Une droite par côté, ajustée sur la partie centrale puis nettoyée des points aberrants
    const bornes = l => { const a = l.findIndex(v => v >= 0), b = l.length - 1 - [...l].reverse().findIndex(v => v >= 0); return [a, b]; }, [y0, y1] = bornes([...D]), [x0, x1] = bornes([...B]);
    const droite = (F, a, b) => { let P = []; for (let t = Math.ceil(mix(a, b, .14)); t <= mix(a, b, .86); t++) P.push([t, F[t]]); let m = 0, q = 0; for (let e = 0; e < 5; e++) { let sx = 0, sy = 0, xx = 0, xy = 0; for (const [x, y] of P) { sx += x; sy += y; xx += x * x; xy += x * y; } const N = P.length; m = (N * xy - sx * sy) / (N * xx - sx * sx || 1); q = (sy - m * sx) / N; const r = P.map(([x, y]) => Math.abs(y - m * x - q)), s = Math.max(.6, med(r) * 2.5), Q = P.filter((_, i) => r[i] <= s); if (Q.length < 12 || Q.length === P.length) break; P = Q; } return [m, q, med(P.map(([x, y]) => Math.abs(y - m * x - q)), .9)]; };
    const g = droite(G, y0, y1), r = droite(D, y0, y1), t = droite(Ht, x0, x1), b = droite(B, x0, x1), croix = ([a, c], [m, q]) => { const y = (m * c + q) / (1 - m * a); return [a * y + c, y]; };
    const plus = [g[0], g[1] - .5], pl = [r[0], r[1] + .5], th = [t[0], t[1] - .5], bs = [b[0], b[1] + .5], Q = [croix(plus, th), croix(pl, th), croix(pl, bs), croix(plus, bs)].map(([x, y]) => [(x + .5) * k, (y + .5) * k]);
    const l = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]), H = Math.hypot(Q[3][0] - Q[0][0], Q[3][1] - Q[0][1]), ra = H / l, bord = x0 < 2 || y0 < 2 || x1 > w - 3 || y1 > h - 3;
    if (ra > 1.05 && ra < 1.85 && n > .75 * l * H / k / k && !bord) out.push({ q: Q, n, droit: Math.max(g[2], r[2], t[2], b[2]) });
  }
  return out.sort((a, b) => b.n - a.n).slice(0, max).sort((a, b) => a.q[0][0] - b.q[0][0]);
}
const mix = (a, b, t) => a + (b - a) * t;
const COINS = [[0, 0], [1, 0], [1, 1], [0, 1]];
export const depuisCoins = q => perspective(q.map(([x, y], i) => [...COINS[i], x, y]));
// Taille de la carte de droite, avec la vraie carte de gauche (63 x 88 mm) comme règle
export function mesurer(a, b) { const H = perspective(a.q.map(([x, y], i) => [x / 1000, y / 1000, COINS[i][0] * 63, COINS[i][1] * 88])), p = b.q.map(([x, y]) => vers(H, x / 1000, y / 1000)), L = (i, j) => Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]); return [(L(0, 1) + L(3, 2)) / 2, (L(0, 3) + L(1, 2)) / 2]; }

// Trame d'impression : cherche un motif de points régulier dans la zone la plus unie du gros plan
function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let l = 2; l <= n; l <<= 1) { const a = -2 * Math.PI / l; for (let i = 0; i < n; i += l) for (let k = 0; k < l / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), p = i + k, q = p + l / 2, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; } } }
export async function trame(f) {
  const b = f.getContext ? f : await createImageBitmap(f), T = 256, W = b.width, H = b.height, z = Math.min(W, H, 1536), c = toile(z, z), g = ctx(c); g.drawImage(b, (W - z) / 2, (H - z) / 2, z, z, 0, 0, z, z); b.close?.();
  const G = gris(c), cand = []; let net = 0;
  for (let y = 0; y + T <= z; y += T / 2) for (let x = 0; x + T <= z; x += T / 2) { const m = []; let la = 0; for (let j = 0; j < T; j += 32) for (let i = 0; i < T; i += 32) { let s = 0; for (let v = 0; v < 32; v += 2) for (let u = 0; u < 32; u += 2) s += G[(y + j + v) * z + x + i + u]; m.push(s / 256); } for (let j = 2; j < T - 2; j += 3) for (let i = 2; i < T - 2; i += 3) { const p = (y + j) * z + x + i; la = Math.max(la, Math.abs(G[p + 2] - G[p - 2]), Math.abs(G[p + 2 * z] - G[p - 2 * z])); } net = Math.max(net, la); const mo = med(m); if (mo > 60 && mo < 246) cand.push([Math.max(...m) - Math.min(...m), x, y]); }
  if (!cand.length) return { ok: false, pourquoi: 'aucune zone unie bien éclairée' };
  if (net < 45) return { ok: false, pourquoi: 'photo trop floue' };
  cand.sort((a, b) => a[0] - b[0]); const [, X, Y] = cand[0], S = new Float32Array(T * T), d = g.getImageData(X, Y, T, T).data;
  // Luminosité et deux teintes : un jaune tramé se voit surtout dans le bleu
  let ecart = 0; for (const [u, v, w] of [[.3, .59, .11], [0, 0, 1], [1, -1, 0]]) { const re = Array.from({ length: T }, () => new Float64Array(T)), im = Array.from({ length: T }, () => new Float64Array(T)); let m = 0; for (let i = 0; i < T * T; i++) m += u * d[i * 4] + v * d[i * 4 + 1] + w * d[i * 4 + 2]; m /= T * T; let e = 0; for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const p = (j * T + i) * 4, q = u * d[p] + v * d[p + 1] + w * d[p + 2] - m; e += q * q; re[j][i] = q * (.5 - .5 * Math.cos(2 * Math.PI * i / T)) * (.5 - .5 * Math.cos(2 * Math.PI * j / T)); } ecart = Math.max(ecart, Math.sqrt(e / T / T)); for (let j = 0; j < T; j++) fft(re[j], im[j]); for (let i = 0; i < T; i++) { const a = new Float64Array(T), q = new Float64Array(T); for (let j = 0; j < T; j++) { a[j] = re[j][i]; q[j] = im[j][i]; } fft(a, q); for (let j = 0; j < T; j++) S[j * T + i] += Math.hypot(a[j], q[j]); } await pause(); }
  let pic = 0, per = 0; const an = {}; for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const fx = i > T / 2 ? i - T : i, fy = j > T / 2 ? j - T : j, r = Math.round(Math.hypot(fx, fy)); (an[r] ??= []).push(S[j * T + i]); }
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const fx = i > T / 2 ? i - T : i, fy = j > T / 2 ? j - T : j, r = Math.hypot(fx, fy); if (r < 7 || r > 85) continue; if (Math.abs(fx) % 32 < 2 && Math.abs(fy) < 2 || Math.abs(fy) % 32 < 2 && Math.abs(fx) < 2 || (Math.abs(fx) % 32 < 1 && Math.abs(fy) % 32 < 1)) continue; const k = S[j * T + i] / (med(an[Math.round(r)]) || 1); if (k > pic) { pic = k; per = T / r; } }
  return { ok: true, pic, per, ecart, trame: pic > 9 && ecart > 3, uni: ecart < 5 && pic < 7, vue: (() => { const v = toile(T, T); v.getContext('2d').drawImage(c, X, Y, T, T, 0, 0, T, T); return v; })() };
}

// Où est la carte dans l'image ? Recherche grossière de la référence (place, taille, angle), sans dépendre du fond
export function chercher(photo, ref, { l = .8, cx = .5, cy = .5 } = {}) {
  const K = 100 / photo.width, w = 100, h = Math.round(photo.height * K), bords = (c, W, H) => { const t = toile(W, H), g = ctx(t); g.imageSmoothingQuality = 'high'; g.drawImage(c.width > W * 3 ? reduire(c, W * 2) : c, 0, 0, W, H); const G = gris(t), e = new Float32Array(W * H); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const p = y * W + x; e[p] = Math.sqrt(Math.abs(G[p + 1] - G[p - 1]) + Math.abs(G[p + W] - G[p - W])); } return e; };
  const P = bords(photo, w, h), R = bords(ref, 60, 84), pts = []; let m = 0; for (let y = 1; y < 83; y += 2) for (let x = 1; x < 59; x += 2) { const v = R[y * 60 + x]; pts.push([(x + .5) / 60 - .5, ((y + .5) / 84 - .5) * 88 / 63, v]); m += v; } m /= pts.length; let vr = 0; for (const p of pts) { p[2] -= m; vr += p[2] ** 2; }
  const essai = (L, a, X, Y) => { const c = Math.cos(a) * L, s = Math.sin(a) * L; let t = 0, q = 0, k = 0, n = 0; for (const [u, v, e] of pts) { const x = X + u * c - v * s | 0, y = Y + u * s + v * c | 0; if (x < 0 || y < 0 || x >= w || y >= h) continue; const z = P[y * w + x]; t += z; q += z * z; k += z * e; n++; } return n < pts.length * .85 ? -1 : k / Math.sqrt(vr * Math.max(1e-6, q - t * t / n)); };
  let b = [-1]; const note = (L, a, X, Y) => { const e = essai(L, a, X, Y); if (e > b[0]) b = [e, L, a, X, Y]; };
  for (let L = l * w * .72; L <= l * w * 1.22; L *= 1.045) for (const a of [-.12, -.06, 0, .06, .12]) for (let Y = cy * h - 14; Y <= cy * h + 14; Y += 2) for (let X = cx * w - 12; X <= cx * w + 12; X += 2) note(L, a, X, Y);
  for (const f of [1, .5]) { const [, L, a, X, Y] = b; for (const dl of [-.03, -.015, 0, .015, .03]) for (const da of [-.03, 0, .03]) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) note(L * (1 + dl * f), a + da * f, X + x * f, Y + y * f); }
  const [e, L, a, X, Y] = b, c = Math.cos(a), s = Math.sin(a); return { e, H: depuisCoins([[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].map(([u, v]) => { v *= 88 / 63; return [(X + (u * c - v * s) * L) / K, (Y + (u * s + v * c) * L) / K]; })) };
}

// Reflets : la carte est suivie d'une image à l'autre, on regarde où et comment les couleurs bougent
export async function reflets(images, moi, H0, avance = () => {}) {
  const L = 180, Ht = 252, F = [], V = [], vues = []; let H = H0;
  for (const [i, c] of images.entries()) {
    avance(i / images.length); await pause(); let z = await superposer(c, H, moi, true); if (!z.ok) { const k = chercher(c, moi); if (k.e < .35) continue; z = await superposer(c, k.H, moi, true); if (!z.ok) continue; }
    H = z.H; const px = ctx(c).getImageData(0, 0, c.width, c.height).data, o = redresser(px, c.width, c.height, H, L, Ht); V.push(redresser(px, c.width, c.height, H, VL, VH)); F.push(o); if (vues.length < 6) vues.push(enToile(o, L, Ht));
  }
  if (F.length < 5) return { ok: false, n: F.length };
  // Même exposition partout, puis étendue des variations de teinte. Le minimum sur les voisins efface les petits défauts d'alignement.
  const vif = scintillement(V);
  const N = L * Ht, G = F.map(o => { const l = []; for (let i = 0; i < o.length; i += 44) l.push(o[i] + o[i + 1] + o[i + 2]); return 330 / (med(l) || 1); }), car = new Float32Array(N), tr = F.map(() => new Float32Array(N)), tb = F.map(() => new Float32Array(N)), brul = F.map(() => new Uint8Array(N));
  F.forEach((o, n) => { const a = new Float32Array(N), b = new Float32Array(N); for (let i = 0; i < N; i++) { const s = o[i * 4] * G[n] + o[i * 4 + 1] * G[n] + o[i * 4 + 2] * G[n] + 60; a[i] = o[i * 4] * G[n] / s; b[i] = o[i * 4 + 2] * G[n] / s; } for (let y = 2; y < Ht - 2; y++) for (let x = 2; x < L - 2; x++) { let u = 0, v = 0, z = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const p = (y + j) * L + x + i; u += a[p]; v += b[p]; if (o[p * 4] > 236 || o[p * 4 + 1] > 236 || o[p * 4 + 2] > 236) z++; } if (z > 2) brul[n][y * L + x] = 1; tr[n][y * L + x] = u / 25; tb[n][y * L + x] = v / 25; } });
  // La teinte moyenne de chaque image est retirée : la balance des blancs du téléphone change en route
  for (const T of [tr, tb]) { const M = T.map(t => { let s = 0; for (const v of t) s += v; return s / N; }); T.forEach((t, n) => { for (let i = 0; i < N; i++) t[i] -= M[n]; }); }
  for (let i = 0; i < N; i++) { const E = T => { const l = T.filter((_, n) => !brul[n][i]).map(t => t[i]).sort((a, b) => a - b); if (l.length < 5) return 0; const k = l.length > 8 ? 1 : 0; return l[l.length - 1 - k] - l[k]; }; car[i] = Math.hypot(E(tr), E(tb)); }
  const part = (x0, y0, x1, y1) => { let n = 0, t = 0; for (let y = y0 * Ht | 0; y < y1 * Ht; y++) for (let x = x0 * L | 0; x < x1 * L; x++) { t++; if (car[y * L + x] > .05) n++; } return n / t; };
  const c = toile(L, Ht), im = ctx(c).createImageData(L, Ht); for (let i = 0; i < N; i++) { const k = Math.min(1, car[i] / .14); im.data.set([20 + 235 * k, 20 + 192 * k, 30, 255], i * 4); } ctx(c).putImageData(im, 0, 0);
  const dessin = part(.12, .14, .88, .48), bas = part(.12, .56, .88, .9); return { ok: true, n: F.length, vif, dessin, bas, ou: dessin > .4 && bas > .4 ? 'partout' : dessin > .4 && bas < .22 ? 'dessin' : bas > .4 && dessin < .22 ? 'reste' : dessin < .16 && bas < .16 ? 'aucun' : '', signe: signature(F, L, Ht, dessin >= bas), carte: c, vues };
}
// Empreinte du motif holo : directions et tailles des détails brillants. Sert à comparer deux cartes de la même série.
// Un vrai foil à motif s'allume et s'éteint point par point : de brefs éclairs plus clairs que leur entourage.
// Un film arc-en-ciel lisse n'en fait pas, et un tremblement en fait autant vers le sombre que vers le clair : on ne garde que la différence.
const VL = 300, VH = 419;
function scintillement(F) {
  const L = VL, H = VH, N = L * H, R = 7, hf = F.map(o => { const g0 = new Float32Array(N), g = new Float32Array(N), I = new Float64Array((L + 1) * (H + 1)); let s = 0; for (let i = 0; i < N; i++) { g0[i] = .3 * o[i * 4] + .59 * o[i * 4 + 1] + .11 * o[i * 4 + 2]; s += g0[i]; }
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < L - 1; x++) { let m = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) m += g0[(y + v) * L + x + u]; g[y * L + x] = m / 9; }
    const k = 110 / (s / N || 1); for (let y = 0; y < H; y++) { let l = 0; for (let x = 0; x < L; x++) { l += g[y * L + x]; I[(y + 1) * (L + 1) + x + 1] = I[y * (L + 1) + x + 1] + l; } }
    const h = new Float32Array(N).fill(NaN); for (let y = R; y < H - R; y++) for (let x = R; x < L - R; x++) { const i = y * L + x, m = (I[(y + R + 1) * (L + 1) + x + R + 1] - I[(y - R) * (L + 1) + x + R + 1] - I[(y + R + 1) * (L + 1) + x - R] + I[(y - R) * (L + 1) + x - R]) / (2 * R + 1) ** 2; if (g[i] < 247 && m < 215) h[i] = (g[i] - m) * k; } return h; });
  const zone = (x0, y0, x1, y1) => { let n = 0, p = 0, q = 0; for (let y = y0 * H | 0; y < y1 * H; y += 2) for (let x = x0 * L | 0; x < x1 * L; x += 2) { const l = []; for (const h of hf) { const v = h[y * L + x]; if (v === v) l.push(v); } if (l.length < 8) continue; l.sort((a, b) => a - b); const m = l[l.length >> 1], e = l[l.length * .75 | 0] - l[l.length * .25 | 0]; n++; const s = Math.max(9, 1.6 * e); if (l[l.length - 2] - m > s) p++; if (m - l[1] > s) q++; } return n > 400 ? (p - q) / n : null; };
  const d = zone(.12, .14, .88, .48), b = zone(.12, .56, .88, .9); return d == null || b == null ? null : { d, b };
}
function signature(F, L, H, haut) {
  const d = new Float64Array(8), t = new Float64Array(4), y0 = Math.round(H * (haut ? .14 : .56)), y1 = Math.round(H * (haut ? .48 : .9)), x0 = Math.round(L * .12), x1 = Math.round(L * .88), G = F.map(o => { const g = new Float32Array(L * H); for (let i = 0; i < g.length; i++) g[i] = o[i * 4] + o[i * 4 + 1] + o[i * 4 + 2]; return g; }), M = new Float32Array(L * H); for (const g of G) for (let i = 0; i < M.length; i++) M[i] += g[i] / G.length; // ce qui ne bouge pas est le dessin : on l'enlève
  for (const g of G) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const D = (a, b) => (g[a] - M[a]) - (g[b] - M[b]), p = y * L + x, u = D(p + 1, p - 1), v = D(p + L, p - L); d[Math.floor(((Math.atan2(v, u) + Math.PI) % Math.PI) / Math.PI * 8) % 8] += Math.hypot(u, v); [1, 2, 4, 8].forEach((k, i) => t[i] += Math.abs(2 * (g[p] - M[p]) - (g[p - k] - M[p - k]) - (g[p + k] - M[p + k]))); }
  const n = a => { const s = a.reduce((x, y) => x + y, 0) || 1; return [...a].map(x => +(x / s).toFixed(4)); }; return [...n(d), ...n(t)];
}
export const ecartSigne = (a, b) => a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0);

// Texte noir : l'intérieur des lettres est-il plein, ou fait de points ? On ne garde que les carreaux qui ressemblent à du texte sur fond clair.
export function noirPlein(c) {
  const z = Math.min(1, 1800 / Math.max(c.width, c.height)), t = z < 1 ? reduire(c, Math.round(c.width * z)) : c, w = t.width, h = t.height, d = ctx(t).getImageData(0, 0, w, h).data, g = gris(t), f = toile(w >> 2, h >> 2), q = ctx(f); q.drawImage(t, 0, 0, f.width, f.height); const f2 = toile(w, h), q2 = ctx(f2); q2.drawImage(f, 0, 0, w, h); const F = gris(f2), T = 160, B = 4, L = [];
  for (let Y = B; Y + T < h - B; Y += T / 2) for (let X = B; X + T < w - B; X += T / 2) {
    const v = []; for (let y = 0; y < T; y += 6) for (let x = 0; x < T; x += 6) v.push(F[(Y + y) * w + X + x]); const hi = med(v, .85), lo = med(v, .04); if (hi < 95 || hi - lo < 70 || lo > 95) continue; const s = lo + (hi - lo) * .3; let n = 0, a = 0, b = 0, ch = 0, cl = 0;
    for (let y = Y; y < Y + T; y += 2) for (let x = X; x < X + T; x += 2) { const p = y * w + x; if (F[p] > hi - (hi - lo) * .25) cl++; if (F[p] > s || F[p - B] > s || F[p + B] > s || F[p - B * w] > s || F[p + B * w] > s) continue; n++; a += g[p]; b += g[p] ** 2; const k = p * 4; ch += Math.max(d[k], d[k + 1], d[k + 2]) - Math.min(d[k], d[k + 1], d[k + 2]); }
    const N = T * T / 4; if (n < N * .012 || n > N * .5 || cl < N * .35) continue; const e = []; for (let y = Y; y < Y + T; y += 3) for (let x = X; x < X + T; x += 2) { const p = y * w + x; e.push(Math.abs(g[p + 1] - g[p - 1])); } L.push({ n, bord: med(e, .985) / (hi - lo), force: hi - lo, ecart: Math.sqrt(Math.max(0, b / n - (a / n) ** 2)), teinte: ch / n });
  }
  if (L.length < 2) return null; const H = L.sort((a, b) => b.force - a.force).slice(0, 6); return { n: H.reduce((s, x) => s + x.n, 0), ecart: med(H.map(x => x.ecart)), teinte: med(H.map(x => x.teinte)), net: med(H.map(x => x.bord)) > .36 };
}

// Tranche : cherche la fine ligne sombre entre deux couches claires
export function tranche(c) {
  const w = c.width, h = c.height, g = gris(c), P = []; for (let x = Math.round(w * .2); x < w * .8; x += 4) { let b = [0]; for (let y = 8; y < h - 8; y++) { let m = 0; for (let k = -3; k <= 3; k++) m += g[(y + k) * w + x]; if (m > b[0]) b = [m, y]; } P.push([x, b[1]]); }
  const my = med(P.map(p => p[1])), Q = P.filter(p => Math.abs(p[1] - my) < h * .12); if (Q.length < P.length * .6) return null;
  let sx = 0, sy = 0, xx = 0, xy = 0; for (const [x, y] of Q) { sx += x; sy += y; xx += x * x; xy += x * y; } const N = Q.length, m = (N * xy - sx * sy) / (N * xx - sx * sx), q = (sy - m * sx) / N, R = Math.min(60, h * .3 | 0), pr = new Float32Array(2 * R + 1);
  for (let k = -R; k <= R; k++) { let s = 0, n = 0; for (const [x] of Q) { const y = Math.round(m * x + q + k); if (y >= 0 && y < h) { s += g[y * w + x]; n++; } } pr[k + R] = n ? s / n : 0; }
  const fond = Math.min(...pr), top = Math.max(...pr), s = fond + (top - fond) * .5; let a = pr.findIndex(v => v > s), b = pr.length - 1 - [...pr].reverse().findIndex(v => v > s); const e = b - a; if (top - fond < 50 || e < 7 || e > R * 1.6) return { e, ok: false };
  let bas = 1e9; for (let k = a + e * .25 | 0; k <= b - e * .25; k++) bas = Math.min(bas, pr[k]); const g1 = Math.max(...pr.slice(a, a + e * .4 + 1 | 0)), d1 = Math.max(...pr.slice(b - e * .4 | 0, b + 1)); // Traits sombres pris entre deux couches claires : une vraie carte n'en a qu'un, au milieu
  const cols = []; for (let i = a + 1; i < b; i++) { let g0 = 0, d0 = 0; for (let j = a; j < i; j++) g0 = Math.max(g0, pr[j]); for (let j = i + 1; j <= b; j++) d0 = Math.max(d0, pr[j]); if (Math.min(g0, d0) - pr[i] > 18) { if (cols.length && i - cols.at(-1).f === 1) cols.at(-1).f = i; else cols.push({ d: i, f: i }); } }
  return { ok: true, e, creux: Math.min(g1, d1) - bas, traits: cols.length, pos: cols.length ? ((cols[0].d + cols[0].f) / 2 - a) / e : null };
}

// Épaisseur : la carte à gauche, une vraie carte à droite, dans la même image donc à la même distance
export function epaisseur(c) {
  const m = c.width >> 1, t = [0, 1].map(k => { const o = toile(m, c.height); ctx(o).drawImage(c, k * m, 0, m, c.height, 0, 0, m, c.height); return tranche(o); }); return t[0]?.e && t[1]?.e && t.every(x => x.ok) ? { ok: true, r: t[0].e / t[1].e, e: t[1].e } : { ok: false };
}

// Empreinte holo. Les points qu'un scan est seul à montrer viennent de SON foil : une autre vraie carte ne peut pas avoir les mêmes.
function relief(c) { const f = r => { const k = toile(RL, RH), g = ctx(k); g.filter = `blur(${r}px)`; g.drawImage(c, 0, 0, RL, RH); return gris(k); }, a = f(.8), b = f(4); return a.map((v, i) => v - b[i]); }
function seuls(A, B) { const o = []; for (let y = 75; y < 320; y++) for (let x = 52; x < 428; x++) { const v = A[y * RL + x]; if (v < 12) continue; let ok = true, m = -99; for (let j = -4; j <= 4 && ok; j++) for (let i = -4; i <= 4; i++) { const p = (y + j) * RL + x + i; if (A[p] > v || A[p] === v && (j < 0 || j === 0 && i < 0)) { ok = false; break; } if (B[p] > m) m = B[p]; } if (ok && m < 4) o.push([x, y, v]); } return o; }
function communs(P, U) { const t = (dx, dy) => { let n = 0, k = 0; for (const [x, y, v] of P) { const X = x + dx, Y = y + dy; if (X < 54 || X > 426 || Y < 77 || Y > 318) continue; let m = -99; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) m = Math.max(m, U[(Y + j) * RL + X + i]); n++; if (m > Math.max(4, .35 * v)) k++; } return n ? k / n : 0; }; let h = 0; for (const d of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) h = Math.max(h, t(...d)); const c = [[14, 0], [-14, 0], [0, 14], [0, -14], [11, 11], [-11, 11], [11, -11], [-11, -11]].map(d => t(...d)); return { n: P.length, h, c: c.reduce((a, b) => a + b) / 8 }; }
// mien : ma carte redressée sur le scan a ; a et b : scans de deux exemplaires différents
export async function empreinte(mien, a, b) {
  const plat = x => { const c = toile(960, 1340); ctx(c).drawImage(x, 0, 0, 960, 1340); return c; }, s = await superposer(plat(b), depuisCoins([[0, 0], [960, 0], [960, 1340], [0, 1340]]), a); if (!s.ok) return null;
  const A = relief(plat(a)), B = relief(vueNette(plat(b), s.H)), U = relief(mien), r = [seuls(A, B), seuls(B, A)].filter(P => P.length >= 18).map(P => communs(P, U)); return r.length ? r.sort((x, y) => y.h - y.c - x.h + x.c)[0] : null;
}

// Vivacité des couleurs par rapport à l'image officielle
export function vivacite(s) { const V = [], T = 24; for (let y = 8; y + T < RH; y += T) for (let x = 8; x + T < RL; x += T) { const a = [0, 0, 0], b = [0, 0, 0]; let n = 0; for (let j = 0; j < T; j += 3) for (let i = 0; i < T; i += 3) { const k = ((y + j) * RL + x + i) * 4; if (!s.o[k + 3] || s.o[k] + s.o[k + 1] + s.o[k + 2] > 720) continue; n++; for (let c = 0; c < 3; c++) { a[c] += s.o[k + c]; b[c] += s.ro[k + c]; } } if (n < 40) continue; const S = q => (Math.max(...q) - Math.min(...q)) / (Math.max(...q) || 1); const v = S(b); if (v > .3) V.push(S(a) / v); } return V.length > 20 ? med(V) : null; }

// QR code du boîtier : contenu exact, sans l'ouvrir
let qr; export async function lireQR(c) {
  if (!self.jsQR) await (qr ??= new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js'; s.onload = ok; s.onerror = () => { qr = null; ko(Error('qr')); }; document.head.append(s); }));
  const lire = (x, y, l, h, k) => { const t = toile(l * k, h * k), g = ctx(t); g.drawImage(c, x, y, l, h, 0, 0, t.width, t.height); return self.jsQR(g.getImageData(0, 0, t.width, t.height).data, t.width, t.height)?.data; }, W = c.width, H = c.height, k = 1000 / Math.max(W, H);
  let r = lire(0, 0, W, H, k); if (r) return r;
  for (const z of [.5, .34]) for (let y = 0; y + z <= 1.001; y += z / 2) for (let x = 0; x + z <= 1.001; x += z / 2) { r = lire(x * W, y * H, z * W, z * H, Math.min(2, 800 / (z * Math.max(W, H)))); if (r) return r; await pause(); }
  return null;
}
