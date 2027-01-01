// Ce que contient chaque produit scellé français : les boosters de chaque série et la carte promo.
// contenus.json : p = [nom, type, [[série, nombre]], total, promos, nombre de boutiques (0 : Poképédia), illustration, vrai visuel], v = visuels des boosters, ETB et lots de chaque série, i = numéro Cardmarket → p, r = boosters par type et par série, a = illustration de chaque série
let D = null, attente = null, parMots = null;
const net = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9+]+/g, ' ').trim();
const VIDES = new Set('coffret boite pokebox tin tins box collection pokemon de du des la le les l d avec et en au aux a un une fr francais scelle neuf jcc tripack blister pin pins s dresseur elite etb'.split(' ')), mots = t => [...new Set(net(t).split(' ').filter(m => m && !VIDES.has(m)))].sort();
export const pret = () => !!D;
export function charger() { return attente ??= fetch('/contenus.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(d => { parMots = new Map(); d.p.forEach((p, i) => { const k = mots(p[0]).join(' '); parMots.set(k, [...(parMots.get(k) || []), i]); }); D = d; }).catch(e => { attente = null; throw e; }); }
const carte = a => a && { id: a[0], localId: a[1], image: 'https://assets.tcgdex.net/fr/' + a[3], nom: a[2] };
function fiche(x) {
  if (!D) return null; if (x.vp) { const p = D.p.find(p => p[7]?.[0] === x.vp && p[1] === x.t); if (p) return p; } if (x.i > 0 && D.i[x.i] !== undefined) return D.p[D.i[x.i]];
  const k = mots(x.n).join(' '), L = k ? (parMots.get(k) || []).filter(i => D.p[i][1] === x.t) : []; return L.length === 1 ? D.p[L[0]] : null;
}
// Le vrai nom français du produit, quand son numéro Cardmarket est relié à sa fiche
let seuls = null;
export const nomExact = i => { const n = D && i > 0 ? D.i[i] : undefined; if (n === undefined) return ''; if (!seuls) { seuls = {}; for (const k in D.i) seuls[D.i[k]] = (seuls[D.i[k]] || 0) + 1; } return seuls[n] === 1 ? D.p[n][0] : ''; };
const SOMME = L => L.reduce((a, b) => a + b[1], 0), type = { etb: 'un Coffret Dresseur d\'Élite', bundle: 'un bundle', display: 'une display', blister: 'un tripack' };
// { l : [[série, nombre]], n : total, dit : d'où vient l'information, promo, exact }. Une série vide veut dire « série non précisée »
export function contenu(x) {
  if (x.t === 'booster' || x.k?.[0] === 'g') return null; const p = fiche(x), promo = p?.[4]?.length ? p[4] : [];
  if (x.b?.length) return { l: x.b, n: SOMME(x.b), promo, dit: 'Contenu noté par toi.', moi: 1 };
  if (p) return { l: p[2], n: p[3], promo, dit: !p[2].length ? 'Le nombre est connu, pas le détail : les séries ont changé d\'un tirage à l\'autre.' : p[5] ? `Version française, d'après ${p[5]} sites français.` : 'Version française, d\'après Poképédia.' };
  const n = net(x.n), un = +(n.match(/\b(\d{1,2}) boosters?\b/) || [])[1] || 0, s = x.s && D?.r[x.t]?.[x.s];
  if (s && !(x.t === 'blister' && !/tripack|3 pack|3 boosters/.test(n)) && !(x.t === 'display' && /mini ?tin|blister|pokebox|tin\b|case/.test(n))) { const q = x.t === 'display' && un ? un : s; return { l: [[x.s, q]], n: q, promo, dit: `C'est le contenu habituel d'${type[x.t]} de cette série.` }; }
  return un ? { l: [], n: un, promo, dit: 'Le nombre vient du nom du produit. Les séries ne sont pas connues.' } : null;
}
// L'illustration : celle que tu as choisie, sinon la carte promo du produit, sinon une carte de la série
export function illustration(x) { if (x.ref?.id) return x.ref; const p = fiche(x); return carte(p?.[6]) || carte(D?.a[x.s]) || carte(D?.a[(p?.[2] || []).find(a => a[0])?.[0]]) || null; }
// Le vrai emballage : { av, ar } décrits dans emballages.mjs. Pour un booster, celui du Pokémon choisi ; sinon le premier de la série
export function emballage(x) {
  if (!D?.v || x.k?.[0] === 'g') return null; const p = x.t === 'booster' ? null : fiche(x); if (p?.[7] && !(x.t === 'etb' && D.v.e[x.s])) return { av: p[7], ar: p[8] || null };
  const L = D.v[{ booster: 'b', etb: 'e', bundle: 'l' }[x.t]]?.[x.s]; if (!L) return p?.[7] ? { av: p[7], ar: p[8] || null } : null;
  const dit = ' ' + net([x.v, x.n, p?.[0]].filter(Boolean).join(' ')) + ' ', score = a => net(a[0]).split(' ').filter(m => m.length > 3 && !['forme', 'gigamax', 'mega'].includes(m) && dit.includes(' ' + m + ' ')).length, b = L.reduce((m, a) => score(a) > score(m) ? a : m); return { av: b[1], ar: b[2], choix: score(b) > 0 };
}
// Les illustrations d'un booster, pour choisir la sienne
export const pochettes = s => (D?.v?.b[s] || []).map(a => ({ n: a[0], v: a[1] }));
export const serie = s => carte(D?.a[s]) || null, series = () => D ? Object.keys(D.a).sort((a, b) => a.localeCompare(b, 'fr')) : [];
export function chercher(q) { const M = mots(q); if (!D || !M.length) return []; return D.p.filter(p => p[2].length).map(p => { const n = ' ' + net(p[0]) + ' '; return [p, M.every(m => n.includes(' ' + m)), n.length]; }).filter(a => a[1]).sort((a, b) => a[2] - b[2]).slice(0, 12).map(a => ({ n: a[0][0], l: a[0][2] })); }
// Un emballage reconnu par l'image (['p', rang] ou [b, e ou l, série, nom]) devient un produit à ajouter. L : catalogue Cardmarket
export function produit(q, L = []) {
  const type = { b: 'booster', e: 'etb', l: 'bundle' }[q[0]]; if (type) { const [, s, v] = q, M = mots(v || ''), C = L.filter(z => z.x[3] === type && net(z.x[2]) === net(s)).map(z => [z.x, M.filter(m => net(z.x[1]).includes(m)).length]).sort((a, b) => b[1] - a[1] || (b[0][7] || 0) - (a[0][7] || 0) || a[0][1].length - b[0][1].length)[0]?.[0]; return { t: type, s, n: type === 'booster' ? 'Booster ' + s : `${type === 'etb' ? "Coffret Dresseur d'élite" : 'Bundle'} ${s}${v && type !== 'booster' ? ' ' + v : ''}`, ...(v ? { v } : {}), ...(C ? { i: C[0] } : {}) }; }
  const p = D.p[q[1]]; numeros ??= Object.entries(D.i).reduce((m, [i, r]) => m.set(r, [...(m.get(r) || []), +i]), new Map()); const N = numeros.get(q[1]) || [], C = N.map(i => L.find(z => z.x[0] === i)).filter(Boolean).sort((a, b) => (b.x[7] || 0) - (a.x[7] || 0))[0]; return { t: p[1], s: C?.x[2] || (p[2].length === 1 ? p[2][0][0] : ''), n: p[0], ...(p[7] ? { vp: p[7][0] } : {}), ...(C || N.length ? { i: C?.x[0] || N[0] } : {}) };
}
let numeros;
