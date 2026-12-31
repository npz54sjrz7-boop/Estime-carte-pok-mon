// Rubriques « Gradées » et « Scellé » de la collection. Aucune image officielle : la carte dans un slab dessiné ici, un emballage dessiné ici, ou ta photo.
import { GRADEURS, SOCIETES, nomSoc, lireEtiquette } from './gradeurs.mjs';
const EN_LIGNE = 'https://estime-carte-pok-mon.vercel.app', JOUR = 82800000;
// Une société absente de la liste est gardée sous le nom que tu écris
export const societe = s => typeof s !== 'string' ? 'Autre' : Object.hasOwn(SOCIETES, s) ? s : /^[\p{L}\d][\p{L}\d .&+'-]{0,19}$/u.test(s.trim()) ? s.trim() : 'Autre', NOTES = ['10', '9.5', '9', '8.5', '8', '7.5', '7', '6.5', '6', '5.5', '5', '4.5', '4', '3.5', '3', '2.5', '2', '1.5', '1', 'A'];
// type : [nom, largeur / hauteur, épaisseur / largeur]
export const GENRES = { display: ['Display', .95, .5], etb: ['ETB (Coffret Dresseur d\'Élite)', 1.08, .42], coffret: ['Coffret', .92, .18], bundle: ['Bundle', .72, .34], booster: ['Booster', .56, .05], blister: ['Blister', .74, .07], pokebox: ['Pokébox', .74, .24], deck: ['Deck', .72, .28], autre: ['Autre', 1, .3] };
export const ETATS = { neuf: 'Scellé, film intact', leger: 'Léger défaut', abime: 'Endommagé' };
const lireJ = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) || v; } catch { return v; } }, garderJ = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const frn = n => String(n).replace('.', ','), nombre = t => parseFloat(String(t).replace(/[\s€]/g, '').replace(',', '.'));
let K, U, el, G = null, P = null, cat = null, catP = null, file = false, stop = 0, tri = 'valeur', vit = null;
export function brancher(k) { K = k; U = k.U; el = k.el; G ??= lireJ('pk-grad', {}); P ??= lireJ('pk-scel', { d: 0, p: {} }); style(); }
const les = q => K.col().o.filter(x => x.k[0] === q);

