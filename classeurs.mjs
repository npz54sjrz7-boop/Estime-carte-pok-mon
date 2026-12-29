// Classeurs préfaits : toutes les cartes françaises d'un ou plusieurs Pokémon, tirées du catalogue TCGdex.
const net = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), JOUR = 86400000;
export const IDEES = [['Lugia', 'Lugia'], ['Rayquaza', 'Rayquaza'], ['Kyogre', 'Kyogre'], ['Groudon', 'Groudon'], ['Mewtwo et Mew', 'Mewtwo, Mew'], ['Ho-Oh', 'Ho-Oh'], ['Lignée Dracaufeu', 'Salamèche, Reptincel, Dracaufeu'], ['Lignée Florizarre', 'Bulbizarre, Herbizarre, Florizarre'], ['Lignée Tortank', 'Carapuce, Carabaffe, Tortank'], ['Évoli et ses évolutions', 'Évoli, Aquali, Voltali, Pyroli, Mentali, Noctali, Phyllali, Givrali, Nymphali'], ['Oiseaux légendaires', 'Artikodin, Électhor, Sulfura'], ['Lignée Ectoplasma', 'Fantominus, Spectrum, Ectoplasma']];
// Couleurs de couverture : fond, reflet
const TEINTES = [[/pikachu|electhor|voltali/, '#1b1b20', '#3a3620'], [/dracaufeu|salameche|reptincel|sulfura|pyroli|ho oh/, '#5a1512', '#8f2b1c'], [/kyogre|tortank|carapuce|artikodin|aquali|givrali/, '#0f2f5e', '#1f5a9c'], [/rayquaza|florizarre|bulbizarre|phyllali/, '#0e3d2b', '#1f6b4a'], [/groudon/, '#5b2410', '#94431d'], [/lugia/, '#2a3a5c', '#5d759f'], [/mew|mentali|nymphali/, '#472a5e', '#7a4d99'], [/ectoplasma|fantominus|noctali/, '#251a3d', '#4b3678'], [/evoli/, '#4a3018', '#80572e']];
export const teinte = n => TEINTES.find(([r]) => r.test(net(n)))?.slice(1) || ['#1b1b20', '#3b3b46'];
const cleId = id => id.replace(/[^\w.-]/g, c => '_' + c.charCodeAt(0).toString(36));
export const cleDe = (cl, id) => cl + '-' + cleId(id);

