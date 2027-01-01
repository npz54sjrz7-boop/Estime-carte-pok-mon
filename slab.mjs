// Forme et étiquette de chaque slab, dessinées ici d'après de vrais slabs. Le nom de la société est écrit en toutes lettres : aucun logo copié.
// Mesures en millimètres. et : étiquette [gauche, haut, largeur, hauteur], ca : haut de la carte, fond : plaque opaque derrière la carte
const F = { L: 81, H: 136, E: 6.6, R: 4, et: [6, 6.5, 69, 21], ca: 36, fond: null };
const FORMES = {
  PSA: { ...F, et: [6.5, 6.5, 68, 21.5], ca: 36.5 },
  PCA: { ...F, L: 82, E: 7.4, R: 5, et: [6.5, 6.5, 69, 22.5], ca: 35.5 },
  CCC: { ...F, L: 80, E: 7, et: [7, 6.3, 66, 21], ca: 37.5, fond: '#101013' },
  BGS: { ...F, L: 84, E: 8.6, R: 3, et: [5.5, 4.8, 73, 18], ca: 33, fond: '#17171b' },
  CGC: { ...F, L: 81, E: 7, et: [8, 6.5, 65, 27], ca: 39.5, fond: '#15151a' },
  SGC: { ...F, L: 82, E: 7, et: [6, 6, 70, 21], ca: 37, fond: '#0c0c0f' },
  CollectAura: { ...F, L: 80, E: 7, et: [6, 5.2, 68, 24], ca: 37, fond: '#131318' },
  Pure: { ...F, L: 80, E: 6.8, et: [8, 6, 64, 26], ca: 36 },
  ACE: { ...F, et: [7, 6, 67, 22], ca: 36, fond: '#141418' },
  TAG: { ...F, et: [6, 6, 69, 19], ca: 36 } };
export const forme = so => FORMES[so] || F;

// Notes spéciales de chaque société : code gardé, nom affiché. Vérifiées le 31/12/2026 chez CCC et Beckett, et sur des slabs vendus.
const SPE = { '10+': '10+ Collector', '10BL': '10 Black Label', '10GL': '10 Gold Label', '10P': '10 Pristine', '10PF': '10 Perfect' };
const PAR = { PCA: ['10+'], CCC: ['10BL', '10GL'], BGS: ['10BL', '10GL'], CGC: ['10P', '10PF'], SGC: ['10P'], TAG: ['10P'] };
export const SPECIALES = Object.keys(SPE), nomNote = n => SPE[n] || (n === 'A' ? 'Authentique' : String(n).replace('.', ','));
// Les notes à proposer pour une société. Chez Beckett, tout 10 est un Pristine : étiquette dorée, ou noire si les quatre sous-notes sont à 10
export const notesDe = (so, N, tenue) => { const s = PAR[so] || (so === 'Autre' || !so ? SPECIALES : []); return [...s, ...N.filter(n => !SPE[n] && (n !== '10' || so !== 'BGS'))].concat(tenue && !s.includes(tenue) && (SPE[tenue] || tenue === '10' && so === 'BGS') ? [tenue] : []); };
export const chiffreDe = n => n === '10+' ? '10+' : SPE[n] ? '10' : n === 'A' ? 'A' : String(n);

const US = { 10: 'GEM MINT', 9.5: 'MINT+', 9: 'MINT', 8.5: 'NM-MT+', 8: 'NM-MT', 7.5: 'NM+', 7: 'NM', 6.5: 'EX-MT+', 6: 'EX-MT', 5.5: 'EX+', 5: 'EX', 4.5: 'VG-EX+', 4: 'VG-EX', 3.5: 'VG+', 3: 'VG', 2.5: 'GOOD+', 2: 'GOOD', 1.5: 'FAIR', 1: 'POOR' };
const MOT = { PSA: { ...US, 10: 'GEM MT', 9.5: '', 1: 'PR' }, BGS: { ...US, 9.5: 'GEM MINT' }, CGC: US, PCA: { 10: 'Neuf sup\'', 9.5: 'Neuf', 9: 'Proche du neuf' }, CCC: { 10: 'NEUF+', 9.5: 'NEUF+', 9: 'NEUF', 8.5: 'PROCHE DU NEUF', 8: 'EXC. - NM', 7: 'EXCELLENT', 6: 'TRÈS BON', 5: 'BON', 4: 'CORRECT', 3: 'LÉG. USÉE', 2: 'USÉE', 1: 'MAUVAIS' } };
const mot = x => ({ '10+': 'Collector', '10BL': x.so === 'CCC' ? 'PARFAIT' : 'PRISTINE', '10GL': x.so === 'CCC' ? 'PARFAIT' : 'PRISTINE', '10P': 'PRISTINE', '10PF': 'PERFECT', A: x.so === 'PCA' ? 'Authentique' : 'AUTHENTIQUE' })[x.no] ?? (MOT[x.so] || US)[x.no] ?? '';