// --- Prix ---
const cleG = x => x.id ? x.id + '|' + (x.ver || '') : null, noteDe = x => [x.so, x.no].join(' '), ditNote = x => [x.so === 'Autre' ? 'Gradée' : nomSoc(x.so).replace(/ \(.*/, ''), x.no === 'A' ? 'Authentique' : frn(x.no)].join(' ');
const vuG = x => G[cleG(x)] || null, serre = t => t.toUpperCase().replace(',', '.').replace(/\.0\b/, '').replace(/ AUTH\w*$/, 'A').replace(/\(.*?\)|\bGRAD(E|ING)\b|\s/g, ''), memeNote = (a, x) => serre(a) === serre(noteDe(x)) || serre(a) === serre(nomSoc(x.so) + ' ' + x.no);
// Prix d'un exemplaire. Le tien passe toujours devant. rep : repère Cardmarket, toutes langues
export function prix(x) {
  const m = K.col().m[x.k], e = estimer(x); return m > 0 ? { p: m, t: 'ton prix', e } : e;
}
// Aucune vente dans ta note : la même note chez une autre société, la plus vendue. Un simple repère, jamais compté dans le total
function voisin(x) { if (x.no === 'A') return null; const q = new RegExp('\\s' + x.no.replace('.', '\\.') + '$'), n = (vuG(x)?.n || []).filter(n => q.test(n[0].replace(',', '.').replace(/\.0$/, '')) && n[2] > 1).sort((a, b) => b[2] - a[2])[0]; return n ? { p: n[1], nb: n[2], rep: 2, de: n[0], t: 'repère' } : null; }
function estimer(x) {
  if (x.k[0] === 'g') { const n = vuG(x)?.n?.find(n => memeNote(n[0], x)); return n ? { p: n[1], nb: n[2], j: n[3], t: n[2] < 3 ? 'peu de ventes' : 'ventes' } : voisin(x); }
  const v = x.i && P.p[x.i]; if (!v) return null; return v[1] > 0 ? { p: v[1], nb: v[2], u: v[3], cm: v[0], t: v[2] < 3 ? 'peu de ventes' : 'ventes' } : v[0] > 0 ? { p: v[0], rep: 1, t: 'repère' } : null;
}
// Un repère ne compte dans le total que si tu l'as demandé, comme pour les cartes
export function total(q) { let s = 0, sans = 0, rep = 0, a = 0, va = 0, n = 0; for (const x of les(q)) { const v = prix(x), k = x.q || 1; n += k; const ok = v && (!v.rep || v.rep === 1 && K.col().r); if (ok) s += v.p * k; else if (v) rep++; else sans++; if (x.a > 0) { a += x.a * k; if (ok) va += v.p * k; else a -= x.a * k; } } return { s: U.cents(s), sans, rep, a: U.cents(a), gain: U.cents(va - a), n }; }
async function lireNotes(x) {
  let i = vuG(x)?.i, r; if (!i) { r = await U.ventes({ carte: x.n, num: x.num || '', ext: x.s || '', sid: x.id.slice(0, x.id.lastIndexOf('-')) }); i = r.trouve ? r.id : 0; }
  r = i ? await U.ventes({ id: i, ...(x.ver ? { version: x.ver } : {}) }) : {};
  G[cleG(x)] = { d: Date.now(), i, n: r.notes || r.gradees || [], v: (r.versions || []).map(v => [v[0], v[1]]) }; garderJ('pk-grad', G); return G[cleG(x)];
}
export async function lireCat() {
  if (cat) return cat; return catP ??= (async () => { try { const r = await fetch((location.port === '8795' ? EN_LIGNE : '') + '/scelles', { referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(55000) }), j = r.ok && await r.json(); if (!Array.isArray(j?.p)) throw Error('scelles'); cat = j.p.map(x => ({ x, t: K.net([x[1], x[2], x[5], MOTS[x[3]] || '', /3-Pack/.test(x[5]) ? 'tripack 3 boosters' : ''].join(' ')) })); return cat; } finally { catP = null; } })();
}
const MOTS = { etb: 'etb coffret dresseur elite', display: 'display boite', bundle: 'bundle 6 boosters', pokebox: 'pokebox tin boite metal', blister: 'blister', booster: 'booster', deck: 'deck', coffret: 'coffret' };
async function actualiserS() { const L = les('s').filter(x => x.i); if (!L.length || Date.now() - P.d < JOUR && L.every(x => P.p[x.i])) return false; const c = await lireCat(), M = new Map(c.map(z => [z.x[0], z.x])), p = {}; for (const x of L) { const v = M.get(x.i); p[x.i] = v ? [v[4] || 0, v[6] || 0, v[7] || 0, v[8] || ''] : P.p[x.i] || [0, 0, 0, '']; } P = { d: Date.now(), p }; garderJ('pk-scel', P); return true; }
// Une fois par jour, sans rien demander deux fois
export async function pomper(visible, dire) {
  if (file || Date.now() < stop) return; file = true;
  try { if (await actualiserS()) dire(); for (const x of les('g')) { if (!visible()) break; if (!x.id || Date.now() - (vuG(x)?.d || 0) < JOUR) continue; await lireNotes(x); dire(); await new Promise(f => setTimeout(f, 700)); } } catch { stop = Date.now() + 90000; }
  file = false;
}

// --- Images dessinées ---
const teinte = t => { let h = 0; for (const c of t || 'x') h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
export function boitier(x, grand) {
  const b = el('span', null, { className: 'gsl' }); if (x.img) { b.classList.add('ph'); b.append(el('img', null, { src: x.img, alt: '' })); return b; }
  const e = el('span', null, { className: 'gse' }), w = el('span'); w.append(el('b', x.n), el('small', [x.s, x.num].filter(Boolean).join(', '))); const sg = x.so === 'Autre' ? '' : x.so === 'CollectAura' ? 'Collect Aura' : x.so, si = el('i', sg); si.classList.toggle('long', sg.length > 4); e.append(si, w, el('strong', frn(x.no))); const v = K.visuel({ n: x.n, ref: x.ref }, grand); v.classList.remove('grand'); b.append(e, v); return b;
}
export function emballage(x) {
  const g = GENRES[x.t] || GENRES.autre, b = el('span', null, { className: 'gob t-' + x.t }); b.style.setProperty('--r', x.img ? x.r || 1 : g[1]); b.style.setProperty('--t', teinte(x.s || x.n));
  if (x.img) { b.classList.add('ph'); b.append(el('img', null, { src: x.img, alt: '' })); return b; } b.style.setProperty('--l', Math.max(...(x.s || x.n).split(/\s+/).map(m => m.length))); b.append(el('b', x.s || x.n), el('small', x.s && x.n && !K.net(x.n).includes(K.net(x.s)) ? x.n : g[0])); return b;
}
const dessin = (x, grand) => x.k[0] === 'g' ? boitier(x, grand) : emballage(x);
const sous = x => x.k[0] === 'g' ? [ditNote(x), x.s, x.num && 'n° ' + x.num, x.v].filter(Boolean).join(', ') : [GENRES[x.t]?.[0], x.s].filter(Boolean).join(', ');

// --- La rubrique ---
export function rubrique(q) {
  const L = les(q), T = total(q), g = q === 'g', V = x => { const p = prix(x); return p ? p.p * (x.q || 1) : -1; }, t = el('section', null, { className: 'cltete' }), c = el('div', null, { className: 'clchiffre' }), duo = el('div', null, { className: 'clduo' }), v = el('div', null, { className: 'clvals' });
  t.append(el('h2', g ? 'Cartes gradées' : 'Produits scellés')); c.append(el('strong', String(T.n)), el('span', g ? T.n > 1 ? 'cartes gradées' : 'carte gradée' : T.n > 1 ? 'produits scellés' : 'produit scellé')); t.append(c);
  const d1 = el('div'), d2 = el('div'); d1.append(el('span', 'Valeur'), el('strong', U.eur(T.s)), el('small', T.sans ? `${T.sans} sans prix` : '')); d2.append(el('span', 'Payé'), el('strong', T.a ? U.eur(T.a) : '…'), el('small', T.a ? `${T.gain < 0 ? 'Moins-value' : 'Plus-value'} : ${U.eur(Math.abs(T.gain))}` : 'À noter dans chaque fiche')); v.append(d1, d2); if (L.length) t.append(v);
  if (T.rep) { const r = el('p', q === 'g' ? `${K.pl(T.rep, 'carte')} sans vente dans ta note : repère d'une autre société de gradation affiché, hors total.` : `${K.pl(T.rep, 'produit')} sans vente française connue : repère Cardmarket affiché, hors total.`, { className: 'clinfo' }); t.append(r); }
  if (L.length) duo.append(K.bt('Vue 3D', 'main clmode', () => vitrine(q))); else duo.style.gridTemplateColumns = '1fr'; duo.append(K.bt('Ajouter', L.length ? 'clrep' : 'main', () => g ? ajouterG() : ajouterS())); t.append(duo);
  const X = [t]; if (!L.length) { X.push(el('p', g ? 'Aucune carte gradée pour le moment. Touche « Ajouter » : prends le slab en photo, ou tape le nom ou le numéro de la carte.' : 'Aucun produit scellé pour le moment. Touche « Ajouter » : tape son nom, ou prends-le en photo.', { className: 'clvide' })); return X; }
  if (L.length > 3) { const s = el('select', null, { className: 'claller' }); s.setAttribute('aria-label', 'Ordre d\'affichage'); for (const [k, n] of [['valeur', 'Les plus chers d\'abord'], ['recent', 'Derniers ajoutés d\'abord'], ['serie', 'Par série']]) s.append(el('option', n, { value: k })); s.value = tri; s.onchange = () => { tri = s.value; K.dessiner(); }; X.push(s); }
  const z = el('div', null, { className: 'clgrille gsg' }); z.style.marginTop = '14px';
  for (const x of ranges(q)) { const b = K.bt(null, 'clpoche', () => fiche(x)), i = el('span', null, { className: 'gsi' + (g ? '' : ' o') }), l = el('span', null, { className: 'cllegende' }), p = prix(x); b.dataset.k = x.k; i.append(dessin(x)); if (x.q > 1) i.append(el('em', '×' + x.q));
    l.append(el('b', x.n), el('span', sous(x)), el('span', p ? `${U.eur(p.p)}${p.t && p.t !== 'ventes' ? ` (${p.t})` : ''}` : 'Sans prix', { className: 'clprix' + (p ? '' : ' sans') })); b.append(i, l); b.setAttribute('aria-label', `${x.n}, ${sous(x)}${p ? ', ' + U.eur(p.p) : ''}`); z.append(b); }
  X.push(z); return X;
  function ranges() { const R = [...L].reverse(); return tri === 'valeur' ? R.sort((a, b) => V(b) - V(a)) : tri === 'serie' ? R.sort((a, b) => (a.s || '').localeCompare(b.s || '', 'fr')) : R; }
}
const rangs = q => { const R = [...les(q)].reverse(), V = x => (prix(x)?.p || 0) * (x.q || 1); return tri === 'valeur' ? R.sort((a, b) => V(b) - V(a)) : tri === 'serie' ? R.sort((a, b) => (a.s || '').localeCompare(b.s || '', 'fr')) : R; };
const champ = (t, x, id) => { x.id = id; return [el('label', t, { htmlFor: id }), x]; }, liste = (O, v) => { const s = el('select'); for (const [k, n] of O) s.append(el('option', n, { value: k })); s.value = v; return s; }, saisie = (v, p, o) => el('input', null, { type: 'text', value: v || '', placeholder: p || '', autocomplete: 'off', maxLength: 80, ...o }), euros = v => saisie(v > 0 ? frn(v) : '', 'Facultatif', { inputMode: 'decimal' });
function enregistrer(x, m) { const c = K.col(), i = c.o.findIndex(y => y.k === x.k); for (const k in x) if (x[k] === '' || x[k] == null) delete x[k]; if (i < 0) c.o.push(x); else c.o[i] = x; if (m !== undefined) K.noter(x.k, m); return K.garder(); }
// Ta photo : assez fine pour la vue 3D, assez légère pour la mémoire commune
async function photo(f, L = 460) { const b = await createImageBitmap(f), k = Math.min(1, L / Math.min(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); return { img: c.toDataURL('image/jpeg', .74), r: Math.round(Math.max(.4, Math.min(2, b.width / b.height)) * 100) / 100 }; }
function prendre(t, f) { const i = el('input', null, { type: 'file', accept: 'image/*', hidden: true }), b = K.bt(t, '', () => i.click()); i.onchange = () => { const z = i.files[0]; i.value = ''; if (z) f(z, b); }; return [i, b]; }
function fiche(x) {
  const g = x.k[0] === 'g', id = 'gsf' + Math.random().toString(36).slice(2, 6), v = el('span', null, { className: 'gsi grand' + (g ? '' : ' o') }), pv = el('strong', '', { className: 'clpv' }), n = el('p', '', { className: 'mut' }), C = el('details', null, { className: 'clbou' }), L = el('div', null, { className: 'clliens' }), pi = euros(K.col().m[x.k]); let d; v.append(dessin(x, true));
  const voir = () => { const p = prix(x), e = p?.e === undefined ? p : p.e, k = x.q || 1; pv.textContent = p ? U.eur(p.p) + (k > 1 ? ` × ${k} = ${U.eur(U.cents(p.p * k))}` : '') : g && x.id && !vuG(x) ? 'Recherche des ventes…' : 'Sans prix';
    const dit = !e ? '' : e.rep === 2 ? `Aucune vente connue en ${ditNote(x)}. Repère, hors total : ${frn(e.de)} se vend ${U.eur(e.p)}, d'après ${K.pl(e.nb, 'vente')} en France. Le prix change d'une société à l'autre : note le tien.` : e.rep ? `Repère Cardmarket, toutes langues : ${U.eur(e.p)}. Aucune vente française connue, à prendre avec prudence.` : `${p.t === 'ton prix' ? `Mon estimation : ${U.eur(e.p)}, d'après` : 'D\'après'} ${K.pl(e.nb, 'vente')} ${e.nb > 1 ? 'réussies' : 'réussie'} en France${g ? ` en ${ditNote(x)}` : ''}${e.j ? `, la dernière le ${e.j.split('-').reverse().join('/')}` : ''}.${e.nb < 3 ? ' C\'est peu, à prendre avec prudence.' : ''}`;
    n.textContent = [p?.t === 'ton prix' ? 'Ton prix : c\'est lui qui compte.' : '', dit, !g && x.e !== 'neuf' && p && p.t !== 'ton prix' ? 'Ce prix vaut pour un scellé au film intact. Le tien vaut moins : note ton prix.' : '', !p && g && vuG(x) ? `Aucune vente connue en ${ditNote(x)}. Note ton prix.` : !p && !g ? 'Aucun prix fiable connu. Note ton prix.' : '', x.a > 0 ? `Payé ${U.eur(x.a)}${k > 1 ? ' pièce' : ''}${p ? ` : ${p.p >= x.a ? 'plus-value' : 'moins-value'} de ${U.eur(U.cents(Math.abs(p.p - x.a) * k))}` : ''}.` : ''].filter(Boolean).join(' ');
    const N = g ? vuG(x)?.n || [] : []; C.hidden = !N.length; if (N.length) { const t = el('table', null, { className: 'vent' }); for (const [a, b, c] of N) { const r = el('tr'); r.append(el('td', frn(a)), el('td', K.pl(c, 'vente')), el('td', U.eur(b))); t.append(r); } C.replaceChildren(el('summary', 'Prix connus par note'), t); } };
  const nom = g ? x.n : [x.n, x.s && !K.net(x.n).includes(K.net(x.s)) ? x.s : ''].filter(Boolean).join(' '), l = U.liens({ nom, sous: '', carte: nom, num: g ? x.num || '' : '', lang: 'fr', etat: 'NM', cm: g ? 0 : x.i > 0 ? x.i : 0, ce: 0, variant: 'normal', ed: '', extra: g ? [x.v, x.so === 'Autre' ? 'gradée' : nomSoc(x.so).replace(/ \(.*/, '') + ' ' + (x.no === 'A' ? '' : x.no)].filter(Boolean).join(' ') : 'scellé' });
  // Un objet scellé n'a pas d'état sur Cardmarket : le lien ouvre simplement sa fiche
  L.append(el('a', 'Cardmarket', { target: '_blank', rel: 'noopener', href: !g && x.i > 0 ? 'https://www.cardmarket.com/fr/Pokemon/Products?idProduct=' + x.i + '&language=2' : !g ? 'https://www.cardmarket.com/fr/Pokemon/Products/Search?searchString=' + encodeURIComponent(nom) : l.cm }), el('a', 'eBay : ventes réussies', { target: '_blank', rel: 'noopener', href: l.sold }));
  // GCC interdit de recopier ses ventes : on ouvre sa page des ventes réussies, déjà réglée sur cet objet
  L.append(el('a', 'GCC : ventes réussies', { target: '_blank', rel: 'noopener', href: 'https://gradedcardcenter.com/filtres?' + new URLSearchParams({ searchText: g ? [x.n.replace(/☆|★/g, '').replace(/-(ex|gx)$/i, ' $1').trim(), /\//.test(x.num || '') ? x.num : ''].join(' ').trim() : nom, status: 'SOLD', sortType: 'SOLD_LAST' }) }));
  pi.onchange = () => { K.noter(x.k, nombre(pi.value)); K.garder(); voir(); };
  const X = [v, el('p', sous(x), { className: 'mut' }), pv, n, C, L, U.ligneLarge(l.large)], S = g && GRADEURS[x.so];
  const VV = g && x.id && (G[x.id + '|']?.v || vuG(x)?.v) || []; if (VV.length > 1) { const s = liste(VV.map((v, i) => [i ? v[0] : '', v[1]]), x.ver || ''); s.onchange = () => { x.ver = s.value; x.v = s.value ? s.selectedOptions[0].textContent : ''; enregistrer(x); d.close(); K.dessiner(); fiche(x); }; X.push(...champ('Version de la carte', s, id + 'v')); }
  if (g && x.ce && S) { X.push(el('a', x.so === 'PCA' ? 'Vérifier le certificat chez PCA' : `Vérifier le certificat ${x.ce}`, { className: 'gscert', target: '_blank', rel: 'noopener', href: /\/$/.test(S[0]) && x.so !== 'PCA' ? S[0] + encodeURIComponent(x.ce) : S[0] })); if (x.so === 'PCA') X.push(el('p', `Numéro à taper : ${x.ce}`, { className: 'mut' })); }
  X.push(...champ(x.q > 1 ? 'Mon prix pour un exemplaire, en euros' : 'Mon prix, en euros', pi, id + 'p'), K.bt('Modifier', '', () => { d.close(); g ? formG({ ...x }) : formS({ ...x }); }), K.deuxFois('Retirer de ma collection', 'Confirmer : retirer définitivement', () => { const c = K.col(); c.o = c.o.filter(y => y.k !== x.k); K.noter(x.k, 0); K.garder(); d.close(); K.dessiner(); }));
  voir(); d = K.fenetre(x.n, ...X); d.querySelector('.cldh+*')?.scrollIntoView?.({ block: 'nearest' }); d.addEventListener('close', () => { K.dessiner(); vit?.maj?.(); });
  if (g && x.id && !(vuG(x)?.d > Date.now() - JOUR)) lireNotes(x).then(() => { if (d.isConnected) voir(); }, () => { if (d.isConnected && !prix(x)) { pv.textContent = 'Sans prix'; n.textContent = 'Les ventes ne répondent pas pour le moment. Réessaie plus tard.'; } });
}

// --- Ajouter une carte gradée ---
// Une étiquette CGC dorée est un « Pristine 10 » : son chiffre noir sur or est souvent illisible, sa couleur non
function doree(b, E) {
  const a = E.find(e => /GUARANT/i.test(e.texte)), z = E.find(e => a && e.y > a.y + a.h * .5 && e.y < a.y + a.h * 5); if (!z) return false; const c = document.createElement('canvas'); c.width = 60; c.height = 12; const g = c.getContext('2d'); g.drawImage(b, z.x * b.width, z.y * b.height, z.l * b.width, z.h * b.height, 0, 0, 60, 12);
  const d = g.getImageData(0, 0, 60, 12).data; let n = 0, or = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] > 180) { n++; if (d[i] - d[i + 2] > d[i] * .2) or++; } return n > 100 && or > n * .6;
}
export async function lireEtiq(f) { const b = await createImageBitmap(f), E = await U.ocr(await createImageBitmap(b), 'etiquette').catch(() => []), r = lireEtiquette(E, b.height / b.width); if (r.so === 'CGC' && !r.no && doree(b, E)) r.no = '10'; r.L = E.map(e => e.texte); return r; }
async function lireBoitier(f) {
  const r = await lireEtiq(f), L = r.L;
  const c = await U.reconnaitre(f).catch(() => ({ list: [] })); r.list = c.lang === 'fr' || !c.lang ? c.list : []; const ix = await U.catalogue();
  // Le numéro et le nom écrits sur l'étiquette confirment, ou remplacent, la carte vue dans le slab
  if (r.num) { const dit = K.net(L.join(' ')).replace(/ /g, ''), N = U.trouver(ix, '', r.num), M = N.relaxed ? [] : N.list.filter(h => K.net(h.c.name).split(' ').some(m => m.length > 3 && dit.includes(m))); if (M.length && !(r.list.length === 1 && M.some(h => h.c.id === r.list[0].c.id))) r.list = M; }
  return r;
}
function ajouterG(fait = '') {
  const q = el('input', null, { type: 'search', placeholder: 'Nom ou numéro : Lugia, 4/102…', autocomplete: 'off' }), l = el('div', null, { className: 'clliste' }), st = el('p', fait, { className: 'mut', role: 'status' }); q.setAttribute('aria-label', 'Nom ou numéro de la carte'); let d, n = 0, t, lu = {}, im = null;
  const base = h => ({ n: h.c.name, s: h.setName, num: U.etiquette(h.c.localId, h.sid, h.off), id: h.c.id, ref: { id: h.c.id, image: h.c.image, localId: h.c.localId } }), aller = x => { d.close(); formG({ k: neuve('g'), so: lu.so || (im ? '' : 'PSA'), no: lu.no || '', ce: lu.ce || '', ...x }, true, im, lu); };
  const lignes = L => l.replaceChildren(...L.slice(0, 40).map(h => { const b = K.bt(null, 'clligne', () => aller(base(h))), w = el('span'); w.append(el('b', h.c.name), el('span', `${h.setName}, n° ${U.etiquette(h.c.localId, h.sid, h.off)}`)); b.append(K.visuel({ n: h.c.name, ref: h.c }), w); return b; }));
  const chercher = async () => { const me = ++n, v = q.value.trim(); if (v.length < 2) { l.replaceChildren(); return; } st.textContent = 'Recherche…'; try { const ix = await U.catalogue(); if (me !== n) return; const seul = /^[a-z]{0,5}\d+[a-z]?(\s*\/\s*[a-z]{0,5}\d+)?$/i.test(v), r = U.trouver(ix, seul ? '' : v, seul ? v : ''), L = seul && r.relaxed ? [] : r.list; lignes(L); st.textContent = L.length > 40 ? `${L.length} cartes. Ajoute le numéro ou la série.` : L.length ? '' : 'Aucune carte trouvée.'; } catch { if (me === n) st.textContent = 'Le catalogue ne répond pas. Vérifie ta connexion.'; } };
  q.oninput = () => { clearTimeout(t); t = setTimeout(chercher, 250); };
  const [i, b] = prendre('Photo du slab', async f => { b.disabled = true; st.textContent = 'Lecture de l\'étiquette…'; try { lu = await lireBoitier(f); im = await photo(f); if (!d.isConnected) return; if (lu.list.length === 1) return aller(base(lu.list[0])); const dit = [lu.so && nomSoc(lu.so), frn(lu.no || '')].filter(Boolean).join(' '); lignes(lu.list); st.textContent = lu.list.length ? `${dit ? `Étiquette lue : ${dit}. ` : ''}Laquelle est la tienne ?` : `${dit ? `Étiquette lue : ${dit}. ` : ''}Je n'ai pas reconnu la carte : tape son nom.`; } catch { st.textContent = 'Cette photo n\'a pas pu être lue. Réessaie, ou tape le nom.'; } b.disabled = false; }), s = el('div', null, { className: 'clscan' }); s.append(b);
  d = K.fenetre('Ajouter une carte gradée', q, s, i, st, l, K.bt('Elle n\'est pas dans la liste', 'clbas', () => aller({ n: q.value.trim(), libre: 1 }))); d.classList.add('haut'); q.focus();
}
const neuve = q => q + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
function bloc(f, t, x) { const w = el('label', t); w.append(x); f.append(w); return x; }
// Photo facultative : elle remplace le dessin, et se retire quand on veut
function blocPhoto(f, x, voir, tenue) {
  const g = el('div', null, { className: 'clscan' }), [i, b] = prendre('Utiliser ma photo', async z => { b.disabled = true; try { Object.assign(x, await photo(z)); } catch { er.textContent = 'Cette photo est illisible.'; } b.disabled = false; poser(); }), er = el('p', '', { className: 'bad', role: 'alert' }), r = K.bt('Revenir au dessin', '', () => { delete x.img; delete x.r; poser(); }), u = K.bt('Garder la photo prise', '', () => { Object.assign(x, tenue); poser(); });
  const poser = () => { b.textContent = x.img ? 'Changer la photo' : 'Utiliser ma photo'; r.hidden = !x.img; u.hidden = !tenue || !!x.img; b.hidden = !u.hidden; voir(); }; g.append(b, u, r); f.append(i, g, er); poser();
}
const parPays = v => { const s = el('select'), P = new Map(); for (const [k, [n, p]] of Object.entries(SOCIETES)) { const g = ['France', 'États-Unis'].includes(p) ? p : 'Autres pays'; P.set(g, [...(P.get(g) || []), [k, g === 'Autres pays' ? `${n} (${p})` : n]]); }
  if (!v) s.append(new Option('Choisis', '')); for (const g of ['France', 'États-Unis', 'Autres pays']) { const o = el('optgroup'); o.label = g; o.append(...P.get(g).map(([k, n]) => new Option(n, k))); s.append(o); } s.append(new Option('Autre', 'Autre')); s.value = !v || SOCIETES[v] ? v || '' : 'Autre'; return s; };
