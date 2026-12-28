// Rapport PDF d'un lot, fabriqué sur l'appareil : texte vectoriel, polices intégrées, photos en JPEG.
const W = 595.28, H = 841.89, M = 36, LG = W - 2 * M;
const NOIR = '17171c', JAUNE = 'ffd42a', GRIS = '6b6b74', BLANC = 'ffffff', FOND = 'f3f3f5';
const POLICES = 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/poppins/Poppins-';
const CP = { 0x20ac: 128, 0x201a: 130, 0x201e: 132, 0x2026: 133, 0x2018: 145, 0x2019: 146, 0x201c: 147, 0x201d: 148, 0x2022: 149, 0x2013: 150, 0x2014: 151, 0x152: 140, 0x153: 156, 0x160: 138, 0x161: 154 };
const INV = Object.fromEntries(Object.entries(CP).map(([u, c]) => [c, +u]));
const octets = t => [...String(t).replace(/[\s\u00a0\u202f]+/g, ' ').replace(/[☆★]/g, '*').replace(/δ/g, 'Delta').replace(/♀/g, 'F').replace(/♂/g, 'M').replace(/−/g, '-').normalize('NFC')]
  .map(c => { const u = c.codePointAt(0); return CP[u] ?? (u >= 32 && u < 127 || u >= 160 && u < 256 ? u : 0); }).filter(Boolean);
const n = x => +x.toFixed(3), rvb = h => [0, 2, 4].map(i => n(parseInt(h.slice(i, i + 2), 16) / 255)).join(' ');
const te = new TextEncoder();
const compresser = async d => new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());

// Lit les largeurs des lettres dans le fichier de police
function lirePolice(buf) {
  const v = new DataView(buf), T = {}; for (let i = 0; i < v.getUint16(4); i++) { const o = 12 + i * 16; T[String.fromCharCode(...new Uint8Array(buf, o, 4))] = v.getUint32(o + 8); }
  const em = v.getUint16(T.head + 18), nh = v.getUint16(T.hhea + 34); let c = 0;
  for (let i = 0; i < v.getUint16(T.cmap + 2); i++) { const o = T.cmap + v.getUint32(T.cmap + 8 + i * 8); if (v.getUint16(o) === 4) c = o; }
  const s = v.getUint16(c + 6), glyphe = u => { for (let i = 0; i < s; i += 2) if (u <= v.getUint16(c + 14 + i)) { const a = v.getUint16(c + 16 + s + i); if (u < a) return 0; const d = v.getInt16(c + 16 + 2 * s + i), p = c + 16 + 3 * s + i, r = v.getUint16(p); if (!r) return u + d & 65535; const g = v.getUint16(p + r + (u - a) * 2); return g ? g + d & 65535 : 0; } return 0; };
  const l = []; for (let k = 32; k < 256; k++) l.push(Math.round(v.getUint16(T.hmtx + 4 * Math.min(glyphe(INV[k] ?? k), nh - 1)) * 1000 / em));
  const q = x => Math.round(x * 1000 / em);
  return { l, haut: q(v.getInt16(T.hhea + 4)), bas: q(v.getInt16(T.hhea + 6)), boite: [36, 38, 40, 42].map(o => q(v.getInt16(T.head + o))), data: new Uint8Array(buf) };
}
let polices;
async function charger() {
  let c; try { c = await caches.open('rapport-1'); } catch {}
  return Promise.all(['Light', 'Medium', 'Bold'].map(async g => { const u = POLICES + g + '.ttf'; let r = await c?.match(u); if (!r) { r = await fetch(u); if (!r.ok) throw Error('police'); await c?.put(u, r.clone()).catch(() => {}); } return lirePolice(await r.arrayBuffer()); }));
}

