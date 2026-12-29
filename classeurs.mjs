// Classeurs préfaits : toutes les cartes françaises d'un ou plusieurs Pokémon, ou d'une série entière, tirées du catalogue TCGdex.
const net = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), JOUR = 86400000;
// Tissu de la couverture : motif brodé, couleur, reflet, fil, fond de l'écusson
const TISSUS = { eclair: ['#f0b913', '#ffd84d', '#1c1a17', '#1c1a17'], flamme: ['#a3231a', '#cf4028', '#ffe9c9', '#5c0f0b'], vague: ['#12509e', '#2b78cf', '#eaf4ff', '#0a2c5c'], givre: ['#3d8fb8', '#69b7d9', '#f2fbff', '#1c5876'], feuille: ['#1f6b3f', '#36925a', '#f1f7dc', '#0f3c22'], spirale: ['#0f6a5c', '#1f9581', '#ffe08a', '#07392f'], mont: ['#8a4a20', '#b56a35', '#ffe9cf', '#4c260d'], plume: ['#7f92ad', '#a9b9d0', '#ffffff', '#3f5069'], oeil: ['#6b3a94', '#9159bd', '#f7e9ff', '#3a1a56'], lune: ['#2f2352', '#4d3b80', '#e6dcff', '#170f2e'], fleur: ['#c4557f', '#e07fa3', '#fff0f5', '#7a2747'], acier: ['#5d666e', '#87929b', '#f4f7f9', '#2e353b'], etoile: ['#1c1c21', '#34343d', '#e8c878', '#0d0d10'] };
const NOMS = [[/pikachu|electhor|voltali|raichu|pichu/, 'eclair'], [/dracaufeu|salameche|reptincel|sulfura|pyroli|ho oh/, 'flamme'], [/kyogre|tortank|carapuce|carabaffe|aquali/, 'vague'], [/artikodin|givrali/, 'givre'], [/rayquaza/, 'spirale'], [/florizarre|bulbizarre|herbizarre|phyllali/, 'feuille'], [/groudon|evoli/, 'mont'], [/lugia/, 'plume'], [/mew|mentali/, 'oeil'], [/ectoplasma|fantominus|spectrum|noctali/, 'lune'], [/nymphali/, 'fleur']];
const TYPES = { Feu: 'flamme', Eau: 'vague', Plante: 'feuille', 'Électrique': 'eclair', Combat: 'mont', Psy: 'oeil', 'Obscurité': 'lune', 'Métal': 'acier', Dragon: 'spirale', 'Fée': 'fleur', Incolore: 'plume' };
const garde = pk => { try { return JSON.parse(localStorage.getItem('pk-pre:' + pk)); } catch { return null; } };
// Noir pour les classeurs vides et les séries, couleur du Pokémon sinon
export const tissu = pk => { const m = !pk || /^set:/.test(pk) ? 'etoile' : NOMS.find(([r]) => r.test(net(pk)))?.[1] || TYPES[garde(pk)?.ty] || 'plume', [fond, reflet, fil, ecu] = TISSUS[m]; return { motif: m, fond, reflet, fil, ecu }; };
const cleId = id => id.replace(/[^\w.-]/g, c => '_' + c.charCodeAt(0).toString(36));
export const cleDe = (cl, id) => cl + '-' + cleId(id);