function formG(x, neuf, tenue, lu = {}) {
  const f = el('form', null, { className: 'clform' }), v = el('span', null, { className: 'gsi grand' }), libre = x.libre || !x.id; delete x.libre; let d; f.append(v);
  if (libre) { const n = bloc(f, 'Nom de la carte', saisie(x.n)), s = bloc(f, 'Série', saisie(x.s)), u = bloc(f, 'Numéro', saisie(x.num, '4/102')); n.required = true; n.oninput = () => { x.n = n.value.trim(); voir(); }; s.oninput = () => { x.s = s.value.trim(); voir(); }; u.oninput = () => { x.num = u.value.trim(); voir(); }; } else f.append(el('p', [x.s, 'n° ' + x.num].join(', '), { className: 'mut' }));
  const duo = el('div', null, { className: 'gsduo' }); f.append(duo); const so = bloc(duo, 'Société de gradation', parPays(x.so)), no = bloc(duo, 'Note', liste([['', 'Choisis'], ...NOTES.map(n => [n, n === 'A' ? 'Authentique' : frn(n)])], x.no || '')), au = bloc(f, 'Nom de la société', saisie(so.value === 'Autre' && x.so !== 'Autre' ? x.so : '', 'Écrit sur le slab', { maxLength: 20 })), ce = bloc(f, 'Numéro de certificat (facultatif)', saisie(x.ce, 'Écrit sur l\'étiquette', { maxLength: 16 })), a = bloc(f, 'Prix payé, en euros', euros(x.a)), m = bloc(f, 'Mon prix aujourd\'hui, en euros', euros(K.col().m[x.k]));
  const voir = () => v.replaceChildren(dessin({ ...x, no: x.no || '?' }, true)); const socie = () => { au.parentElement.hidden = so.value !== 'Autre'; x.so = so.value === 'Autre' ? societe(au.value) : so.value; voir(); }; so.onchange = au.oninput = socie; au.parentElement.hidden = so.value !== 'Autre';
  if (tenue) duo.before(el('p', !lu.so ? 'Je n\'ai pas reconnu la société : choisis-la.' : `Étiquette lue : ${[nomSoc(lu.so), lu.no === 'A' ? 'Authentique' : frn(lu.no || '')].filter(Boolean).join(' ')}. ${lu.sur ? lu.no ? 'Vérifie avant d\'ajouter.' : 'Il manque la note : choisis-la.' : 'Le logo n\'est pas lisible, j\'ai reconnu la société à la mise en page : vérifie-la.'}`, { className: 'mut' })); no.onchange = () => { x.no = no.value; voir(); }; blocPhoto(f, x, voir, tenue);
  const er = el('p', '', { className: 'bad', role: 'alert' }); f.append(er, el('button', neuf ? 'Ajouter à ma collection' : 'Enregistrer', { type: 'submit', className: 'main' }));
  f.onsubmit = e => { e.preventDefault(); if (!so.value) { er.textContent = 'Choisis la société.'; so.focus(); return; } if (!no.value) { er.textContent = 'Choisis la note.'; no.focus(); return; } x.no = no.value; x.ce = ce.value.replace(/[^\w-]/g, '').slice(0, 16); x.a = nombre(a.value) > 0 ? U.cents(nombre(a.value)) : ''; const mv = nombre(m.value), av = K.col().m[x.k]; if (!x.n) x.n = 'Carte'; enregistrer(x, (mv > 0 ? U.cents(mv) : 0) === (av || 0) ? undefined : mv); d.close(); K.dessiner(); K.pomper(); };
  d = K.fenetre(x.n || 'Carte gradée', f);
}