const POL = '"Helvetica Neue",Arial,sans-serif', SERRE = '"Arial Narrow","Helvetica Neue",Arial,sans-serif';
// Rend une étiquette sur un canvas de l pixels de large. art : illustration de la carte, pour les sociétés qui l'étendent sur l'étiquette
export function etiquette(x, l = 1024, art) {
  const f = forme(x.so), c = document.createElement('canvas'), k = l / 1000, H = 1000 * f.et[3] / f.et[2]; c.width = l; c.height = Math.round(H * k); const g = c.getContext('2d'); g.scale(k, k); g.textBaseline = 'alphabetic';
  // Un texte trop long rétrécit, puis se coupe
  const T = (s, X, Y, max, t, { gras = 400, pol = POL, coul = '#17171c', al = 'left', it = '' } = {}) => { s = String(s || ''); if (!s) return; const p = n => { g.font = `${it} ${gras} ${n}px ${pol}`; }; let n = t; p(n); while (g.measureText(s).width > max && n > t * .62) p(n -= 1); while (g.measureText(s).width > max && s.length > 2) s = s.slice(0, -2).trimEnd() + '…'; g.fillStyle = coul; g.textAlign = al; g.fillText(s, X, Y); };
  const R = (X, Y, w, h, coul, r = 0) => { g.fillStyle = coul; g.beginPath(); g.roundRect(X, Y, w, h, r); g.fill(); }, D = (...S) => { const d = g.createLinearGradient(0, 0, S[0] ? 1000 : 0, S[0] ? 0 : H); S.slice(1).forEach((s, i, a) => d.addColorStop(i / (a.length - 1), s)); return d; };
  const n = chiffreDe(x.no ?? '?'), m = mot(x), nom = x.n || '', serie = x.s || '', num = x.num ? String(x.num) : '', OR = D(0, '#8f6428', '#b98238', '#e0ad5f'), decor = (Y, h) => { if (!art) return false; const r = art.width / 1000, a = h * r; g.save(); g.filter = 'blur(3px)'; g.drawImage(art, 0, Math.min(art.height * .16, art.height - a), art.width, a, -8, Y - 8, 1016, h + 16); g.restore(); g.fillStyle = '#00000038'; g.fillRect(0, Y, 1000, h); return true; };
  const code = (X, Y, w, h, coul) => { let p = 7, q = X; g.fillStyle = coul; for (const z of (nom + num + serie).repeat(4)) { p = (p * 31 + z.charCodeAt(0)) % 97; const e = 2 + p % 3 * 2; if (q + e > X + w) break; g.fillRect(q, Y, e, h); q += e + 3 + p % 4; } }; // simple motif, illisible par un lecteur
  if (x.so === 'PSA') {
    R(0, 0, 1000, H, '#d4202f', 14); R(16, 16, 968, H - 32, '#fdfdfb', 6); T(nom.toUpperCase(), 44, 82, 620, 58, { gras: 700, pol: SERRE }); T(serie.toUpperCase(), 44, 140, 620, 46, { gras: 600, pol: SERRE }); T((x.v || '').toUpperCase(), 44, 194, 620, 42, { gras: 500, pol: SERRE });
    code(44, H - 96, 300, 58, '#17171c'); T(num && '#' + num, 956, 80, 270, 48, { gras: 600, pol: SERRE, al: 'right' }); T(m, 956, 136, 270, 50, { gras: 700, pol: SERRE, al: 'right' }); T(n, 956, 206, 200, 70, { gras: 800, al: 'right' }); T(x.ce, 956, H - 38, 300, 44, { gras: 500, pol: SERRE, al: 'right' }); T('PSA', 500, H - 40, 200, 74, { gras: 900, coul: '#1d3f94', al: 'center', it: 'italic' });
  } else if (x.so === 'PCA') {
    R(0, 0, 1000, H, D(1, '#ffffff', '#f1f1ee', '#ffffff'), 20); g.strokeStyle = '#17171c12'; g.lineWidth = 2; for (let i = -H; i < 1000; i += 13) { g.beginPath(); g.moveTo(i, H); g.lineTo(i + H, 0); g.stroke(); }
    g.fillStyle = '#17171c'; g.beginPath(); g.moveTo(345, 0); g.lineTo(655, 0); g.lineTo(618, 84); g.lineTo(382, 84); g.fill(); T('PCA', 500, 66, 220, 66, { gras: 900, coul: '#d9b45b', al: 'center', it: 'italic' }); if (x.ce) { R(66, 20, 210, 46, '#fff', 4); T(x.ce, 171, 55, 200, 34, { gras: 600, al: 'center' }); }
    T(nom, 44, 158, 640, 58, { gras: 700 }); T([num, serie].filter(Boolean).join(' '), 44, 222, 640, 46, { gras: 500, it: 'italic' }); T(x.v, 44, 282, 640, 44, { gras: 600 });
    g.save(); g.translate(836, 158); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5 + .1, r = i % 2 ? 62 : 126; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.lineJoin = 'miter'; g.lineWidth = 15; g.strokeStyle = D(1, '#8e6a22', '#e8cd86', '#a67c2d'); g.stroke(); g.fillStyle = '#fffdf6'; g.fill(); g.restore();
    if (n === '10+') { T('10', 822, 184, 90, 66, { gras: 800, al: 'center', it: 'italic' }); T('+', 880, 158, 40, 50, { gras: 800, al: 'center' }); } else T(n, 834, 184, 100, n.length > 2 ? 54 : 68, { gras: 800, al: 'center', it: 'italic' }); T(m, 836, H - 16, 300, 38, { gras: 700, al: 'center', it: 'italic' });
  } else if (x.so === 'CCC') {
    const noir = x.no === '10BL', or = x.no === '10GL', q = noir ? '#fff' : '#111114'; R(0, 0, 1000, H, noir ? '#08080a' : or ? OR : '#fbfbf9', 4); g.fillStyle = noir ? '#ffffff88' : '#17171c99'; g.fillRect(228, 0, 3, H); g.fillRect(770, 0, 3, H);
    T('CCC', 114, H * .55, 190, 100, { gras: 900, coul: q, al: 'center' }); T('GRADING', 114, H * .55 + 44, 190, 34, { gras: 700, coul: q, al: 'center' }); [nom, x.v, num, serie].filter(Boolean).forEach((s, i) => T(s.toUpperCase(), 252, 58 + i * 50, 500, 46, { gras: i ? 500 : 700, pol: SERRE, coul: q })); T(x.ce, 252, H - 28, 500, 40, { gras: 500, pol: SERRE, coul: q });
    T(n, 886, H * .6, 200, n.length > 2 ? 104 : 142, { gras: 800, pol: SERRE, coul: q, al: 'center' }); T(m, 886, H * .6 + 56, 210, 38, { gras: 700, pol: SERRE, coul: q, al: 'center' });
  } else if (x.so === 'BGS') {
    const noir = x.no === '10BL', or = x.no === '10GL' || x.no === '10' || x.no === '9.5', q = noir ? '#fff' : '#17171c'; R(0, 0, 1000, H, noir ? '#0a0a0c' : or ? D(1, '#c9b277', '#efe0b0', '#cdb67c') : D(1, '#c3c8ce', '#f2f4f6', '#ccd1d6'), 4); R(0, 0, 226, H, noir ? '#0a0a0c' : or ? '#3a1d17' : '#17171c'); if (noir) R(226, 0, 3, H, '#ffffff66');
    T('B', 113, H * .56, 120, 120, { gras: 700, pol: 'Georgia,serif', coul: '#f3f3f0', al: 'center' }); T('BECKETT', 113, H * .82, 200, 38, { gras: 600, pol: 'Georgia,serif', coul: '#f3f3f0', al: 'center' }); [nom, serie, x.v, num && '#' + num].filter(Boolean).forEach((s, i) => T(s.toUpperCase(), 254, 58 + i * 48, 500, 44, { gras: 700, pol: SERRE, coul: q }));
    T(n, 880, H * .5, 200, 118, { gras: 800, pol: SERRE, coul: q, al: 'center' }); T(m, 880, H * .5 + 48, 210, 36, { gras: 700, pol: SERRE, coul: q, al: 'center' }); T(x.ce, 880, H - 24, 220, 38, { gras: 600, pol: SERRE, coul: q, al: 'center' });
  } else if (x.so === 'CGC') {
    const or = x.no === '10P' || x.no === '10PF', b = 108; R(0, 0, 1000, H, '#121318', 8); T('CGC', 36, 78, 200, 72, { gras: 900, coul: '#f4f6f8' }); T('CERTIFIED GUARANTY COMPANY', 964, 66, 560, 32, { gras: 700, coul: '#f4f6f8', al: 'right' }); R(18, b, 964, H - b - 18, or ? D(1, '#b88a2e', '#f3dc92', '#c0923a') : D(1, '#cfd4db', '#f6f7f9', '#d3d8de'), 8);
    [nom, serie, [num, x.v].filter(Boolean).join(', ')].filter(Boolean).forEach((s, i) => T(s, 50, b + 72 + i * 58, 620, 50, { gras: i ? 500 : 700 })); T(x.ce, 50, H - 46, 600, 38, { gras: 500 }); R(706, b + 34, 4, H - b - 88, '#17171c'); T(m, 846, b + 74, 240, 42, { gras: 800, al: 'center' }); T(n, 846, b + 226, 240, 158, { gras: 800, al: 'center' });
  } else if (x.so === 'CollectAura' || x.so === 'Pure' || x.so === 'ACE') {
    const pu = x.so === 'Pure', b = pu ? H - 92 : H; R(0, 0, 1000, H, D(1, '#2b2f63', '#5c6bb5', '#30376d')); decor(0, b); g.shadowColor = '#000a'; g.shadowBlur = 9; const o = { gras: 700, coul: '#fff' }; [nom, num, serie, x.v].filter(Boolean).forEach((s, i) => T(s, 42, 72 + i * 56, 640, i ? 44 : 58, o)); T(n, 858, 138, 240, 142, { ...o, gras: 800, al: 'center' }); T(m || '', 858, 190, 240, 40, { ...o, al: 'center' }); g.shadowBlur = 0; if (!pu) T(x.so === 'ACE' ? 'ACE' : 'COLLECT AURA', 858, H - 28, 250, 36, { ...o, al: 'center' }); else { R(0, b, 1000, 92, '#fbfbf9'); code(42, b + 22, 230, 48, '#17171c'); T('PURE', 500, b + 64, 200, 46, { gras: 800, al: 'center' }); T(x.ce, 958, b + 62, 300, 42, { gras: 600, al: 'right' }); }
  } else {
    const noir = x.so === 'SGC', or = x.no === '10P' || x.no === '10GL', bl = x.no === '10BL', sombre = noir && !or || bl, q = sombre ? '#fff' : '#17171c', so = x.so === 'Autre' || !x.so ? '' : x.so; let h = 0; for (const z of so) h = (h * 31 + z.charCodeAt(0)) % 360;
    R(0, 0, 1000, H, sombre ? '#0d0d10' : or ? OR : '#fbfbf9', 12); R(0, 0, 1000, 22, noir ? '#2f8f5b' : `hsl(${h} 62% 42%)`); T(so, 44, H - 24, 380, 54, { gras: 900, coul: noir ? '#fff' : `hsl(${h} 62% 34%)` }); [nom, serie, [num, x.v].filter(Boolean).join(', ')].filter(Boolean).forEach((s, i) => T(s, 44, 76 + i * 46, 680, i ? 38 : 48, { gras: i ? 500 : 700, coul: q }));
    T(n, 860, H * .62, 230, 150, { gras: 800, coul: q, al: 'center' }); T(m, 860, H * .62 + 56, 240, 38, { gras: 700, coul: q, al: 'center' }); T(x.ce, 700, H - 38, 260, 36, { gras: 500, coul: q, al: 'right' });
  }
  finir(g, 1000, H); return c;
}
// Le grain du papier, une fine trame de sécurité et l'ombre du bord : l'étiquette cesse de ressembler à un écran
let grain = null;
function finir(g, l, h) {
  if (!grain) { grain = document.createElement('canvas'); grain.width = grain.height = 128; const q = grain.getContext('2d'), I = q.createImageData(128, 128); let s = 7; for (let i = 0; i < I.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s % 2 ? 255 : 0; I.data[i] = I.data[i + 1] = I.data[i + 2] = v; I.data[i + 3] = s % 15; } q.putImageData(I, 0, 0); }
  g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, l, h); g.lineWidth = .8; for (const c of ['#ffffff1c', '#0000000f']) { g.strokeStyle = c; for (let k = 0; k < 14; k++) { g.beginPath(); for (let x = 0; x <= l; x += 12) g.lineTo(x, h * (k + .5) / 14 + Math.sin(x / 46 + k * .7 + (c[1] === '0' ? 1.6 : 0)) * h * .05); g.stroke(); } }
  const b = (x0, y0, x1, y1) => { const d = g.createLinearGradient(x0, y0, x1, y1); d.addColorStop(0, '#0000003d'); d.addColorStop(1, '#0000'); g.fillStyle = d; g.fillRect(0, 0, l, h); }; b(0, 0, 0, 12); b(0, h, 0, h - 9); b(0, 0, 9, 0); b(l, 0, l - 9, 0); const r = g.createLinearGradient(0, 0, l, h); r.addColorStop(.3, '#fff0'); r.addColorStop(.45, '#ffffff26'); r.addColorStop(.6, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, l, h); g.restore();
}
// Le dos de l'étiquette : société, pastille holographique, code et certificat. Dessin d'attente, le scan montre le vrai
export function etiquetteDos(x, l = 1024) {
  const f = forme(x.so), c = document.createElement('canvas'), k = l / 1000, H = 1000 * f.et[3] / f.et[2]; c.width = l; c.height = Math.round(H * k); const g = c.getContext('2d'); g.scale(k, k);
  const S = { PSA: ['#d4202f', '#fdfdfb', '#1d3f94'], PCA: ['#17171c', '#fbfbf8', '#a67c2d'], CCC: x.no === '10BL' ? ['#08080a', '#08080a', '#fff'] : x.no === '10GL' ? ['#b98238', '#d9a857', '#17171c'] : ['#fbfbf9', '#fbfbf9', '#111114'], BGS: ['#17171c', '#d8dce0', '#17171c'], CGC: ['#121318', '#eceff2', '#121318'], SGC: ['#0d0d10', '#0d0d10', '#fff'], CollectAura: ['#30376d', '#3c4583', '#fff'], Pure: ['#30376d', '#fbfbf9', '#17171c'], ACE: ['#1a1b22', '#1a1b22', '#fff'] }[x.so] || ['#2b2b33', '#fbfbf9', '#17171c'], nom = { BGS: 'BECKETT', CollectAura: 'COLLECT AURA', Pure: 'PURE GRADING' }[x.so] || (x.so === 'Autre' ? '' : x.so || '');
  g.fillStyle = S[0]; g.beginPath(); g.roundRect(0, 0, 1000, H, 12); g.fill(); g.fillStyle = S[1]; g.beginPath(); g.roundRect(16, 16, 968, H - 32, 6); g.fill(); g.fillStyle = S[2]; g.textAlign = 'center'; g.textBaseline = 'middle'; let t = 118; do g.font = `900 ${t}px ${POL}`; while (g.measureText(nom).width > 400 && --t); g.fillText(nom, 500, H / 2 - 14); g.font = `600 30px ${POL}`; g.fillText('CARTE AUTHENTIFIÉE ET NOTÉE', 500, H / 2 + 70, 460);
  const o = g.createLinearGradient(50, H / 2 - 85, 220, H / 2 + 85); ['#9fd8ff', '#e6b8ff', '#ffe9a8', '#a8ffd9', '#b9c6ff'].forEach((a, i) => o.addColorStop(i / 4, a)); g.fillStyle = o; g.beginPath(); g.arc(138, H / 2, 82, 0, 7); g.fill(); g.strokeStyle = '#ffffffa0'; g.lineWidth = 2; for (let i = 0; i < 12; i++) { g.beginPath(); g.ellipse(138, H / 2, 80, 26, i * Math.PI / 12, 0, 7); g.stroke(); }
  const m = 21, cq = Math.min(152, H - 112), e = cq / m, X = 862 - cq / 2, Y = H / 2 - cq / 2 - 16; g.fillStyle = '#fff'; g.fillRect(X - 10, Y - 10, cq + 20, cq + 20); g.fillStyle = '#111'; let p = 11; for (const z of String(x.ce || x.n)) p = (p * 31 + z.charCodeAt(0)) % 99991; for (let i = 0; i < m * m; i++) { p = (p * 137 + 53) % 99991; const a = i % m, b = i / m | 0, coin = a < 7 && b < 7 || a > 13 && b < 7 || a < 7 && b > 13; if (!coin && p % 2) g.fillRect(X + a * e, Y + b * e, e + .4, e + .4); } for (const [a, b] of [[0, 0], [14, 0], [0, 14]]) { g.fillStyle = '#111'; g.fillRect(X + a * e, Y + b * e, 7 * e, 7 * e); g.fillStyle = '#fff'; g.fillRect(X + (a + 1) * e, Y + (b + 1) * e, 5 * e, 5 * e); g.fillStyle = '#111'; g.fillRect(X + (a + 2) * e, Y + (b + 2) * e, 3 * e, 3 * e); }
  g.fillStyle = S[2]; g.font = `600 32px ${POL}`; if (x.ce) g.fillText(x.ce, 862, Y + cq + 34, 190); finir(g, 1000, H); return c;
}