let blocs; const memo = new Map();
async function lireBlocs() { return blocs ??= await fetch('/series.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(() => { blocs = null; throw Error('series'); }); }
const api = u => fetch('https://api.tcgdex.net/v2/fr/' + u, { referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20000) }).then(r => { if (!r.ok) throw Error('tcgdex'); return r.json(); });

const unefois = new Map(), dresseurs = n => { if (!unefois.has(n)) unefois.set(n, api('cards?category=Dresseur&name=' + encodeURIComponent(n)).then(l => new Set(l.map(c => c.id))).catch(e => { unefois.delete(n); throw e; })); return unefois.get(n); };
// « Kyogre » prend aussi Kyogre-EX, Méga-Kyogre et PrimoKyogre, écrit en un seul mot dans le catalogue
const dans = (w, x) => x === w || x.length > w.length && x.endsWith(w) && /^(primo|mega|m)$/.test(x.slice(0, -w.length));
// Le nom tapé, corrigé si besoin : « dracofeu » donne Dracaufeu. null si aucun Pokémon ne correspond.
async function nommer(U, ix, t) {
  const m = net(t).split(' ').filter(w => w && !/^(mega|primo)$/.test(w) || /^(mega|primo)$/.test(net(t))); if (!m.length) return null;
  const avec = m => ix.cards.filter(x => m.every(w => x.name.some(y => dans(w, y)))); let fautes = 0;
  let L = avec(m); if (!L.length) {
    const h = U.trouver(ix, m.join(' '), '').list.filter(h => h.cost < 4)[0]; if (!h) return null;
    const q = m.map(w => { if (h.name.includes(w)) return w; const z = h.name.reduce((a, b) => U.dist(w, b, 9) < U.dist(w, a, 9) ? b : a), e = U.dist(w, z, 9); fautes += e; return /\d/.test(w) || w.length < 4 || e > Math.max(1, w.length / 3) ? null : z; });
    if (q.includes(null)) return null; L = avec(q); if (!L.length) return null; m.splice(0, 9, ...q);
  }
  // Orthographe officielle, avec ses accents, reprise du nom le plus court
  const c = L.filter(x => m.every(w => x.name.includes(w))).reduce((a, b) => !a || b.c.name.length < a.c.name.length || b.c.name.length === a.c.name.length && /[À-ÿ]/.test(b.c.name) && !/[À-ÿ]/.test(a.c.name) ? b : a, null).c.name, off = c.split(/\s+/).map(w => w.split(/[-‑](?=ex$|gx$)/i)[0]).filter(w => net(w).split(' ').some(x => m.includes(x))).join(' ');
  const dres = await dresseurs(off); return { nom: off, L: L.filter(x => !dres.has(x.c.id)), fautes };
}
// --- Séries ---
const mere = s => s === 'sma' ? 'sm115' : s === '30th-c' ? '30th' : s.replace(/^(swsh[\d.]+|cel25)(tg|gg|sv|cc)$/, '$1');
const ALIAS = { cel25: '25 ans|25 anniversaire|celebration', '30th': '30 ans|30 anniversaire', g1: '20 ans|20 anniversaire|generation', xy12: '20 ans|evolution xy', 'sv03.5': 'cent cinquante et un|pokemon 151', base1: 'premiere serie|base set', 'swsh10.5': 'go', 'swsh12.5': 'zenith', sm9: 'duo choc' };
const VIDES = /^(de|du|des|et|la|le|les|l|d|a|e|eme|ieme|un|une)$/, mots = t => net(t).replace(/master ?sets?|\b(series?|extension|bloc|classeur|collection)\b/g, ' ').replace(/(\d)(e|eme|ieme|ème|th)\b/g, '$1').split(' ').filter(w => w && !VIDES.test(w));
function series(U, ix, t) {
  const S = ix.series ??= (() => { const S = new Map(); for (const x of ix.cards) { if (x.sid === 'np') continue; const m = mere(x.sid); if (!S.has(m)) S.set(m, { id: m, nom: '', nb: 0 }); const s = S.get(m); s.nb++; if (x.sid === m) s.nom = x.setName; } return [...S.values()].filter(s => s.nom); })();
  const q = mots(t); if (!q.length) return []; const code = /^(eb|ev|sl|me|xy|nb)0*([\d.]+)$/.exec(net(t).replace(/ /g, '')), pre = code && { eb: 'swsh', ev: 'sv', sl: 'sm', me: 'me', xy: 'xy', nb: 'bw' }[code[1]] + code[2];
  const ecart = (a, b) => a === b ? 0 : /\d/.test(a + b) ? 99 : a.length > 2 && b.startsWith(a) ? .2 : a.length > 3 && (a.replace(/(es|s|e)$/, '') === b.replace(/(es|s|e)$/, '')) ? .1 : a.length > 3 ? (d => d <= Math.max(1, a.length / 3.2) ? d * .7 : 99)(U.dist(a, b, 4)) : 99;
  const note = W => { if (!W.length) return 99; let c = 0; for (const w of q) c += Math.min(...W.map(x => ecart(w, x))); const a = q.join(''), b = W.join(''); return Math.min(c + .15 * Math.max(0, W.length - q.length), a.length > 4 && !/\d/.test(a) ? ecart(a, b) + .1 : 99); };
  return S.map(s => ({ ...s, cout: pre && s.id.replace(/^([a-z]+)0+/, '$1') === pre ? 0 : Math.min(note(mots(s.nom)), ...(ALIAS[s.id] || '').split('|').filter(Boolean).map(a => note(mots(a)) + .05)) })).filter(s => s.cout < 3).sort((a, b) => a.cout - b.cout);
}
// Ce que tu tapes devient une courte liste de classeurs possibles, le plus probable d'abord
async function lire1(U, ix, t) {
  const R = series(U, ix, t).slice(0, 4).map(s => ({ nom: s.nom, pk: 'set:' + s.id, nb: s.nb, serie: 1, cout: s.cout })), q = net(t), noms = new Set([t]);
  // Début de nom : « drac » propose Dracaufeu, Dracolosse…
  if (/^[a-z]{3,}$/.test(q)) { const N = new Map(); for (const x of ix.cards) if (x.name.length === 1 && x.name[0].startsWith(q) && x.name[0] !== q) N.set(x.name[0], (N.get(x.name[0]) || 0) + 1); [...N].sort((a, b) => b[1] - a[1]).slice(0, 3).forEach(([n]) => noms.add(n)); }
  for (const [i, r] of (await Promise.all([...noms].map(n => nommer(U, ix, n)))).entries()) if (r?.L.length && !R.some(x => x.pk === r.nom)) R.push({ nom: r.nom, pk: r.nom, nb: new Set(r.L.map(x => x.c.id)).size, cout: i ? .5 + i / 10 : r.fautes ? .4 + r.fautes * .7 : -.01 });
  R.sort((a, b) => a.cout - b.cout); return R.filter(x => x.cout <= R[0].cout + 1.2).slice(0, 5);
}
export async function chercher(U, texte) {
  const ix = await U.catalogue(); let P = texte.split(/[,;]/).map(t => t.trim()).filter(Boolean).slice(0, 12);
  // « Mewtwo et Mew » : deux Pokémon, sauf si c'est le nom d'une série (« Soleil et Lune »)
  P = P.flatMap(t => / et /i.test(t) && !(series(U, ix, t)[0]?.cout < 1) ? t.split(/ et /i) : [t]);
  const R = await Promise.all(P.map(t => lire1(U, ix, t))); if (P.length < 2) return { choix: R[0] || [], inconnus: [] };
  const B = [...new Map(R.filter(r => r.length).map(r => [r[0].pk, r[0]])).values()], inconnus = P.filter((t, i) => !R[i].length);
  return { choix: B.length ? [{ nom: B.map(b => b.nom).join(', '), pk: B.map(b => b.pk).join(', '), nb: B.reduce((n, b) => n + b.nb, 0), serie: B.every(b => b.serie), plus: 1 }] : [], inconnus };
}
async function fabriquer(U, noms) {
  const [ix, B] = await Promise.all([U.catalogue(), lireBlocs()]), vus = new Map(), rev = new Set();
  await Promise.all(noms.split(', ').map(async n => {
    if (!n.startsWith('set:')) { for (const x of (await nommer(U, ix, n))?.L || []) if (!vus.has(x.c.id)) vus.set(x.c.id, { x }); return; }
    const s = n.slice(4), L = ix.cards.filter(x => mere(x.sid) === s); for (const x of L) vus.set(x.c.id, { x, serie: 1 });
    for (const r of await Promise.all([...new Set(L.map(x => x.sid))].map(i => api('cards?variants.reverse=true&set.id=' + encodeURIComponent(i))))) for (const c of r) rev.add(c.id);
  }));
  const V = [...vus.values()], neufs = [...new Set(V.map(({ x }) => x.sid).filter(s => !B.series[s] && s !== 'np'))];
  await Promise.all(neufs.map(async s => { const d = await api('sets/' + s); B.series[s] = [d.serie.id, d.releaseDate || '9999']; B.blocs[d.serie.id] ??= [d.serie.name, d.releaseDate || '9999']; }));
  // Une ligne par carte : identifiant, numéro, nom, image, série, nom de série, nombre officiel, bloc, existe en reverse, classeur de série
  const l = V.filter(({ x }) => B.series[x.sid] && B.series[x.sid][0] !== 'tcgp').map(o => { const [bloc, date] = B.series[o.x.sid]; return { ...o, bloc, date }; })
    .sort((a, b) => (B.blocs[b.bloc][1] || '').localeCompare(B.blocs[a.bloc][1] || '') || b.date.localeCompare(a.date) || a.x.sid.localeCompare(b.x.sid) || a.x.c.localId.localeCompare(b.x.c.localId, 'fr', { numeric: true }))
    .map(({ x, bloc, serie }) => [x.c.id, x.c.localId, x.c.name, x.c.image || '', x.sid, x.setName, x.off || 0, B.blocs[bloc][0], serie && rev.has(x.c.id) ? 1 : 0, serie ? 1 : 0]);
  let ty = ''; const p = l.find(r => !r[9]); if (p) try { ty = (await api('cards/' + encodeURIComponent(p[0]))).types?.[0] || ''; } catch {}
  return { l, ty };
}
const FIN = /^(Collection McDonald|POP|Kits du dresseur|Autre)/;
const PROMO = { svp: 'Promo SV', mep: 'Promo ME', basep: 'Promo Wizards' };
export async function prefait(U, cl, noms) {
  if (!memo.has(noms)) memo.set(noms, (async () => {
    const g = garde(noms); if (g?.v === 2 && g.l?.length && Date.now() - g.d < 7 * JOUR) return g.l;
    try { const z = await fabriquer(U, noms); if (z.l.length) { try { localStorage.setItem('pk-pre:' + noms, JSON.stringify({ v: 2, d: Date.now(), ...z })); } catch {} return z.l; } throw Error('vide'); } catch (e) { if (g?.l?.length) return g.l; memo.delete(noms); throw e; }
  })());
  const S = new Map(); for (const [id, num, n, im, sid, s, off, bloc, rev, serie] of await memo.get(noms)) {
    const pro = /p$/.test(sid) && !/^pop/.test(sid), t = serie ? s : pro && !FIN.test(bloc) ? bloc + ' : promos' : bloc; if (!S.has(t)) S.set(t, []);
    const c = { k: cleDe(cl, id), n, s: PROMO[sid] || s, num, id, q: U.etiquette(num, sid, off), pv: 1, pre: 1, ref: { id, localId: num, ...(im ? { image: im } : {}) }, ...(!im && pro ? { o: 'Promo sans image française dans le catalogue : elle n\'a peut-être pas été imprimée en français. Tu peux la retirer du classeur.' } : {}), ...(serie ? { mst: 1 } : {}) }; S.get(t).push(c);
    if (rev) { c.v = 'Normale ou holo'; S.get(t).push({ ...c, k: c.k + '~r', v: 'Reverse', pv: 2, fx: 'rev', h: id + '!r' }); }
  }
  const L = [...S]; return [...L.filter(([t]) => !FIN.test(t)), ...L.filter(([t]) => FIN.test(t))].map(([t, c], i) => ({ id: 'b' + i, t, c }));
}
export const oublier = noms => { memo.delete(noms); try { localStorage.removeItem('pk-pre:' + noms); } catch {} };