// --- Ajouter un objet scellé ---
export function chercherS(L, v) {
  const m = K.net(v).split(' ').filter(w => w && !/^(de|du|des|la|le|les|d|l|pokemon|et|scelle|coffret)$/.test(w) || /^\d+$/.test(w)), veut = /coffret/.test(K.net(v)); if (!m.length && !veut) return [];
  const passe = f => L.filter(z => m.every(w => f(z, w)) && (!veut || /coffret/.test(z.t))); let R = passe((z, w) => (' ' + z.t).includes(' ' + w)); if (!R.length) R = passe((z, w) => (' ' + z.t).includes(' ' + w) || w.length > 4 && z.t.split(' ').some(y => Math.abs(y.length - w.length) < 3 && U.dist(y, w) <= (w.length > 7 ? 2 : 1)));
  // D'abord les produits vendus en France, puis ceux d'une série connue
  const n = z => (z.x[7] > 0 ? 1000 + Math.min(500, z.x[7]) : 0) + (z.x[2] ? 100 : 0) + (z.x[4] > 0 ? 10 : 0) - z.x[1].length / 10; return R.sort((a, b) => n(b) - n(a)).map(z => z.x);
}
const nomS = (n, s) => s && !K.net(n).includes(K.net(s)) ? `${n} ${s}` : n;
function ajouterS() {
  const q = el('input', null, { type: 'search', placeholder: 'ETB 151, display Origine Perdue…', autocomplete: 'off' }), l = el('div', null, { className: 'clliste gsl2' }), st = el('p', '', { className: 'mut', role: 'status' }); q.setAttribute('aria-label', 'Nom du produit'); let d, n = 0, t, im = null;
  const aller = x => { d.close(); formS({ k: neuve('s'), t: 'coffret', q: 1, e: 'neuf', ...x, ...(im || {}) }, true); };
  const chercher = async () => { const me = ++n, v = q.value.trim(); if (v.length < 2) { l.replaceChildren(); return; } st.textContent = cat ? '' : 'Je charge la liste des produits…'; try { const L = await lireCat(); if (me !== n) return; const R = chercherS(L, v); l.replaceChildren(...R.slice(0, 40).map(p => { const x = { i: p[0], n: nomS(p[1], p[2]), s: p[2], t: GENRES[p[3]] ? p[3] : 'autre' }, b = K.bt(null, 'clligne', () => { P.p[p[0]] = [p[4] || 0, p[6] || 0, p[7] || 0, p[8] || '']; aller(x); }), w = el('span'), i = el('span', null, { className: 'gsmini' }); i.append(emballage(x)); w.append(el('b', x.n), el('span', p[6] ? `${U.eur(p[6])}, ${K.pl(p[7], 'vente')} en France` : p[4] ? `Repère toutes langues : ${U.eur(p[4])}` : 'Sans prix connu'), ...(!p[6] && p[5] ? [el('span', p[5])] : [])); b.append(i, w); return b; }));
    st.textContent = !R.length ? 'Aucun produit trouvé. Essaie la série, ou ajoute-le à la main.' : R.length > 40 ? `${R.length} produits. Précise le type ou la série.` : ''; } catch { if (me === n) st.textContent = 'La liste des produits ne répond pas. Réessaie, ou ajoute-le à la main.'; } };
  q.oninput = () => { clearTimeout(t); t = setTimeout(chercher, 250); };
  const [i, b] = prendre('Prendre une photo', async f => { b.disabled = true; st.textContent = 'Lecture de la photo…'; try { im = await photo(f); const [L, T] = await Promise.all([lireCat().catch(() => []), createImageBitmap(f).then(b => U.ocr(b, 'tout')).catch(() => [])]), dit = K.net(T.map(l => l.texte).join(' ')), S = [...new Set(L.map(z => z.x[2]))].filter(s => K.net(s).length > 3 && dit.includes(K.net(s))).sort((a, b) => b.length - a.length)[0]; if (!d.isConnected) return;
      if (S) { q.value = S; await chercher(); st.textContent = `Photo gardée. Série lue : ${S}. Lequel est le tien ?`; } else { st.textContent = 'Photo gardée. Tape maintenant le nom du produit.'; q.focus(); } b.textContent = 'Reprendre la photo'; } catch { st.textContent = 'Cette photo est illisible. Essaie avec une autre.'; } b.disabled = false; }), s = el('div', null, { className: 'clscan' }); s.append(b);
  d = K.fenetre('Ajouter un produit scellé', q, s, i, st, l, K.bt('Il n\'est pas dans la liste', 'clbas', () => aller({ n: q.value.trim(), libre: 1 }))); d.classList.add('haut'); q.focus(); lireCat().catch(() => {});
}
function formS(x, neuf) {
  const f = el('form', null, { className: 'clform' }), v = el('span', null, { className: 'gsi grand o' }), libre = x.libre || !x.i; delete x.libre; let d; f.append(v); const voir = () => v.replaceChildren(dessin(x, true));
  if (libre) { const n = bloc(f, 'Nom', saisie(x.n, 'Coffret Pikachu ex…')), s = bloc(f, 'Série', saisie(x.s, 'Facultatif')), t = bloc(f, 'Type', liste(Object.entries(GENRES).map(([k, g]) => [k, g[0]]), x.t)); n.required = true; n.oninput = () => { x.n = n.value.trim(); voir(); }; s.oninput = () => { x.s = s.value.trim(); voir(); }; t.onchange = () => { x.t = t.value; voir(); }; }
  const duo = el('div', null, { className: 'gsduo' }); f.append(duo); const q = bloc(duo, 'Quantité', el('input', null, { type: 'number', min: 1, max: 999, step: 1, value: x.q || 1, inputMode: 'numeric' })), e = bloc(duo, 'État', liste(Object.entries(ETATS), x.e || 'neuf')), a = bloc(f, 'Prix d\'achat à l\'unité, en euros', euros(x.a)), m = bloc(f, 'Ma valeur actuelle à l\'unité, en euros', euros(K.col().m[x.k])); blocPhoto(f, x, voir);
  f.append(el('button', neuf ? 'Ajouter à ma collection' : 'Enregistrer', { type: 'submit', className: 'main' }));
  f.onsubmit = ev => { ev.preventDefault(); x.q = Math.max(1, Math.min(999, Math.round(+q.value) || 1)); x.e = e.value; x.a = nombre(a.value) > 0 ? U.cents(nombre(a.value)) : ''; if (!x.n) x.n = 'Produit scellé'; const mv = nombre(m.value), av = K.col().m[x.k]; if (x.i && P.p[x.i]) garderJ('pk-scel', P); enregistrer(x, (mv > 0 ? U.cents(mv) : 0) === (av || 0) ? undefined : mv); d.close(); K.dessiner(); K.pomper(); };
  d = K.fenetre(x.n || 'Produit scellé', f);
}