export async function creer({ titre, auteur, date, cartes, total, nb, offre, notes, tranches, eur }) {
  const F = await (polices ??= charger().catch(e => { polices = null; throw e; }));
  const L = 0, R = 1, B = 2, pages = [], images = new Map(); let c;
  const Y = y => n(H - y), larg = (t, f, s, e = 0) => octets(t).reduce((a, k) => a + F[f].l[k - 32] * s / 1000 + e, 0);
  const rect = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); const k = r * .5523, X = x + w, y2 = y + h, p = (...a) => a.map((v, i) => i % 2 ? Y(v) : n(v)).join(' ');
    return `${p(x + r, y)} m ${p(X - r, y)} l ${p(X - r + k, y, X, y + r - k, X, y + r)} c ${p(X, y2 - r)} l ${p(X, y2 - r + k, X - r + k, y2, X - r, y2)} c ${p(x + r, y2)} l ${p(x + r - k, y2, x, y2 - r + k, x, y2 - r)} c ${p(x, y + r)} l ${p(x, y + r - k, x + r - k, y, x + r, y)} c h`; };
  const boite = (x, y, w, h, r, col, trait) => c.push(`${col ? rvb(col) + ' rg ' : ''}${trait ? rvb(trait) + ' RG .8 w ' : ''}${rect(x, y, w, h, r)} ${col && trait ? 'B' : col ? 'f' : 'S'}`);
  const ombre = (x, y, w, h, r) => { c.push('q /O gs 0 0 0 rg'); for (const d of [1, 2.5, 4.5]) c.push(rect(x - d * .5, y + d * .4, w + d, h + d, r + d * .5) + ' f'); c.push('Q'); };
  const tuile = (x, y, w, h, r = 16, col = BLANC) => { ombre(x, y, w, h, r); boite(x, y, w, h, r, col); };
  const texte = (t, x, y, f, s, col = NOIR, { a = 0, e = 0 } = {}) => { const w = larg(t, f, s, e); c.push(`BT /F${f} ${n(s)} Tf ${n(e)} Tc ${rvb(col)} rg ${n(x - a * w)} ${Y(y)} Td <${octets(t).map(k => k.toString(16).padStart(2, '0')).join('')}> Tj ET`); return w; };
  const court = (t, f, s, w) => { t = String(t); if (larg(t, f, s) <= w) return t; while (t.length > 1 && larg(t + '…', f, s) > w) t = t.slice(0, -1).trimEnd(); return t + '…'; };
  const lignes = (t, f, s, w, max) => { const o = ['']; for (const m of String(t).split(' ')) { const l = o.at(-1), z = l ? l + ' ' + m : m; if (!l || larg(z, f, s) <= w) o[o.length - 1] = z; else o.push(m); } if (o.length > max) { o[max - 1] = o.slice(max - 1).join(' '); o.length = max; } return o.map(l => court(l, f, s, w)); };
  const taille = (t, f, s, w) => Math.min(s, s * w / larg(t, f, s));
  const pilule = (t, x, y, f, s, fond, col, { a = 0, trait, h = s * 2, m = s * .95 } = {}) => { const w = larg(t, f, s) + 2 * m; x -= a * w; boite(x, y, w, h, h / 2, fond, trait); texte(t, x + m, y + h / 2 + s * .35, f, s, col); return w; };
  // Carte posée à plat ou inclinée (angle en degrés), centrée sur x, y
  const carte = (k, x, y, w, ang = 0) => {
    const h = w * 1.395, r = w * .045, a = -ang * Math.PI / 180, cs = n(Math.cos(a)), sn = n(Math.sin(a));
    c.push(`q ${cs} ${sn} ${n(-sn)} ${cs} ${n(x)} ${Y(y)} cm 1 0 0 1 ${n(-x)} ${n(-(H - y))} cm`); ombre(x - w / 2, y - h / 2, w, h, r);
    if (k.img) { if (!images.has(k.img)) images.set(k.img, images.size); c.push(`q ${rect(x - w / 2, y - h / 2, w, h, r)} W n ${n(w)} 0 0 ${n(h)} ${n(x - w / 2)} ${Y(y + h / 2)} cm /I${images.get(k.img)} Do Q`); }
    else { boite(x - w / 2, y - h / 2, w, h, r, '2a2a31'); const l = lignes(k.nom, B, w * .1, w * .8, 3); l.forEach((t, i) => texte(t, x, y + (i - (l.length - 1) / 2) * w * .13, B, w * .1, JAUNE, { a: .5 })); }
    c.push('Q');
  };
  const embleme = (x, y, s) => { boite(x, y, s, s, s / 2, NOIR); const p = (dx, ang, col) => { const w = s * .3, h = w * 1.4, X = x + s / 2 + dx, V = y + s / 2, a = -ang * Math.PI / 180, cs = n(Math.cos(a)), sn = n(Math.sin(a)); c.push(`q ${cs} ${sn} ${n(-sn)} ${cs} ${n(X)} ${Y(V)} cm 1 0 0 1 ${n(-X)} ${n(-(H - V))} cm`); boite(X - w / 2, V - h / 2, w, h, w * .16, col, NOIR); c.push('Q'); }; p(-s * .1, -14, BLANC); p(s * .1, 10, JAUNE); };
  const page = () => { c = []; pages.push(c); c.push('/Fond sh'); };
  const rubrique = (t, s, y) => { boite(M, y, 28, 28, 14, JAUNE); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) boite(M + 8.2 + i * 6.6, y + 8.2 + j * 6.6, 5, 5, 1.2, null, NOIR); texte(t, M + 38, y + 12, B, 13); texte(s, M + 38, y + 24, L, 8.5, GRIS); };
  const prix = k => k.prix > 0 ? eur(k.prix) : 'Non estimée', quoi = q => `${q} carte${q > 1 ? 's' : ''}`;

  // --- Couverture ---
  page(); embleme(M, 32, 34); texte('ESTIMATION', M + 44, 54, R, 13, NOIR, { e: 3.2 });
  pilule(date, W - M, 38, R, 8.5, BLANC, NOIR, { a: 1, h: 23, m: 13 });
  const hy = 84, hh = 206; boite(M, hy, LG, hh, 26, NOIR);
  c.push(`q ${rect(M, hy, LG, hh, 26)} W n /Halo sh /G gs`); texte('Collection', M + 14, hy + 84, B, 88, BLANC); c.push('Q');
  const phares = cartes.filter(k => k.prix > 0 || k.img), ev = phares.slice(0, 5);
  const cx = W - M - 128, N = ev.length, ecart = N > 3 ? 32 : 46;
  // La plus belle au centre, posée en dernier
  ev.map((k, i) => ({ k, p: i ? (i % 2 ? -1 : 1) * Math.ceil(i / 2) : 0, i })).sort((a, b) => b.i - a.i).forEach(({ k, p, i }) => carte(k, cx + p * ecart, hy + hh / 2 + Math.abs(p) * 7, i ? 82 : 96, p * 9));
  const gl = 236; lignes(titre, B, 17, gl, 2).forEach((t, i) => texte(t, M + 24, hy + 40 + i * 21, B, 17, BLANC));
  const dy = hy + 40 + (lignes(titre, B, 17, gl, 2).length - 1) * 21;
  if (auteur) texte(court(auteur, L, 9.5, gl), M + 24, dy + 17, L, 9.5, 'b9b9c2');
  texte('Valeur estimée', M + 24, hy + 112, L, 11, 'd6d6dc'); const te1 = eur(total); texte(te1, M + 23, hy + 146, B, taille(te1, B, 36, gl), JAUNE);
  const pw = pilule(quoi(nb), M + 24, hy + 164, R, 9, null, BLANC, { trait: BLANC, h: 23, m: 12 });
  if (offre) pilule('Prix proposé : ' + eur(offre), M + 24 + pw + 8, hy + 164, B, 9, JAUNE, NOIR, { h: 23, m: 12 });
  // Chiffres clés
  const val = cartes.filter(k => k.prix > 0), nval = val.reduce((s, k) => s + k.nb, 0), et = {}; for (const k of cartes) et[k.etat] = (et[k.etat] || 0) + k.nb;
  const etat = Object.entries(et).sort((a, b) => b[1] - a[1])[0], cle = [[quoi(nb), cartes.length > 1 ? `${cartes.length} références` : '1 référence'], [nval ? eur(total / nval) : 'Aucune', 'Valeur moyenne'], [val[0] ? eur(val[0].prix) : 'Aucune', 'Carte la plus cotée'], [etat[0].replace(/ \(.*/, ''), etat[1] === nb ? 'État de toutes les cartes' : 'État le plus courant']];
  const kw = (LG - 30) / 4; cle.forEach(([v, t], i) => { const x = M + i * (kw + 10); tuile(x, 302, kw, 58, 15); texte(v, x + 13, 328, B, taille(v, B, 14.5, kw - 26)); texte(t, x + 13, 345, L, taille(t, L, 8, kw - 26), GRIS); });
  // Pièces phares
  const top = phares.slice(0, 3), seul = top.length === 1; rubrique(seul ? 'La carte' : 'Pièces phares', seul ? 'Photo et estimation' : 'Les plus belles valeurs du lot', 378);
  const tw = seul ? LG : (LG - 12 * (top.length - 1)) / top.length;
  top.forEach((k, i) => { const x = M + i * (tw + 12), y = 418, m = x + tw / 2; tuile(x, y, tw, 226, 18); boite(x + 8, y + 8, tw - 16, 160, 12, 'fff7d1');
    carte(k, m, y + 86, 100); pilule(prix(k), m, y + 151, B, 11, BLANC, NOIR, { a: .5, trait: NOIR, h: 25, m: 13 });
    if (k.nb > 1) pilule('× ' + k.nb, x + tw - 14, y + 14, B, 9, NOIR, JAUNE, { a: 1 });
    texte(court(k.nom, B, 11, tw - 20), m, y + 192, B, 11, NOIR, { a: .5 }); texte(court(k.sous, L, 7.8, tw - 20), m, y + 204, L, 7.8, GRIS, { a: .5 }); texte(court(k.etat + (k.note ? ', ' + k.note : ''), R, 7.8, tw - 20), m, y + 216, R, 7.8, NOIR, { a: .5 }); });
  // Répartition de la valeur : une seule série, barres jaunes sur fond noir, valeurs écrites en clair
  const by = 658, bh = 132, gw = 312; boite(M, by, gw, bh, 18, NOIR); texte('Où se trouve la valeur', M + 18, by + 24, B, 11, BLANC); texte('Part de chaque tranche de prix dans le total', M + 18, by + 36, L, 7.8, 'b9b9c2');
  const mx = Math.max(...tranches.map(t => t.val), .01), hl = 80 / Math.max(4, tranches.length);
  tranches.forEach((t, i) => { const y = by + 46 + i * hl; texte(t.nom, M + 18, y + 11, R, 7.8, BLANC); const l = 118 * t.val / mx; if (l > 0) boite(M + 92, y + 3.5, Math.max(l, 3), 10, 3, JAUNE); texte(`${Math.round(t.val / (total || 1) * 100)} %`, M + 92 + Math.max(l, 3) + 6, y + 11.5, B, 8, BLANC); texte(quoi(t.nb), M + gw - 18, y + 11, L, 7.8, 'b9b9c2', { a: 1 }); });
  if (!tranches.length) texte('Aucune carte estimée pour le moment.', M + 18, by + 70, R, 9, BLANC);
  const nx = M + gw + 12, nw = LG - gw - 12; tuile(nx, by, nw, bh, 18); texte('À savoir', nx + 16, by + 24, B, 11);
  // Le texte rétrécit un peu si besoin, pour qu'aucune note ne soit coupée
  let nt = 7.5, nl; do nl = notes.flatMap(t => lignes(t, L, nt, nw - 32, 9)); while (nl.length * nt * 1.36 > bh - 40 && (nt -= .25) > 5); nl.forEach((l, i) => texte(l, nx + 16, by + 39 + i * nt * 1.36, L, nt, GRIS));

  // --- Inventaire ---
  if (cartes.length > 3) {
    const C = cartes.length > 27 ? 4 : 3, S = C, g = 12, y0 = 104, w = (LG - g * (C - 1)) / C, h = (694 - g * (S - 1)) / S, iw = C === 3 ? 102 : 66, s = C === 3 ? 1 : .84;
    cartes.forEach((k, i) => { const p = i % (C * S); if (!p) { page(); rubrique('Toutes les cartes', 'De la plus cotée à la moins cotée', 40); pilule(`${quoi(nb)}, ${eur(total)}`, W - M, 42, B, 9, NOIR, JAUNE, { a: 1, h: 24, m: 13 }); }
      const x = M + p % C * (w + g), y = y0 + Math.floor(p / C) * (h + g), ph = iw * 1.395 + 12, m = x + w / 2; tuile(x, y, w, h, 15); boite(x + 7, y + 7, w - 14, ph, 10, FOND); carte(k, m, y + 7 + ph / 2, iw);
      if (k.nb > 1) pilule('× ' + k.nb, x + w - 12, y + 12, B, 8.5 * s, NOIR, JAUNE, { a: 1 });
      const b = y + h - (C === 3 ? 10 : 7); texte(court(k.nom, B, 10 * s, w - 24), x + 12, y + ph + 20 * s + 2, B, 10 * s); texte(court(k.sous, L, 7.2 * s, w - 24), x + 12, y + ph + 31 * s + 2, L, 7.2 * s, GRIS);
      const pp = prix(k), vw = pilule(pp, x + w - 11, b - 17 * s, B, 8.6 * s, k.prix > 0 ? JAUNE : FOND, NOIR, { a: 1, h: 18 * s, m: 8 * s }); const lw = w - vw - 28, en = k.etat.replace(/ \(.*/, '');
      texte(en, x + 12, b - (k.note ? 9.5 : 5.5) * s, R, taille(en, R, 7.6 * s, lw)); if (k.note) texte(court(k.note, L, 6.4 * s, lw), x + 12, b - 1 * s, L, 6.4 * s, GRIS); });
  }
  pages.forEach((p, i) => { c = p; texte(court(titre, L, 7.5, 300), M, 820, L, 7.5, GRIS); texte(`${i + 1} / ${pages.length}`, W - M, 820, R, 7.5, NOIR, { a: 1 }); });

  // --- Écriture du fichier ---
  const obj = [], sort = [], pos = []; let o = 0; const met = x => { const b = typeof x === 'string' ? te.encode(x) : x; sort.push(b); o += b.length; };
  const flux = (d, data) => [`<<${d}/Length ${data.length}>>stream\n`, data, '\nendstream'], ref = i => `${i} 0 R`, hexa = t => '<FEFF' + [...String(t)].map(k => k.codePointAt(0) > 65535 ? '' : k.codePointAt(0).toString(16).padStart(4, '0')).join('') + '>';
  obj.push(['<</Type/Catalog/Pages 2 0 R/Lang(fr-FR)/ViewerPreferences<</DisplayDocTitle true>>>>'], null, [`<</Title ${hexa(titre)}${auteur ? '/Author ' + hexa(auteur) : ''}>>`]);
  const fid = []; for (const [i, f] of F.entries()) { const nom = 'Poppins-' + ['Light', 'Medium', 'Bold'][i], a = obj.length + 1; obj.push(flux(`/Filter/FlateDecode/Length1 ${f.data.length}`, await compresser(f.data)), [`<</Type/FontDescriptor/FontName/${nom}/Flags 32/FontBBox[${f.boite.join(' ')}]/ItalicAngle 0/Ascent ${f.haut}/Descent ${f.bas}/CapHeight 700/StemV 90/FontFile2 ${ref(a)}>>`], [`<</Type/Font/Subtype/TrueType/BaseFont/${nom}/Encoding/WinAnsiEncoding/FirstChar 32/LastChar 255/Widths[${f.l.join(' ')}]/FontDescriptor ${ref(a + 1)}>>`]); fid.push(a + 2); }
  const im = []; for (const [k, i] of images) { obj.push(flux(`/Type/XObject/Subtype/Image/Width ${k.w}/Height ${k.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode`, k.data)); im.push(`/I${i} ${ref(obj.length)}`); }
  const deg = (a, b) => `<</FunctionType 2/Domain[0 1]/C0[${rvb(a)}]/C1[${rvb(b)}]/N 1>>`; obj.push([`<</Font<<${fid.map((f, i) => `/F${i} ${ref(f)}`).join('')}>>/XObject<<${im.join('')}>>/ExtGState<</O<</ca .035>>/G<</ca .035>>>>/Shading<</Fond<</ShadingType 2/ColorSpace/DeviceRGB/Coords[0 ${H} ${W} 0]/Function ${deg('f7f7f9', 'f3e6a8')}/Extend[true true]>>/Halo<</ShadingType 3/ColorSpace/DeviceRGB/Coords[${n(cx)} ${n(H - hy - hh / 2)} 0 ${n(cx)} ${n(H - hy - hh / 2)} 190]/Function ${deg('6a5a12', NOIR)}/Extend[false true]>>>>>>`]);
  const res = obj.length, ids = []; for (const p of pages) { obj.push(flux('/Filter/FlateDecode', await compresser(te.encode(p.join('\n')))), [`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources ${ref(res)}/Contents ${ref(obj.length + 1)}>>`]); ids.push(obj.length); }
  obj[1] = [`<</Type/Pages/Count ${ids.length}/Kids[${ids.map(ref).join(' ')}]>>`];
  met('%PDF-1.5\n'); met(new Uint8Array([37, 226, 227, 207, 211, 10])); obj.forEach((x, i) => { pos.push(o); met(`${i + 1} 0 obj\n`); x.forEach(met); met('\nendobj\n'); });
  const xr = o; met(`xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${pos.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${obj.length + 1}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${xr}\n%%EOF`);
  return new Blob(sort, { type: 'application/pdf' });
}