let blocs; const memo = new Map();
async function lireBlocs() { return blocs ??= await fetch('/series.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(() => { blocs = null; throw Error('series'); }); }
const api = u => fetch('https://api.tcgdex.net/v2/fr/' + u, { referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20000) }).then(r => { if (!r.ok) throw Error('tcgdex'); return r.json(); });

// Le nom tapé, corrigé si besoin : « dracofeu » donne Dracaufeu. null si aucun Pokémon ne correspond.
async function nommer(U, ix, t) {
  const m = net(t).split(' ').filter(Boolean); if (!m.length) return null;
  const avec = m => ix.cards.filter(x => m.every(w => x.name.includes(w)));
  let L = avec(m); if (!L.length) { const h = U.trouver(ix, t, '').list.filter(h => h.cost < 4)[0]; if (!h) return null; const q = m.map(w => h.name.includes(w) ? w : h.name.reduce((a, b) => U.dist(w, b, 9) < U.dist(w, a, 9) ? b : a)); L = avec(q); if (!L.length) return null; m.splice(0, 9, ...q); }
  // Orthographe officielle, avec ses accents, reprise du nom le plus court
  const c = L.reduce((a, b) => b.c.name.length < a.c.name.length ? b : a).c.name, off = c.split(/\s+/).filter(w => net(w).split(' ').some(x => m.includes(x))).join(' ');
  const dres = new Set((await api('cards?category=Dresseur&name=' + encodeURIComponent(off))).map(c => c.id));
  return { nom: off, L: L.filter(x => !dres.has(x.c.id)) };
}
export async function chercherNoms(U, texte) {
  const ix = await U.catalogue(), R = await Promise.all(texte.split(/[,;]| et /).map(t => t.trim()).filter(Boolean).slice(0, 12).map(async t => ({ t, r: await nommer(U, ix, t) })));
  return { noms: [...new Set(R.filter(x => x.r?.L.length).map(x => x.r.nom))], inconnus: R.filter(x => !x.r?.L.length).map(x => x.t), nb: new Set(R.flatMap(x => x.r?.L.map(y => y.c.id) || [])).size };
}
async function fabriquer(U, noms) {
  const [ix, B] = await Promise.all([U.catalogue(), lireBlocs()]), vus = new Map();
  for (const r of await Promise.all(noms.split(', ').map(n => nommer(U, ix, n)))) for (const x of r?.L || []) vus.set(x.c.id, x);
  const neufs = [...new Set([...vus.values()].map(x => x.sid).filter(s => !B.series[s] && s !== 'np'))];
  await Promise.all(neufs.map(async s => { const d = await api('sets/' + s); B.series[s] = [d.serie.id, d.releaseDate || '9999']; B.blocs[d.serie.id] ??= [d.serie.name, d.releaseDate || '9999']; }));
  // Une ligne par carte : identifiant, numéro, nom, image, série, nom de série, nombre officiel
  return [...vus.values()].filter(x => B.series[x.sid] && B.series[x.sid][0] !== 'tcgp').map(x => { const [bloc, date] = B.series[x.sid]; return { x, bloc, date }; })
    .sort((a, b) => (B.blocs[b.bloc][1] || '').localeCompare(B.blocs[a.bloc][1] || '') || b.date.localeCompare(a.date) || a.x.sid.localeCompare(b.x.sid) || a.x.c.localId.localeCompare(b.x.c.localId, 'fr', { numeric: true }))
    .map(({ x, bloc }) => [x.c.id, x.c.localId, x.c.name, x.c.image || '', x.sid, x.setName, x.off || 0, B.blocs[bloc][0]]);
}
const FIN = /^(Collection McDonald|POP|Kits du dresseur|Autre)/;
const PROMO = { svp: 'Promo SV', mep: 'Promo ME', basep: 'Promo Wizards' };
export async function prefait(U, cl, noms) {
  if (!memo.has(noms)) memo.set(noms, (async () => {
    let g; try { g = JSON.parse(localStorage.getItem('pk-pre:' + noms)); } catch {}
    if (g?.l?.length && Date.now() - g.d < 7 * JOUR) return g.l;
    try { const l = await fabriquer(U, noms); if (l.length) { try { localStorage.setItem('pk-pre:' + noms, JSON.stringify({ d: Date.now(), l })); } catch {} return l; } throw Error('vide'); } catch (e) { if (g?.l?.length) return g.l; memo.delete(noms); throw e; }
  })());
  const S = new Map(); for (const [id, num, n, im, sid, s, off, bloc] of await memo.get(noms)) {
    const pro = /p$/.test(sid) && !/^pop/.test(sid), t = pro && !FIN.test(bloc) ? bloc + ' : promos' : bloc; if (!S.has(t)) S.set(t, []);
    S.get(t).push({ k: cleDe(cl, id), n, s: PROMO[sid] || s, num, id, q: U.etiquette(num, sid, off), pv: 1, pre: 1, ref: { id, localId: num, ...(im ? { image: im } : {}) }, ...(!im && pro ? { o: 'Promo sans image française dans le catalogue : elle n\'a peut-être pas été imprimée en français. Tu peux la retirer du classeur.' } : {}) });
  }
  const L = [...S]; return [...L.filter(([t]) => !FIN.test(t)), ...L.filter(([t]) => FIN.test(t))].map(([t, c], i) => ({ id: 'b' + i, t, c }));
}
export const oublier = noms => { memo.delete(noms); try { localStorage.removeItem('pk-pre:' + noms); } catch {} };