// --- Vue 3D ---
async function vitrine(q) {
  let m; try { m = await import('./vitrine.mjs'); } catch { K.dire('La vue 3D n\'a pas pu se charger. Vérifie ta connexion.'); return; }
  const g = q === 'g'; vit = m.ouvrir({ el, titre: g ? 'Cartes gradées' : 'Produits scellés', genre: q, apres: () => { vit = null; }, ouvrir: fiche, objets: () => rangs(q).map(x => { const p = prix(x), t = GENRES[x.t] || GENRES.autre;
    return { x, k: x.k + '|' + JSON.stringify([x.no, x.so, x.ver, x.q, x.e, x.img?.length, p?.p]), r: g ? .6 : x.img ? x.r || 1 : t[1], ep: g ? .075 : t[2], t: teinte(x.s || x.n), nom: x.n, dit: `${sous(x)}${p ? ` · ${p.rep ? 'repère ' : ''}${U.eur(p.p)}` : ''}`, face: () => dessin(x, true), dos: () => dos(x, p) }; }) });
}
function dos(x, p) { const d = el('span', null, { className: 'gsdos' }), l = (a, b) => { if (b) { const w = el('span'); w.append(el('small', a), el('b', b)); d.append(w); } }; d.append(el('strong', x.n)); if (x.k[0] === 'g') { l('Note', ditNote(x)); l('Certificat', x.ce); } else { l('Quantité', String(x.q || 1)); l('État', ETATS[x.e]); } l('Valeur', p ? U.eur(p.p) : ''); l('Payé', x.a > 0 ? U.eur(x.a) : ''); return d; }

function style() {
  if (document.getElementById('gscss')) return; const s = el('style', `.gsi{display:grid;place-items:center;position:relative;aspect-ratio:.6}.gsi.o{aspect-ratio:1}.gsi.grand{width:min(62%,230px);margin:0 auto 12px}.gsi.grand.o{width:min(72%,260px)}.gsi>em{position:absolute;right:2px;bottom:2px;font-style:normal;font-weight:700;font-size:.78rem;padding:5px 8px;border-radius:9px;background:#17171c;color:#fff}
.gsl{container-type:inline-size;display:block;position:relative;width:100%;aspect-ratio:.6;border-radius:8px;background:linear-gradient(125deg,#f7f9fb,#dfe5ea 55%,#eef2f5);box-shadow:inset 0 0 0 1px #b9c3cc,inset 0 0 0 3px #ffffffb0,0 3px 9px #17171c2b;overflow:hidden}.gsl.ph,.gob.ph{background:#e6e6ea}.gsg .clpoche{content-visibility:visible}.gsl.ph>img,.gob.ph>img{margin:0;padding:0;image-rendering:auto;border-radius:0;position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.gse{position:absolute;left:6%;right:6%;top:3.5%;height:16.5%;display:flex;align-items:center;gap:3cqw;padding:0 3.5cqw;border-radius:1.8cqw;background:#fff;color:#17171c;box-shadow:0 0 0 1px #17171c33;overflow:hidden}.gse:before{content:"";position:absolute;left:0;right:0;top:0;height:1.6cqw;background:#e2b13c}.gse i,.gse strong{flex:none}.gse i{font-style:normal;font-weight:800;font-size:7cqw}.gse i.long{font-size:4.6cqw;line-height:1.05;max-width:17cqw}.gse span{flex:1;min-width:0;line-height:1.15}.gse b,.gse small{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.gse b{font-size:6.6cqw}.gse small{font-size:5cqw;color:#5b5b65}.gse strong{font-size:13cqw;line-height:1}
.gsl>.climg{position:absolute;left:11%;right:11%;bottom:4%;aspect-ratio:63/88;width:auto;box-shadow:0 0 0 1px #17171c22!important;border-radius:3cqw}.gsl>.climg img{border-radius:3cqw;filter:none!important;opacity:1!important}.gsl:after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(118deg,#ffffff70,#ffffff10 24%,#0000 42%,#0000 78%,#ffffff38)}
.gob{container-type:inline-size;position:relative;display:flex;flex-direction:column;justify-content:center;gap:3cqw;width:min(100%,calc(100% * var(--r)));aspect-ratio:var(--r);padding:7%;border-radius:6px;overflow:hidden;text-align:center;color:#fff;background:radial-gradient(120% 80% at 50% 0,#ffffff52,#0000 60%),linear-gradient(160deg,hsl(var(--t) 58% 44%),hsl(calc(var(--t) + 34) 62% 24%));box-shadow:0 3px 9px #17171c33}.gob b{font-size:min(15cqw,132cqw/var(--l,8));line-height:1.1;overflow-wrap:anywhere;text-shadow:0 1px 3px #0007}.gob small{font-size:10.5cqw;line-height:1.2;opacity:.95}
.gob.t-booster{border-radius:2px;clip-path:polygon(0 1.5%,5% 0,10% 1.5%,15% 0,20% 1.5%,25% 0,30% 1.5%,35% 0,40% 1.5%,45% 0,50% 1.5%,55% 0,60% 1.5%,65% 0,70% 1.5%,75% 0,80% 1.5%,85% 0,90% 1.5%,95% 0,100% 1.5%,100% 98.5%,95% 100%,90% 98.5%,85% 100%,80% 98.5%,75% 100%,70% 98.5%,65% 100%,60% 98.5%,55% 100%,50% 98.5%,45% 100%,40% 98.5%,35% 100%,30% 98.5%,25% 100%,20% 98.5%,15% 100%,10% 98.5%,5% 100%,0 98.5%)}.gob.t-booster small,.gob.t-blister small{font-size:11cqw}.gob.t-pokebox{border-radius:14px;box-shadow:inset 0 0 0 3px #ffffff40,0 3px 9px #17171c33}.gob.ph{clip-path:none}
.gsmini{flex:none;width:52px;height:56px;display:grid;place-items:center}.gsmini .gob{width:calc(52px * min(1,var(--r)));border-radius:4px}.gsmini .gob b,.gsmini .gob small{display:none}.gsl2 .clligne>span:nth-child(2) span{display:block}.gsduo{display:grid;grid-template-columns:1fr 1fr;gap:10px}.gscert{display:flex;align-items:center;min-height:44px;color:var(--ink)}
.gstot{display:block;width:100%;margin:0 0 14px;border:0;background:none;color:var(--ink);font-weight:500;min-height:44px;text-align:left;padding:0 4px}.gstot b{font-variant-numeric:tabular-nums}.gsnav{margin:0 0 6px!important}.gsnav button{font-size:.92rem;justify-content:center}@media(min-width:760px){.clgrille.gsg{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}}
.gsdos{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;gap:10px;padding:10%;text-align:center;color:#17171c;background:linear-gradient(140deg,#f4f6f8,#d9dfe5);border-radius:8px;font-size:.95rem}.gsdos strong{font-size:1.1rem}.gsdos small,.gsdos b{display:block}.gsdos small{color:#5b5b65}`, { id: 'gscss' }); document.head.append(s);
}
