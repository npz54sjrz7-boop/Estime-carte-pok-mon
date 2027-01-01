import { lien, codeNet, codeVu } from './memoire.mjs';
import { prefait, chercher, cleDe } from './classeurs.mjs';
import * as SC from './scelles.mjs';
import * as SCANS from './scans.mjs';
// Classeurs numériques : les cartes à trouver en gris, celles que tu as en couleur avec leur état et leur prix.
const EN_LIGNE = 'https://estime-carte-pok-mon.vercel.app', PIKA = 'pikachu', NEUF = 'nouveau';
let U, box, cat, tri = 'tout', msg = '', cl = PIKA, mode = null, col, cotes, chiffres = new Map(), tete = null;
let rub = ''; // rubrique affichée : '' classeurs, g cartes gradées, s objets scellés
const vide = () => ({ e: {}, p: [], c: [], o: [], m: {}, d: {}, r: false });
// o : cartes gradées (k en g…) et objets scellés (k en s…), s : partage avec l'autre appareil (code, version et dernière copie commune), e : état par emplacement, p : cartes ajoutées, c : autres classeurs, m : prix saisis, d : jour où tu les as notés, r : repères Cardmarket affichés
function lire() { const c = U.lire(); if (!c || typeof c.e !== 'object' || !c.e || !Array.isArray(c.p)) return vide(); return { ...vide(), ...c, c: Array.isArray(c.c) ? c.c.map(({ h, ...x }) => x) : [], o: Array.isArray(c.o) ? c.o : [], m: c.m && typeof c.m === 'object' ? c.m : {}, d: c.d && typeof c.d === 'object' ? c.d : {} }; }
const jour = () => new Date().toLocaleDateString('sv-SE'), noter = (k, p) => { if (p > 0) { col.m[k] = U.cents(p); col.d[k] = jour(); } else { delete col.m[k]; delete col.d[k]; } };
function lireCotes() { try { return JSON.parse(localStorage.getItem('pk-cotes')) || {}; } catch { return {}; } }
const garderCotes = () => { try { localStorage.setItem('pk-cotes', JSON.stringify(cotes)); } catch {} };
function garder() { const ok = U.garder(col); if (ok) { MEM?.bientot(); navigator.storage?.persist?.().catch(() => {}); return true; } msg = 'Plus de place sur cet appareil : ce changement ne sera pas gardé. Retire une photo de carte ajoutée.'; return false; }
const el = (...a) => U.el(...a), bt = (t, c, f) => { const b = el('button', t, { type: 'button', className: c || '' }); b.onclick = f; return b; }, pl = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;
const net = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/δ/g, 'delta').replace(/☆/g, 'star').replace(/[^a-z0-9]+/g, ' ').trim();
const chez = (p, id) => (p.cl || PIKA) === id, classeurs = () => [{ id: PIKA, n: cat.nom }, ...col.c], nomDe = id => classeurs().find(c => c.id === id)?.n || cat.nom;
// Classeurs préfaits (pk : noms des Pokémon) : leurs cartes viennent du catalogue, pas de la collection
const pre = new Map(), leClasseur = () => col.c.find(c => c.id === cl);
async function chargerPre(id = cl) { const c = col.c.find(c => c.id === id); if (!c?.pk || pre.get(id)?.pk === c.pk && pre.get(id).s) return; try { pre.set(id, { pk: c.pk, s: await prefait(U, id, c.pk) }); recaser(); } catch { pre.set(id, { pk: c.pk, panne: 1 }); } }
const cartesPre = id => { const c = col.c.find(c => c.id === id), z = pre.get(id); return c?.pk && z?.pk === c.pk && z.s ? z.s : []; };
function recaser() {
  let n = 0;
  for (const p of [...col.p]) {
    if (!p.cl || p.img) continue; const v = (p.v || '').split(', ')[0], c = dansPre({ id: p.id, lang: p.lang, variant: v === 'Reverse' ? 'rev' : '', ed: v === 'Édition 1' ? 'first' : '', extra: !p.v || p.v === 'Reverse' || p.v === 'Édition 1' ? '' : p.v }, p.cl); if (!c) continue;
    const e = etat(p); if (e && (!etat(c) || RANG.indexOf(e) > RANG.indexOf(etat(c)))) col.e[c.k] = e; if (col.m[p.k] > 0 && !(col.m[c.k] > 0)) { col.m[c.k] = col.m[p.k]; if (col.d[p.k]) col.d[c.k] = col.d[p.k]; }
    for (const o of [col.e, col.m, col.d]) delete o[p.k]; col.p = col.p.filter(x => x !== p); n++;
  }
  if (n) garder(); return n;
}
function sections(cl_ = cl) {
  const cl = cl_, P = col.p.filter(p => chez(p, cl)), Z = cartesPre(cl); if (Z.length) return P.length ? [...Z, { id: 'plus', t: 'Cartes ajoutées', c: P }] : Z;
  if (cl === PIKA) { const L = cat.sections.map(s => ({ ...s, c: [...s.c, ...P.filter(p => p.sec === s.id)] })), a = P.filter(p => !cat.sections.some(s => s.id === p.sec)), x = (cat.retires || []).filter(c => col.e[c.k]); if (a.length) L.push({ id: 'autres', t: 'Autres cartes', c: a }); if (x.length) L.push({ id: 'retires', t: 'Retirées du catalogue', c: x }); return L; }
  const g = new Map(); for (const p of P) { const t = p.s || 'Autres cartes'; if (!g.has(t)) g.set(t, []); g.get(t).push(p); } return [...g].map(([t, c], i) => ({ id: 's' + i, t, c }));
}
const cartes = () => sections().flatMap(s => s.c.map(c => ({ ...c, bloc: s.t })));
// Une carte n'est à toi qu'avec un état validé
const etat = c => U.CONDS[col.e[c.k]] ? col.e[c.k] : null, basse = c => etat(c) && etat(c) !== 'NM';
// Mot affiché : « stamp », comme chez les collectionneurs. Les données gardent « tampon ».
const mot = t => t && t.replace(/\bTampon\b/g, 'Stamp').replace(/\btampon\b/g, 'stamp').replace(/Reflet dessiné/g, 'Holo dessinée').replace(/vrai reflet/g, 'vrai motif holo');
const detail = c => [c.num && 'n° ' + c.num, mot(c.v)].filter(Boolean).join(', ');

// --- Prix : cote française Near Mint, puis coefficient de l'état. Une carte manquante compte au prix Near Mint. ---
const cle = c => (c.lang && c.lang !== 'fr' ? c.lang + '/' : '') + c.id, cote = c => c.id ? cotes[cle(c)] : null, aCoter = c => !!(c.id && c.pv);
// Ventes dans le même état que ta carte, faites après le jour où tu as noté ton prix
function depuis(c, e) { const j = col.d[c.k], y = j && ven && frV(c) ? ven.c[cleV(c)] : null; return (y?.l || []).filter(x => x[0] > 0 && x[5] === (e || 'NM') && String(x[1]).slice(0, 10) > j); }
// Ton prix passe avant toute estimation. Il ne change que sur preuve : au moins deux ventes dans le même état, à des jours différents et à des prix proches.
function prix(c, e = etat(c)) {
  const m = col.m[c.k]; if (!(m > 0)) return estimer(c, e);
  const L = depuis(c, e), P = L.map(x => x[0]).sort((a, b) => a - b), n = P.length;
  if (new Set(L.map(x => String(x[1]).slice(0, 10))).size >= 2 && P[n - 1] <= P[0] * 1.6) { const p = U.cents((P[(n - 1) >> 1] + P[n >> 1]) / 2); return { p, k: 1, b: p, t: 'ventes', ven: { reel: n, sur: true, why: `${n} ventes réussies en ${e || 'NM'} depuis que tu as noté ton prix` } }; }
  return { p: m, t: 'ton prix' };
}
// Repère Cardmarket de la bonne version : les reverses à motif ont leur propre fiche
const motif = c => /^reverse_/.test(c.cv || ''), repere = (c, q) => motif(c) ? q.vd?.[c.cv]?.[1] || 0 : c.pv === 2 ? q.rr : q.r;
function estimer(c, e) {
  const q = cote(c), v = c.pc;
  // D'abord les ventes réussies. Peu nombreuses, elles passent après une cote Near Mint fiable.
  const w = vente(c); const s = w && U.prixVentes({ prix: w.p, nb: w.n, vieux: w.x, dernieres: w.l, gradees: w.g, reimp: w.rp }, U.CONDS[e] ? e : 'NM', c.id);
  if (s && (s.sur || !(c.pv === 1 && q?.b > 0 && !q.h) || q.b > 2 * s.base)) return { p: U.cents(s.mid), k: s.k, b: s.base, ven: s, t: s.reel ? 'ventes' : s.sur ? 'd\'après ventes' : 'ventes, à affiner' };
  // Prix relevé en boutique : seulement sans cote française. Il baisse si ta carte est en moins bon état, il ne monte jamais.
  if (v && !(c.pv === 1 && q?.b > 0)) { const k = !e ? 1 : Math.min(1, U.coef(e) / U.coef(v.e)); return { p: U.cents(v.p * k), k, b: v.p, h: v.x, bou: 1, t: v.x ? 'à vérifier' : 'boutique' }; }
  if (!q || !c.pv) return null;
  if (c.pv === 1 && q.b > 0) { const k = !e || e === 'NM' ? 1 : U.coef(e); return { p: U.cents(q.b * k), k, b: q.b, h: q.h, t: q.h ? 'à vérifier' : k < 1 ? U.pct(k) : '' }; }
  const r = repere(c, q); return col.r && r > 0 ? { p: r, t: 'repère', rep: 1 } : null;
}
// --- Ventes réussies (CollectValue) : tout le classeur Pikachu d'un coup, le reste carte par carte, relu chaque jour ---
let ven = null, venFile = false, venStop = false;
const JOUR = 82800000, lireVen = () => { try { const v = JSON.parse(localStorage.getItem('pk-ventes')); return v?.c ? v : null; } catch { return null; } };
const garderVen = () => { try { localStorage.setItem('pk-ventes', JSON.stringify(ven)); } catch {} };
const numV = t => { const f = x => (x || '').replace(/(^|\D)0+(?=\d)/g, '$1'), [a, b] = String(t || '').toUpperCase().replace(/\s/g, '').split('/'), n = f(a.replace(/^(SVP|MEP)/, '')); return [n, /^[A-Z]/.test(n) ? '' : f(b)]; }, colle = t => net(t).replace(/ /g, '');
// Nom de la version chez CollectValue : '' pour la version de base, null si elle n'y est pas séparée
// cv : version précisée dans le catalogue, mo : mot à trouver dans le titre de la vente (Winner, 20 ans…)
const versionV = c => c.cv != null ? c.cv : c.pv === 1 ? '' : /^Reverse$/.test(c.v || '') ? 'reverse' : c.v === 'Édition 1' ? '1st-edition' : null;
// Les ventes sont rangées une fois par numéro : la recherche d'une carte ne relit plus toute la liste
const RANGS = new WeakMap(), COLLES = new Map(), colleV = s => { let r = COLLES.get(s); if (r === undefined) COLLES.set(s, r = colle(s)); return r; };
const parNumero = T => { let M = RANGS.get(T); if (!M) { M = new Map(); for (const x of T) { const [d, e] = numV(x[2]), y = { x, e, s: colleV(x[3]), n: colleV(x[1]) }; if (M.has(d)) M.get(d).push(y); else M.set(d, [y]); } RANGS.set(T, M); } return M; };
function ligneV(c) {
  const S = /pikachu/i.test(c.n) ? ven?.t && [ven.t] : c.pre && ven?.T ? Object.values(ven.T).map(x => x.t) : null; if (!S || !c.id) return null; const sid = colleV(c.id.slice(0, c.id.lastIndexOf('-'))).replace(/(tg|gg)$/, '').replace(/^30th$/, '30c'), [a, b] = numV(c.q || c.num), n = colleV(c.n);
  const vus = new Set(), L = S.flatMap(T => (parNumero(T).get(a) || []).filter(y => (!b || !y.e || b === y.e) && y.s.endsWith(sid) && !vus.has(y.x[0]) && vus.add(y.x[0]))); if (L.length < 2) return L[0]?.x || null; const P = L.filter(y => y.n === n); return P.length === 1 ? P[0].x : null;
}
const cleV = c => cle(c) + '|' + versionV(c) + (c.mo ? '|' + c.mo : ''), specV = c => ({ ...(versionV(c) ? { version: versionV(c) } : {}), ...(c.mo ? { mots: c.mo } : {}) }), frV = c => c.id && (c.lang || 'fr') === 'fr' && versionV(c) !== null;
// Carte réimprimée depuis : son prix ne compte que si les ventes des réimpressions ont été écartées (rp)
const lue = c => { const y = ven.c[cleV(c)]; return y && (U.vraies.has(c.id) && y.rp == null || U.reedite[c.id] && !(y.p > 0) && !y.ri) ? undefined : y; };
function vente(c) {
  if (!ven || !frV(c)) return null; const y = lue(c); if (!y && U.vraies.has(c.id)) return null; if (y && Date.now() - y.d < (y.N != null ? 31 : 10) * JOUR) return y;
  if (versionV(c) && !c.mo) { const z = ven.c[cle(c) + '|'], p = z?.vs?.[versionV(c)]; if (p > 0 && Date.now() - z.d < 31 * JOUR) return { i: z.i, p, n: 1, u: z.u, l: [] }; }
  if (!versionV(c) && !c.mo) { const x = ligneV(c); if (x) return { i: x[0], p: x[4], n: x[5], u: x[6] }; } return null;
}
// Le détail par état ne se demande que s'il change vraiment le prix : tes cartes et celles qui valent plus de 15 €
const aLire = c => { if (!frV(c)) return 0; const y = lue(c), g = etat(c), l = ligneV(c), v = versionV(c) || c.mo;
  // Lire la carte de base donne d'un coup le prix de toutes ses versions
  if (c.pre && c.vx && !v && !(y && Date.now() - y.d < 30 * JOUR)) return c.bloc ? 4.6 : .8; if (c.pre && versionV(c) && !c.mo && !g) return 0;
  if (!y && U.vraies.has(c.id)) return c.bloc ? 4.7 : g ? 3.5 : 0;
  // Puis les cartes sans prix, celles du classeur ouvert d'abord
  if (!prix(c) && !(y && Date.now() - y.d < 7 * JOUR)) return (c.bloc ? 4 : 0) + (g ? 1 : !v ? .5 : .4); if (c.mst && !l) return g && cote(c)?.b >= 5 && !(y && Date.now() - y.d < 9 * JOUR) ? 2 : 0; if (c.mst && !g) return 0; const age = y ? Date.now() - y.d : 1e15; if (age < (g && !v ? JOUR : 7 * JOUR)) return 0;
  // Rien de neuf dans la liste du jour : inutile de redemander le détail
  if (y && l && !v && y.N === l[5] && y.P === l[4] && age < 30 * JOUR && !(y.sd && !aSec())) return 0;
  const base = l ? l[4] : 0; if (v) return l && (g || !c.pre && (base >= 15 || !y)) ? g ? 2 : 1.5 : c.perso && !l ? 2 : 0; return l ? base >= 15 || g && base >= 5 || col.m[c.k] > 0 ? g ? 3 : 1 : c.vx ? .8 : 0 : c.perso ? 2 : 0; };
// Quota mensuel de ventes détaillées atteint : on retente seulement tous les trois jours
const aSec = () => Date.now() - (ven.mois || 0) < 3 * JOUR;
async function lireVente(c, vu) {
  const l = ligneV(c), re = !l && U.reedite[c.id], vr = U.vraies.has(c.id), veut = re || vr || vu || etat(c) || col.m[c.k] > 0 || l?.[4] >= 15 && !c.mst || !l && !c.pre && c.perso || c.mo, det = veut && !aSec(), r = await U.ventes(re ? { carte: c.n, num: re[1], ext: '', sid: re[0].replace(/-[^-]*$/, ''), detail: 1, mots: 'reimp', tcg: re[0] } : l ? { id: l[0], tcg: c.id, ...(det ? { detail: 1 } : {}), ...specV(c) } : { carte: c.n, num: c.q || c.num || '', ext: c.s || '', sid: c.id.slice(0, c.id.lastIndexOf('-')), detail: 1, tcg: c.id, ...specV(c) });
  if (vr && r.partiel) { ven.c[cleV(c)] = { p: 0, n: 0, sd: 1, rp: 0, d: Date.now() }; garderVen(); chiffrer(); return; }
  const av = lue(c)?.l || [], neuves = (r.dernieres || []).map(y => [y[0], y[1], '', '', '', y[5]]); // si le détail manque un jour, les ventes déjà connues restent
  if (r.cause?.[0] === 'mois') ven.mois = Date.now(); const sd = !!veut && (!det || !!r.partiel), vs = Object.fromEntries((r.versions || []).filter(x => x[2] > 0).map(x => [x[0], x[2]]));
  ven.c[cleV(c)] = r.trouve ? { ...(vr ? { rp: r.reimp || 0 } : r.reimp ? { rp: r.reimp } : {}), ...(re ? { ri: 1 } : {}), ...(l ? { N: l[5], P: l[4] } : {}), ...(sd ? { sd: 1 } : {}), ...(Object.keys(vs).length ? { vs } : {}), i: r.id, p: r.prix || 0, n: r.nb || 0, u: r.page || '', x: r.vieux ? 1 : 0, l: neuves.length || !r.nb ? neuves : av, g: r.gradees || [], d: Date.now() } : { p: 0, n: 0, ...(vr ? { rp: 0 } : {}), ...(re ? { ri: 1 } : {}), d: Date.now() }; garderVen(); chiffrer();
}
// La carte que tu regardes passe devant toutes les autres
const lireTout = c => { if (ven?.t && !venStop && frV(c) && !(lue(c)?.d > Date.now() - JOUR)) return lireVente(c, 1).catch(() => {}); };
// Une demande par Pokémon ou par série donne les prix de toutes ses cartes d'un coup
const RATE = new Map(), luT = n => ven?.T?.[n]?.d > Date.now() - JOUR, listesDe = c => !c?.pk ? [] : c.pk.startsWith('set:') ? [...new Set(cartesPre(c.id).filter(s => !/ : promos$/.test(s.t)).flatMap(s => s.c.map(x => 'set:' + x.s)))].filter(n => !/^set:(Promo |.*Black Star)/.test(n)) : c.pk.split(', ').filter(n => n && !n.startsWith('set:'));
const listes = () => [...new Set([leClasseur(), ...col.c.filter(c => cartesPre(c.id).some(s => s.c.some(etat)))].flatMap(listesDe))];
async function pomperVentes() {
  if (venFile || venStop) return; venFile = true;
  try {
    ven ??= lireVen() || { c: {}, d: 0 };
    if (Date.now() - ven.d > JOUR) { const r = await U.ventes({ tout: 'Pikachu' }); if (r.cartes?.length) { ven.t = r.cartes; ven.d = Date.now(); garderVen(); chiffrer(); } }
    for (;;) {
      if (!visible()) break;
      for (const n of listes().slice(0, 12)) if (!luT(n) && !(Date.now() - RATE.get(n) < 120000)) { const s = n.startsWith('set:') && n.slice(4).replace('ᵉ', 'e'); let r; try { r = await U.ventes({ tout: s || n }); RATE.delete(n); } catch { RATE.set(n, Date.now()); continue; } // une liste en panne ne bloque pas les autres cartes
        (ven.T ??= {})[n] = { d: Date.now(), t: (r.cartes || []).filter(x => s ? colle(x[3]).startsWith(colle(s)) : net(x[1]).includes(net(n))) }; garderVen(); chiffrer(); }
      const c = suivies().map(c => [aLire(c), c]).filter(x => x[0]).sort((a, b) => b[0] - a[0])[0]?.[1]; if (!c) break;
      await lireVente(c);
      await new Promise(f => setTimeout(f, 3500));
    }
  } catch { venStop = true; setTimeout(() => { venStop = false; if (visible()) pomperVentes(); }, 90000); }
  venFile = false;
}
// Sans prix pour l'instant, mais une source n'a pas encore répondu
const attend = c => !prix(c) && (aCoter(c) && !cote(c) || frV(c) && (!ven || (c.pre ? listesDe(leClasseur()).some(n => !luT(n)) : !ven.t) || aLire(c) > 0 || c.pre && versionV(c) && !c.mo && !ven.c[cle(c) + '|']));
function ecrirePrix(c, s) { const x = prix(c); const k = 'clprix' + (x ? '' : ' sans'), m = x ? U.eur(x.p) + (x.t ? ` (${x.t})` : '') : attend(c) ? 'Recherche…' : 'Sans prix'; if (s.className !== k) s.className = k; if (s.textContent !== m) s.textContent = m; }
let plusTard = 0;
function chiffrer() {
  // Jamais pendant que le doigt fait défiler : les prix s'écrivent une fois la page posée
  if (defile.bouge()) { plusTard ||= setTimeout(() => { plusTard = 0; chiffrer(); }, 400); return; }
  ecrireTotal(); if (!tete) return; const T = cartes(), S = { a: [0, 0], m: [0, 0] }; let att = 0, rep = 0, dou = 0;
  for (const c of T) { const x = prix(c), g = etat(c) ? S.a : S.m; if (x?.h) dou++; else if (x) g[0] += x.p; else g[1]++; if (attend(c)) att++; if (x?.rep) rep++; const s = chiffres.get(c.k); if (s) ecrirePrix(c, s); }
  tete.a.textContent = U.eur(U.cents(S.a[0])); tete.an.textContent = S.a[1] ? `${S.a[1]} sans prix` : ''; tete.m.textContent = U.eur(U.cents(S.m[0])); tete.mn.textContent = S.m[1] ? `${S.m[1]} sans prix` : '';
  tete.i.textContent = panne && att ? 'Les cotes ne répondent pas pour le moment. Nouvel essai dans un instant.' : att ? `Recherche des prix : encore ${pl(att, 'carte')}.` : col.r ? `${pl(rep, 'carte')} au repère Cardmarket, toutes langues et tous états.` : '';
  tete.i.hidden = !tete.i.textContent; if (dou && !att) { tete.i.textContent += ` ${dou} prix à vérifier, hors total.`; tete.i.hidden = false; }
}
// Les cotes de toutes les cartes se relisent une fois par jour, quand le classeur est à l'écran, celles que tu as d'abord
const fraiche = c => !(motif(c) && cote(c) && !cote(c).vd) && new Date(cote(c)?.d || 0).toDateString() === new Date().toDateString();
let actifs = 0, panne = false, rates = 0, minuteur = 0;
const suivies = () => [...cartes(), ...classeurs().filter(c => c.id !== cl).flatMap(c => sections(c.id)).flatMap(s => s.c).filter(etat)];
const enCours = new Set(), visible = () => box && !box.hidden && !document.hidden && !mode?.ouvert;
function pomper() {
  if (!visible() || panne) return;
  // Tes cartes rangées dans les autres classeurs comptent dans le total : leurs cotes se lisent aussi
  const vue = c => !!c.bloc && !prix(c), T = suivies().filter(c => aCoter(c) && !fraiche(c) && !enCours.has(cle(c))).sort((a, b) => vue(b) - vue(a) || !!etat(b) - !!etat(a) || !!cote(a) - !!cote(b));
  while (actifs < 4 && T.length) {
    const c = T.shift(), k = cle(c); if (enCours.has(k)) continue; enCours.add(k); actifs++;
    U.coter(c.id, c.lang || 'fr').then(q => { cotes[k] = { ...q, ...(cotes[k]?.f ? { cm: cotes[k].cm, ce: cotes[k].ce, f: 1 } : {}) }; rates = 0; }, e => { if (/404/.test(e.message)) cotes[k] = { b: 0, r: 0, rr: 0, vd: {}, d: Date.now() }; else if (++rates > 5 && !panne) { panne = true; setTimeout(() => { panne = false; rates = 3; pomper(); }, 45000); } })
      .finally(() => { actifs--; setTimeout(() => enCours.delete(k), cotes[k] ? 0 : 6000); minuteur ||= setTimeout(() => { minuteur = 0; garderCotes(); chiffrer(); }, 1500); pomper(); });
  }
}
document.addEventListener('visibilitychange', () => { if (visible()) { pomper(); pomperVentes(); } });

async function charger(f, bon) {
  for (const u of location.port === '8795' ? [EN_LIGNE + '/' + f, '/' + f] : ['/' + f]) try { const r = await fetch(u, { cache: 'no-cache', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) }), j = r.ok && await r.json(); if (bon(j)) return j; } catch {}
}
async function catalogue() {
  // Les prix des boutiques sont relevés chaque jour dans un fichier à part : sans lui, le classeur marche quand même
  const [j, b] = await Promise.all([charger('classeur-pikachu.json', j => Array.isArray(j?.sections)), charger('boutiques.json', j => !!j?.cartes)]);
  if (!j) throw Error('classeur');
  for (const s of j.sections) for (const c of s.c) { const x = b?.cartes[c.k]; if (x?.p > 0 && Array.isArray(x.l) && U.CONDS[x.e]) c.pc = x; }
  return j;
}
async function preparer(outils) { U = outils; await U.pretes(); col = lire();
  // Anciennes cartes ouvertes sans état choisi : elles repassent en gris
  const q = Object.keys(col.e).filter(k => !U.CONDS[col.e[k]]); if (q.length) { q.forEach(k => delete col.e[k]); if (garder()) msg = `${pl(q.length, 'carte')} sans état ${q.length > 1 ? 'sont repassées' : 'est repassée'} en gris.`; }
  const sans = Object.keys(col.m).filter(k => !col.d[k]); if (sans.length) { sans.forEach(k => { col.d[k] = jour(); }); garder(); }
  relier(); cotes ??= lireCotes(); cat ??= await catalogue();
  SC.brancher({ U, el, bt, pl, net, fenetre, deuxFois, visuel, noter, garder, col: () => col, dessiner: () => { const y = defile.y; dessiner(); defile.y = y; }, pomper: pomperSC, dire: t => { msg = t; dessiner(); } }); }
const pomperSC = () => SC.pomper(() => box && !box.hidden && !document.hidden, () => { if (rub) revoir(); });
// --- Mémoire commune au Mac et au téléphone ---
let MEM = null, aRevoir = false; const WEB = !!document.documentElement.dataset.web, INSTALLE = navigator.standalone || matchMedia('(display-mode:standalone)').matches;
function relier() {
  SCANS.regler(() => col.s?.code || ''); SCANS.envoyer();
  MEM ??= lien({ tel: WEB, lire: () => col, nettoyer, visible, dire: direPartage, poser(R, s) {
    if (R) { col.e = R.e; col.m = R.m; col.d = R.d; col.p = R.p; col.c = R.c; col.o = R.o; if (R.t) col.t = 1; if (!classeurs().some(c => c.id === cl)) cl = PIKA; }
    col.s = s; U.garder(col); if (R) { recaser(); revoir(); } } });
}
// L'écran ne change pas sous une fiche ouverte : il se met à jour à sa fermeture
function revoir() { if (!box || box.hidden || !tete && !rub) return; if (document.querySelector('dialog.cldlg[open]')) { aRevoir = true; return; } aRevoir = false; const y = defile.y; dessiner(); defile.y = y; }
const etatPartage = () => MEM.etat === 'erreur' ? MEM.erreur : MEM.etat === 'cours' && !MEM.quand ? 'Mise à jour avec ton autre appareil…' : MEM.quand ? `Collection partagée, à jour à ${new Date(MEM.quand).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : 'Collection partagée';
function direPartage() { document.querySelectorAll('.clpart').forEach(p => { p.textContent = etatPartage(); const e = MEM.etat === 'erreur'; p.classList.toggle('bad', e); if (p.classList.contains('si')) p.hidden = !e; }); if (MEM.etat === 'ok' && !WEB && !col.t === !document.querySelector('.clrappel')) revoir(); }
export const ouvrirPartage = () => { if (!document.querySelector('dialog.cldlg[open]')) partager(); };
const combien = () => Object.keys(col.e).length + col.o.length;
function partager(recu = '') {
  if (typeof recu !== 'string') recu = '';
  const st = el('p', '', { className: 'mut clpart', role: 'status' }), er = el('p', '', { className: 'bad', role: 'alert' }); let d;
  const lancer = async (b, code) => {
    b.disabled = true; er.textContent = ''; const n = b.textContent; b.textContent = 'Un instant…'; col.s = { code }; await MEM.synchro();
    if (MEM.etat === 'erreur') { delete col.s; U.garder(col); er.textContent = MEM.erreur.startsWith('Pas de') ? 'Pas de connexion. Réessaie dans un moment.' : MEM.erreur; b.disabled = false; b.textContent = n; return; }
    arrete(false); d.close(); if (WEB) { msg = `Relié : ${pl(combien(), 'objet')} dans ta collection, ici et sur ton Mac.`; dessiner(); if (!INSTALLE && /iPhone|iPad/.test(navigator.userAgent)) aussiIcone(); return; } dessiner(); partager();
  };
  if (col.s?.code) {
    const qr = el('img', null, { alt: 'QR code de liaison', className: 'clqr', hidden: true });
    if (!WEB) fetch('/qr-partage.png', { headers: { 'X-Estimateur': '1' } }).then(r => r.ok ? r.blob() : null).then(b => { if (b) { qr.src = URL.createObjectURL(b); qr.hidden = false; } }).catch(() => {});
    const X = WEB ? [el('p', 'Ce téléphone est relié à ton Mac. Ce que tu changes sur l\'un arrive sur l\'autre.')]
      : [el('p', 'Sur ton téléphone : ouvre l\'appli, onglet Collection, touche « Relier à mon Mac », puis « Scanner le QR code ». Une seule fois suffit.'), qr, el('strong', codeVu(col.s.code), { className: 'clcode' }),
        bt('Copier le code', 'main', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(codeVu(col.s.code)); b.textContent = 'Code copié'; } catch { b.textContent = 'Copie impossible : recopie-le'; } }), el('p', 'Garde ce code pour toi : il donne accès à ta collection.', { className: 'mut' })];
    d = fenetre('Collection partagée', ...X, st, bt('Mettre à jour maintenant', '', () => MEM.synchro()), deuxFois('Ne plus partager sur cet appareil', 'Confirmer : ta collection reste ici, sans se mettre à jour', () => { delete col.s; arrete(true); U.garder(col); d.close(); dessiner(); })); direPartage(); return;
  }
  if (!WEB) { const b = bt('Activer le partage', 'main', async () => { let c; b.disabled = true; b.textContent = 'Un instant…'; try { const r = await fetch('/partage'); c = r.ok && (await r.json()).code; } catch {} b.textContent = 'Activer le partage'; if (!c) { b.disabled = false; er.textContent = 'Relance l\'application, puis réessaie.'; return; } lancer(b, c); });
    d = fenetre('Partager avec mon téléphone', el('p', 'Ta collection, tes classeurs, tes prix notés et tes photos ajoutées seront gardés dans une mémoire en ligne privée, protégée par un code. Tes deux appareils s\'y mettent à jour tout seuls.'), er, b); return; }
  const i = el('input', null, { type: 'text', id: 'clcode', placeholder: 'XXXX-XXXX-XXXX-XXXX', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, maxLength: 120 }), f = el('form', null, { className: 'clform' }), ok = el('button', 'Relier', { type: 'submit', className: 'main' }), l = el('label', 'Code affiché sur ton Mac'); l.append(i); f.append(l, er, ok);
  f.onsubmit = e => { e.preventDefault(); const c = codeNet(i.value); if (c.length !== 16) { er.textContent = 'Le code a 16 lettres et chiffres.'; i.focus(); return; } lancer(ok, c); };
  i.value = recu && codeVu(codeNet(recu)); const col2 = bt('Coller le code copié sur le Mac', '', async () => { er.textContent = ''; let t = ''; try { t = await navigator.clipboard.readText(); } catch {} const c = codeNet(t); if (c.length !== 16) { er.textContent = 'Rien à coller. Sur ton Mac, touche « Copier le code », puis reviens ici.'; return; } i.value = codeVu(c); lancer(ok, c); });
  col2.style.marginTop = '8px'; const n = combien(); const sc = bt('Scanner le QR code du Mac', 'main', async () => {
    er.textContent = ''; d.close(); let t; try { t = await lireCode(); } catch (x) { t = x.message; } document.body.append(d); d.showModal(); if (t == null) return;
    const c = codeNet(t); if (c.length !== 16) { er.textContent = /caméra/.test(t) ? t : 'Je n\'ai pas lu le QR code. Réessaie, ou tape le code.'; return; } i.value = codeVu(c); lancer(ok, c);
  }); ok.className = recu ? 'main' : ''; if (recu) sc.className = '';
  d = fenetre('Relier à mon Mac', el('p', 'Sur ton Mac, ouvre l\'onglet Collection et touche « Relier mon téléphone ». Un QR code et un code s\'affichent.'), ...(n ? [el('p', `${n > 1 ? `Les ${n} cartes et objets` : 'La carte'} de ce téléphone s'ajoute${n > 1 ? 'nt' : ''} à ceux du Mac, rien n'est effacé. Si l'état d'une carte est différent, celui du Mac est gardé.`, { className: 'mut' })] : []), ...(recu ? [f] : [sc, ...(navigator.clipboard?.readText ? [col2] : []), f]));
}
// Sur iPhone, Safari et l'icône de l'écran d'accueil ont chacun leur mémoire : il faut relier les deux
function aussiIcone() { fenetre('Safari est relié', el('p', 'Tu utilises aussi l\'icône de l\'écran d\'accueil ? Elle a sa propre mémoire. Copie le code, ouvre l\'icône, onglet Collection, « Relier à mon Mac », puis « Coller ».'), bt('Copier le code', 'main', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(codeVu(col.s.code)); b.textContent = 'Code copié'; } catch { b.textContent = 'Copie impossible : ' + codeVu(col.s.code); } })); }
// Tant que les deux appareils ne sont pas reliés, on le dit dans toutes les rubriques
function rappel() {
  const n = combien(), tel = WEB && !col.s?.code, mac = !WEB && col.s?.code && !col.t && MEM.quand; if (!tel && !mac) { if (!col.s?.code) return []; const p = el('p', etatPartage(), { className: 'mut clpart cletat' }); p.classList.toggle('bad', MEM.etat === 'erreur'); return [p]; }
  const s = el('section', null, { className: 'clrappel' }); s.append(el('h2', tel ? n ? 'Ces cartes sont seulement sur ce téléphone' : 'Ta collection est sur ton Mac ?' : 'Ton téléphone n\'est pas relié'),
    el('p', tel ? n ? 'Ton Mac ne les voit pas, et elles seraient perdues si tu effaces l\'appli. Relie les deux une seule fois : tout s\'additionne, rien n\'est effacé.' : 'Relie ce téléphone une seule fois : tes cartes, tes classeurs et tes prix arrivent ici, puis restent à jour des deux côtés.' : 'Les cartes ajoutées sur ton téléphone ne peuvent pas arriver ici. Relie-le une seule fois.'), bt(tel ? 'Relier à mon Mac' : 'Relier mon téléphone', 'main', partager)); return [s];
}
// Sur le Mac, le partage s'active tout seul, sauf si tu l'as arrêté
const ARRET = 'pk-sans-partage', arrete = v => { try { if (v === undefined) return localStorage.getItem(ARRET) === '1'; v ? localStorage.setItem(ARRET, '1') : localStorage.removeItem(ARRET); } catch { return false; } };
async function activer() {
  if (WEB || col.s?.code || arrete()) return; const r = await fetch('/partage').catch(() => null), c = r?.ok && (await r.json().catch(() => ({}))).code;
  if (c && !col.s?.code) { col.s = { code: c }; U.garder(col); }
}
export async function demarrer(outils) { if (!U) { U = outils; col = lire(); } cat ??= await catalogue(); relier(); await activer(); await MEM.synchro(); }
// Lit le QR code affiché sur le Mac. Il ne contient que le code, et rien n'est envoyé ailleurs.
async function lireCode() {
  const [{ scanner }, { lireQR }] = await Promise.all([import('/scanner.mjs'), import('/analyse.mjs')]);
  const p = await scanner([{ id: 'qr', t: 'Le QR code du Mac', dit: 'Vise le QR code affiché sur ton Mac.', s: 20, large: 1, qr: 1, sombre: 1 }], { el, lireQR }); return p && (p.qrtexte || '');
}
export async function monter(b, outils) {
  box = b; await preparer(outils); if (!classeurs().some(c => c.id === cl)) cl = PIKA; panne = false; rates = 0; dessiner(); activer().then(() => MEM.synchro());
  const h = /^#col=([\w-]+)$/.exec(location.hash); if (h) { history.replaceState(null, '', location.pathname); recevoir(h[1]); }
  const z = /^#relier=([\w-]+)$/.exec(location.hash); if (z) { history.replaceState(null, '', location.pathname); if (!col.s?.code && WEB) partager(z[1]); else if (WEB) aussiIcone(); }
}

// Classeurs, cartes gradées, objets scellés
function onglets() {
  const f = el('div', null, { className: 'clfiltre gsnav', role: 'group' }), q = t => col.o.filter(x => x.k[0] === t).length; f.setAttribute('aria-label', 'Ma collection');
  for (const [k, n] of [['', 'Classeurs'], ['g', 'Gradées'], ['s', 'Scellé']]) { const x = bt(k && q(k) ? `${n} (${q(k)})` : n, '', () => { rub = k; dessiner(); }); x.setAttribute('aria-pressed', rub === k); f.append(x); } U.glisser?.(f, 'rub'); return f;
}
// Valeur de tout ce que tu as. Une même carte cochée dans deux classeurs ne compte qu'une fois.
function ensemble() {
  const L = [], vus = new Set(); let s = 0; for (const c of classeurs()) { let t = 0, n = 0, z = 0; for (const x of sections(c.id).flatMap(s => s.c)) { if (!etat(x)) continue; const k = x.id ? [x.id, x.lang || 'fr', x.pv, net(x.v)].join('|') : x.k; if (vus.has(k)) continue; vus.add(k); n++; const p = prix(x); if (p && !p.h) t += p.p; else z++; } if (n) L.push([c.n, t, n, z]); s += t; }
  for (const [k, n] of [['g', 'Cartes gradées'], ['s', 'Produits scellés']]) { const t = SC.total(k); if (t.n) { L.push([n, t.s, t.n, t.sans + t.rep]); s += t.s; } } return { s: U.cents(s), L };
}
function detailTotal() { const { s, L } = ensemble(), t = el('table', null, { className: 'vent' }); for (const [n, v, q, z] of [...L, ['Total', s, L.reduce((a, x) => a + x[2], 0), 0]]) { const r = el('tr'); r.append(el('td', z ? `${n} (${z} sans prix)` : n), el('td', String(q)), el('td', U.eur(U.cents(v)))); t.append(r); } fenetre('Toute ma collection', t, el('p', 'Une même carte présente dans deux classeurs ne compte qu\'une fois. Les cartes sans prix ne sont pas comptées.', { className: 'mut' })); }
let totV = null; const ecrireTotal = () => { if (totV?.isConnected) totV.textContent = U.eur(ensemble().s); };
function ligneTotal() { const b = bt('Toute ma collection : ', 'gstot', detailTotal); totV = el('b', U.eur(ensemble().s)); b.append(totV); return b; }
function dessiner() {
  if (rub) { tete = null; const m = el('p', msg, { className: 'clmsg', role: 'status' }); m.hidden = !msg; msg = ''; const [t, ...r] = SC.rubrique(rub); box.replaceChildren(onglets(), ...rappel(), ligneTotal(), t, m, ...r); pomperSC(); return; }
  const lc = leClasseur(), attente = lc?.pk && pre.get(cl)?.pk !== lc.pk; if (attente) { const id = cl; chargerPre().then(() => { if (cl === id) revoir(); }); }
  const T = cartes(), n = T.filter(etat).length, b = T.filter(basse).length, F = { tout: () => true, manque: c => !etat(c), ai: etat, mieux: basse }; chiffres = new Map();
  const t = el('section', null, { className: 'cltete' }), g = el('div', null, { className: 'clchiffre' }), bar = el('div', null, { className: 'clbar' }), i = el('i'); i.style.width = (T.length ? 100 * n / T.length : 0) + '%'; bar.append(i);
  g.append(el('strong', String(n)), el('span', `sur ${pl(T.length, 'carte')}`)); const f = el('div', null, { className: 'clfiltre', role: 'group' }); f.setAttribute('aria-label', 'Cartes affichées');
  for (const [k, nom, q] of [['tout', 'Toutes', T.length], ['manque', 'Manquantes', T.length - n], ['ai', 'Acquises', n], ['mieux', 'À améliorer', b]]) { const x = bt(null, '', () => { tri = k; dessiner(); }); x.append(el('span', nom), el('b', String(q))); x.setAttribute('aria-pressed', tri === k); f.append(x); } U.glisser?.(f, 'tri');
  const v = el('div', null, { className: 'clvals' }); tete = { i: el('p', '', { className: 'clinfo', role: 'status' }) };
  for (const [k, nom] of [['a', 'Ma collection'], ['m', 'Il me manque']]) { const d = el('div'); d.append(el('span', nom), tete[k] = el('strong'), tete[k + 'n'] = el('small')); v.append(d); }
  const h0 = el('div', null, { className: 'clnom' }), plus = bt('•••', 'clplus', options), duo = el('div', null, { className: 'clduo' }); plus.setAttribute('aria-label', 'Options du classeur'); h0.append(el('h2', nomDe(cl)), plus);
  duo.append(bt('Mode classeur', 'main clmode', ouvrirMode), bt('Ajouter', 'clrep', ajouter)); t.append(h0, g, bar, v, tete.i, duo);
  const pt = bt('', 'clrep clpart si bad', partager); pt.hidden = true; t.append(pt); if (col.s?.code && MEM.etat === 'erreur') { pt.textContent = etatPartage(); pt.hidden = false; } if (!col.s?.code && !WEB) t.append(bt(WEB ? 'Relier à mon Mac' : 'Partager avec mon téléphone', 'cllien', partager));
  const m = el('p', msg, { className: 'clmsg', role: 'status' }); m.hidden = !msg; msg = '';
  const P = [onglets(), ...rappel(), ligneTotal(), etagere(), t, m, f], S = sections().map(s => ({ ...s, vis: s.c.filter(F[tri]) })).filter(s => s.vis.length);
  if (S.length > 1) { const a = el('select', null, { className: 'claller' }); a.setAttribute('aria-label', 'Aller à un bloc'); a.append(el('option', cl === PIKA ? 'Aller à un bloc…' : 'Aller à une série…', { value: '' })); S.forEach(s => a.append(el('option', s.t, { value: s.id }))); a.onchange = () => { document.getElementById('cl-' + a.value)?.scrollIntoView({ block: 'start' }); a.value = ''; }; P.push(a); }
  vues = new Map(); const blocs = new Map([...box.querySelectorAll('.clbloc')].map(z => [z.dataset.b, z]));
  for (const s of S) { const id = cl + '|' + s.id, z = blocs.get(id) || el('section', null, { className: 'clbloc', id: 'cl-' + s.id }), h = el('h3'); if (!z.dataset.b) { z.dataset.b = id; z.append(h, el('div', null, { className: 'clgrille' })); } h.append(el('span', s.t), el('small', `${s.c.filter(etat).length} sur ${s.c.length}`)); z.firstChild.replaceWith(h); remplacer(z.lastChild, s.vis.map(poche)); P.push(z); }
  for (const [k, v] of POCHES) if (!vues.has(k) && k.startsWith(cl + '|')) vues.set(k, v); POCHES = vues;
  if (!S.length) P.push(el('p', attente ? 'Je prépare le classeur : je cherche toutes les cartes françaises…' : lc?.pk && pre.get(cl)?.panne ? 'Le catalogue des cartes ne répond pas. Vérifie ta connexion, puis rouvre l\'onglet.' : !T.length ? 'Ce classeur est vide. Touche « Ajouter » : tape son nom ou son numéro, ou scanne-la.' : tri === 'ai' ? 'Tu n\'as encore aucune carte de ce classeur.' : tri === 'mieux' ? 'Aucune carte à améliorer. Ici s\'affichent celles que tu as en dessous de Near Mint.' : 'Ton classeur est complet.', { className: 'clvide' }));
  ven ??= lireVen(); remplacer(box, P); mode?.maj(); chiffrer(); pomper(); pomperVentes(); pomperSC();
}
// L'étagère : une petite couverture par classeur, et « + » pour en créer un
let couvrir = null;
const faceDe = c => ({ nom: c.n, pk: c.id === PIKA ? 'Pikachu' : c.pk });
// Tout ce qui sert rarement est rangé ici, pour garder l'écran simple
function options() {
  const X = [el('p', 'Prix des ventes réussies en priorité, sinon cote Near Mint ou prix en boutique, ajustés selon l\'état.', { className: 'mut' })]; let d; const b = (t, f) => X.push(bt(t, 'clopt', () => { d.close(); f(); }));
  b(col.r ? 'Retirer les repères Cardmarket' : 'Compléter avec les repères Cardmarket', () => { col.r = !col.r; garder(); dessiner(); }); b(col.s?.code ? 'Collection partagée' : WEB ? 'Relier à mon Mac' : 'Partager avec mon téléphone', partager);
  if (cl !== PIKA) X.push(deuxFois('Supprimer ce classeur', 'Confirmer : supprimer ce classeur et ses cartes', () => { d.close(); for (const p of col.p.filter(p => chez(p, cl))) { delete col.e[p.k]; delete col.m[p.k]; } for (const o of [col.e, col.m]) for (const k in o) if (k.startsWith(cl + '-')) delete o[k]; col.p = col.p.filter(p => !chez(p, cl)); pre.delete(cl); col.c = col.c.filter(c => c.id !== cl); cl = PIKA; garder(); dessiner(); defile.y = 0; }));
  d = fenetre(nomDe(cl), ...X);
}
function etagere() {
  const r = el('div', null, { className: 'cletag', role: 'group' }); r.setAttribute('aria-label', 'Mes classeurs');
  for (const c of classeurs()) { const b = bt(null, 'clvol', () => { cl = c.id; tri = 'tout'; dessiner(); }), v = el('span', null, { className: 'clvc' }); b.setAttribute('aria-pressed', c.id === cl); b.append(v, el('span', c.n)); r.append(b);
    const poser = () => v.replaceChildren(couvrir(el, faceDe(c), true)); if (couvrir) poser(); else import('./mode.mjs').then(m => { couvrir = m.couverture; poser(); }).catch(() => {});
    if (c.pk && !pre.has(c.id)) chargerPre(c.id).then(() => { if (v.isConnected && couvrir) poser(); ecrireTotal(); pomper(); pomperVentes(); }); }
  const p = bt(null, 'clvol neuf', nouveauClasseur); p.append(el('span', '+', { className: 'clvc' }), el('span', 'Nouveau')); r.append(p); setTimeout(() => { const a = r.querySelector('[aria-pressed=true]'); if (a) r.scrollLeft = a.offsetLeft - 60; }); return r;
}
function creerClasseur(n, pk) { const c = { id: 'c' + Date.now().toString(36), n: n.slice(0, 40) }; if (pk) c.pk = pk; col.c.push(c); cl = c.id; tri = 'tout'; garder(); dessiner(); defile.y = 0; return c; }
// Une seule barre : Pokémon, plusieurs Pokémon, série, ou simple nom pour un classeur vide
function nouveauClasseur() {
  let d, n = 0, t = 0, premier = null; const q = el('input', null, { type: 'search', id: 'clpk', placeholder: 'Kyogre, Évolution Céleste, 25 ans…', maxLength: 90, autocomplete: 'off', spellcheck: false, enterKeyHint: 'go' }), l = el('div', null, { className: 'clliste clnouv' }), st = el('p', '', { className: 'mut', role: 'status' }), aide = 'Tape un Pokémon, plusieurs séparés par des virgules, ou une série.', g = el('form'); q.setAttribute('aria-label', 'Pokémon ou série'); st.textContent = aide;
  const libre = t => { let x = t, i = 2; while (classeurs().some(c => net(c.n) === net(x))) x = `${t} ${i++}`; return x; };
  const ligne = (nom, sous, pk, f) => { const b = bt(null, 'clligne', f), v = el('span', null, { className: 'clvc' }), w = el('span'); import('./mode.mjs').then(m => v.replaceChildren(m.couverture(el, { nom, pk }, true))).catch(() => {}); w.append(el('b', nom), el('span', sous)); b.append(v, w); return b; };
  const creerPre = c => { const a = col.c.find(x => x.pk === c.pk); d.close(); if (a) { cl = a.id; tri = 'tout'; msg = 'Tu avais déjà ce classeur : le voici.'; dessiner(); defile.y = 0; return; } msg = 'Touche les cartes que tu as.'; creerClasseur(libre(c.nom.slice(0, 36)), c.pk); };
  const chercheMaintenant = async () => { const moi = ++n, v = q.value.trim(); premier = null; if (v.length < 2) { l.replaceChildren(); st.textContent = aide; return; } st.textContent = 'Recherche…';
    const vide = ligne(v.slice(0, 36), 'Classeur vide, à remplir toi-même', '', () => { d.close(); creerClasseur(libre(v.slice(0, 36))); });
    try { const { choix, inconnus } = await chercher(U, v); if (moi !== n) return; const C = choix.filter(c => c.pk.length <= 78); premier = C[0] && !inconnus.length ? () => creerPre(C[0]) : null;
      l.replaceChildren(...C.map(c => ligne(c.nom, `${c.plus ? 'Réunis' : c.serie ? 'Série complète' : 'Pokémon'}, ${pl(c.nb, 'carte')}`, c.pk, () => creerPre(c))), vide); st.textContent = inconnus.length ? `Je ne trouve pas : ${inconnus.join(', ')}.` : choix.length > C.length ? 'Trop de noms pour un seul classeur. Enlèves-en un ou deux.' : C.length ? '' : 'Rien de ce nom dans les cartes françaises.'; }
    catch { if (moi === n) { l.replaceChildren(vide); st.textContent = 'Le catalogue ne répond pas. Vérifie ta connexion.'; } } };
  q.oninput = () => { clearTimeout(t); premier = null; t = setTimeout(chercheMaintenant, 300); }; g.onsubmit = async e => { e.preventDefault(); clearTimeout(t); if (!premier) await chercheMaintenant(); premier?.(); };
  g.append(q); d = fenetre('Nouveau classeur', g, st, l); d.classList.add('haut'); q.focus();
}
async function ouvrirMode() {
  if (mode?.ouvert) return; let m; try { m = await import('./mode.mjs'); } catch { msg = 'Le mode classeur n\'a pas pu se charger. Vérifie ta connexion.'; dessiner(); return; }
  const c = classeurs().find(c => c.id === cl), F = { tout: () => true, manque: c => !etat(c), ai: etat, mieux: basse };
  mode = m.ouvrir({ el, titre: c.n + (tri === 'tout' ? '' : { manque: ', manquantes', ai: ', mes cartes', mieux: ', à améliorer' }[tri]), couv: () => faceDe(c), cartes: () => cartes().filter(F[tri]), apres: () => { mode = null; pomper(); pomperVentes(); }, dos: c => etat(c) ? U.imgLibre(SC.DOS) : '',
    poche(c) { const e = etat(c), b = bt(null, 'clpoche' + (e ? '' : tri === 'manque' ? ' manque vu' : ' manque') + (basse(c) ? ' mieux' : ''), () => fiche(c)), v = visuel(c); const im = v.querySelector('img'); if (im) { im.loading = 'eager'; im.decoding = 'sync'; } if (e) v.append(el('em', e)); b.append(v); b.setAttribute('aria-label', `${c.n}, ${c.s || ''}, ${detail(c)}. ${e ? U.CONDS[e] : 'Manquante'}`); return b; } });
}
const deuxFois = (t, sur, f) => bt(t, 'clbas', e => { const b = e.currentTarget; if (b.dataset.sur) return f(); b.dataset.sur = 1; b.textContent = sur; });
// Les visuels de Poképédia pèsent 300 Ko : dans une grille, une petite version suffit
const petite = u => u.startsWith('https://www.pokepedia.fr/images/') ? (WEB ? '' : EN_LIGNE) + '/_vercel/image?w=384&q=75&url=' + encodeURIComponent(u) : u;
function visuel(c, grand) {
  const w = el('span', null, { className: 'climg' }), rien = () => w.replaceChildren(el('span', c.n, { className: 'clsans' })); if (!c.img && !c.ref) { rien(); return w; }
  const i = el('img', null, { alt: '', loading: 'eager', decoding: grand ? 'async' : 'sync', referrerPolicy: 'no-referrer' }); w.append(i);
  if (c.fx) w.append(el('span', null, { className: 'clfx fx-' + c.fx })); if (c.b) w.append(el('span', mot(c.b), { className: 'cletiq' }));
  if (c.img) { const L = [grand ? c.img.replace('/low.webp', '/high.webp') : petite(c.img), c.img]; let n = 0; i.onerror = () => { if (L[++n]) i.src = L[n]; else rien(); }; i.src = L[0]; } else U.showImg(i, c.ref, !!grand, rien); return w;
}
// Une carte déjà affichée est gardée telle quelle : son image ne se recharge jamais
let POCHES = new Map(), vues = null;
function poche(c) {
  const k = cl + '|' + c.k, s = [etat(c), tri === 'manque', c.img, c.ref?.id, c.s, c.n, c.num, c.v, c.fx, c.b].join('|'), a = POCHES.get(k), b = a?.s === s ? a.b : pocheNeuve(c); if (a?.s === s) { const p = b.querySelector('.clprix'); ecrirePrix(c, p); chiffres.set(c.k, p); b.onclick = () => fiche(c); }
  vues.set(k, { s, b }); return b;
}
// Met un contenu à jour sans toucher à ce qui n'a pas changé
function remplacer(p, L) { const G = new Set(L); for (const x of [...p.childNodes]) if (!G.has(x)) x.remove(); let i = p.firstChild; for (const x of L) if (x === i) i = i.nextSibling; else p.insertBefore(x, i); }
function pocheNeuve(c) {
  const e = etat(c), b = bt(null, 'clpoche' + (e ? '' : tri === 'manque' ? ' manque vu' : ' manque') + (basse(c) ? ' mieux' : ''), () => fiche(c)); b.dataset.k = c.k; const v = visuel(c); if (e) v.append(el('em', e));
  const l = el('span', null, { className: 'cllegende' }), p = el('span'); ecrirePrix(c, p); chiffres.set(c.k, p); l.append(el('b', cl === PIKA || c.pre ? c.s || 'Série inconnue' : c.n), el('span', c.pre ? `${c.n}, ${detail(c)}` : detail(c) || c.n), p); b.append(v, l);
  b.setAttribute('aria-label', `${c.n}, ${c.s || ''}, ${detail(c)}. ${e ? U.CONDS[e] : 'Manquante'}`); return b;
}
function fenetre(titre, ...x) {
  const d = el('dialog', null, { className: 'cldlg' }), h = el('div', null, { className: 'cldh' }), f = bt('Fermer', 'small', () => d.close()); h.append(el('h2', titre), f); d.append(h, ...x); d.setAttribute('aria-label', titre);
  d.onclose = () => { d.remove(); if (aRevoir) revoir(); }; d.onclick = e => { if (e.target === d) d.close(); }; document.body.append(d); d.showModal(); return d;
}
function maj(c) { const y = defile.y; dessiner(); defile.y = y; [...box.querySelectorAll('.clpoche')].find(b => b.dataset.k === c.k)?.focus({ preventScroll: true }); }
// Recherche eBay et Cardmarket de la version exacte
function liens(c, e) {
  const v = c.v || '', x = [[/sans holo/, 'logo non holo'], [/^Tampon Détective/, 'stamp'], [/^Code/, v.replace('Code ', '')], [/2020, tampon/, 'académie combat'], [/2022, tampon/, 'académie combat'], [/dos japonais/, 'world collection'], [/dos anglais/, 'world collection'], [/Toys/, 'toys r us'], [/Play!/, 'stamp'], [/Jumbo/, 'jumbo'], [/Cosmos/, 'cosmos'], [/Cracked/, 'cracked ice'], [/Water/, 'water web'], [/calendrier/, 'calendrier'], [/Journée/, 'pokemon day'], [/Copain/, 'copain ball'], [/Poké Ball/, 'poke ball'], [/Master Ball/, 'master ball'], [/Love Ball/, 'love ball'], [/Rapide/, 'rapide ball'], [/Sombre/, 'sombre ball'], [/Rocket$/, 'team rocket'], [/Reverse Énergie/, 'energie'], [/Horizons/, 'horizons'], [/Avant-première/, 'avant premiere'], [/Ligue/, 'ligue'], [/Professeur/, 'professeur'], [/flocon/, 'flocon'], [/queue de/, 'world collection'], [/Winner/, 'winner'], [/Ensemble/, 'pokemon ensemble'], [/20 ans/, 'stamp 20 ans'], [/^Tampon Pokémon GO/, 'stamp']].find(([r]) => r.test(v) && !/^Offerte/.test(v));
  return U.liens({ id: c.id, nom: c.n, sous: '', carte: c.n, num: c.q || c.num || '', lang: c.lang || 'fr', etat: e || etat(c) || 'NM', cm: c.cm || motif(c) && cote(c)?.vd?.[c.cv]?.[0] || !c.ce && !motif(c) && cote(c)?.cm || 0, ce: c.ce || cote(c)?.ce || 0, variant: /^Reverse(?! sans)/i.test(v) ? 'rev' : 'normal', ed: v === 'Édition 1' ? 'first' : v === 'Illimitée' ? 'unl' : '', extra: x?.[1] || (c.perso && !c.pv ? v : '') });
}
// Sous ton prix : ce que j'estime de mon côté, et la vente récente qui attend confirmation
function aide(c, e) {
  const x = estimer(c, e), L = depuis(c, e), j = col.d[c.k]; return [`Ton prix, noté le ${j ? j.split('-').reverse().join('/') : 'jour même'} : c'est lui qui compte.`, x && !x.rep ? `Mon estimation : ${U.eur(x.p)}.` : '',
    L.length === 1 ? `Une vente en ${e || 'NM'} depuis, à ${U.eur(L[0][0])}. Il en faut une deuxième proche pour le changer.` : L.length ? `${L.length} ventes en ${e || 'NM'} depuis, mais pas assez concordantes pour le changer.` : ''].filter(Boolean).join(' ');
}
// Regarder une carte ne change rien : elle n'entre dans la collection qu'avec un état validé.
function fiche(c) {
  const avant = etat(c); let choix = avant;
  const g = el('div', null, { className: 'cletats', role: 'group' }); g.setAttribute('aria-label', 'État de ma carte'); let d;
  const ok = bt('', 'main', () => { col.e[c.k] = choix; garder(); d.close(); maj(c); }), marquer = () => { [...g.children].forEach(b => b.setAttribute('aria-pressed', b.dataset.e === choix)); ok.disabled = !choix || choix === avant; ok.textContent = !choix ? 'Choisis son état' : !avant ? 'Ajouter à ma collection' : 'Enregistrer cet état'; ok.hidden = !!avant && choix === avant; };
  for (const [k, nom] of Object.entries(U.CONDS)) { const b = bt(nom, '', () => { choix = k; marquer(); voir(); }); b.dataset.e = k; g.append(b); } marquer(); U.glisser?.(g);
  const v = visuel(c, true); v.classList.add('grand');
  const pv = el('strong', '', { className: 'clpv' }), note = el('p', '', { className: 'mut' }), L = el('div', null, { className: 'clliens' }), cm = el('a', 'Cardmarket', { target: '_blank', rel: 'noopener' }), eb = el('a', 'eBay : ventes réussies', { target: '_blank', rel: 'noopener' }), LG = el('div'); L.append(cm, eb);
  const voir = () => { V.hidden = !(vente(c)?.i && vente(c).n > 0); const x = prix(c, choix), m = col.m[c.k], q = cote(c), r = q && repere(c, q), l = liens(c, choix); cm.href = l.cm; eb.href = l.sold; LG.replaceChildren(U.ligneLarge(l.large)); pv.textContent = x ? U.eur(x.p) : attend(c) ? 'Recherche du prix…' : 'Sans prix';
    note.textContent = [x?.t === 'ton prix' ? aide(c, choix) : x?.ven ? `${x.ven.reel ? 'Prix constaté : ' : 'Prix calculé : '}${x.ven.why}.${x.k < 1 ? ` Ici, ${U.pct(x.k)} de ${U.eur(U.cents(x.b))}, le prix Near Mint.` : ''}${x.ven.sur ? '' : ' À prendre avec prudence.'}` : x?.bou ? `${c.pc.n > 1 ? `Prix du milieu de ${c.pc.n} boutiques` : 'Prix demandé par une seule boutique'}, en ${U.CONDS[c.pc.e]}. Ce n'est pas un prix de vente constaté.${x.k < 1 ? ` Ici, ${U.pct(x.k)} de ${U.eur(x.b)} pour ton état.` : ''}${x.h ? ' Les boutiques ne sont pas d\'accord : il ne compte pas dans le total.' : ''}` : x?.k < 1 ? `Prix calculé : ${U.pct(x.k)} de ${U.eur(x.b)}, la cote Near Mint.` : x?.rep ? '' : x ? 'Cote Near Mint.' : attend(c) ? '' : 'Pas de cote française fiable pour cette version.', !x?.bou && !x?.ven && x?.b && q?.h ? 'Elle vient d\'une annonce isolée, bien au-dessus du marché : elle ne compte pas dans le total. Vérifie les ventes réussies, puis saisis ton prix.' : '', m > 0 && x && x.t !== 'ton prix' ? `Tu avais noté ${U.eur(m)} : ${x.p === m ? 'pareil' : U.eur(U.cents(Math.abs(x.p - m))) + (x.p > m ? ' de plus' : ' de moins')} aujourd'hui.` : '', r > 0 ? `Repère Cardmarket, ${c.pv ? 'toutes langues' : 'toutes langues et sans distinguer cette version'} : ${U.eur(r)}.` : ''].filter(Boolean).join(' '); };
  const id = 'clp' + Math.random().toString(36).slice(2, 7), pi = el('input', null, { id, inputMode: 'decimal', placeholder: 'Facultatif', autocomplete: 'off', value: col.m[c.k] > 0 ? String(col.m[c.k]).replace('.', ',') : '' }); pi.onchange = () => { const n = parseFloat(pi.value.replace(/[\s€]/g, '').replace(',', '.')); noter(c.k, n); garder(); voir(); chiffrer(); };
  const B = el('details', null, { className: 'clbou' }), BL = c.pc?.l || [], lien = u => /^https:\/\//.test(u) ? u : '#';
  if (BL.length) { const u = el('ul'); for (const [n, p, s, j, a, st] of BL) { const li = el('li'); li.append(el('a', n, { href: lien(a), target: '_blank', rel: 'noopener noreferrer' }), ` : ${U.eur(p)}, ${U.CONDS[s] || 'état non précisé'}, ${st ? 'en stock' : 'épuisée'}`); u.append(li); }
    B.append(el('summary', `${pl(BL.length, 'annonce')} en boutique, dès ${U.eur(Math.min(...BL.map(o => o[1])))}`), u, el('p', `Prix demandés, relevés le ${BL.map(o => o[3]).sort().at(-1).split('-').reverse().join('/')}.`, { className: 'mut' })); }
  // Les dernières ventes ne se chargent que si tu les ouvres
  const V = el('details', null, { className: 'clbou' }), z = el('div'); V.append(el('summary', 'Dernières ventes réussies'), z); V.ontoggle = () => { if (!V.open || z.childElementCount) return; z.append(el('p', 'Chargement…', { className: 'mut' }));
    U.ventes({ id: vente(c).i, detail: 1, tcg: c.id, ...specV(c), ...(vente(c).ri ? { mots: 'reimp' } : {}) }).then(r => z.replaceChildren(...U.venVue(r)), () => { z.replaceChildren(); V.open = false; V.firstChild.textContent = 'Dernières ventes : réessaie dans un moment'; }); };
  const X = [v, ...(c.img || c.ref ? [bt('Tourner la carte en 3D', 'clbas', () => SC.enMain(c))] : []), el('p', [c.s, detail(c)].filter(Boolean).join(', '), { className: 'mut' }), ...(c.o ? [el('p', mot(c.o), { className: 'mut' })] : []), el('p', avant ? 'État de ta carte' : 'Tu l\'as ? Choisis son état', { className: 'clq' }), g, ok, ...(avant ? [bt('Je ne l\'ai plus', 'clbas', () => { delete col.e[c.k]; garder(); d.close(); maj(c); })] : []), pv, note, V, ...(c.pc ? [B] : []), L, LG];
  const F = c.id && !c.perso && (cl === PIKA || c.pre) ? cartes().filter(x => x.id === c.id && !x.perso) : [];
  if (F.length > 1) { const s = el('select', null, { id: id + 'v' }); F.forEach(x => s.append(el('option', [mot(x.v) || 'Normale', x.bloc].join(', '), { value: x.k }))); s.value = c.k; s.onchange = () => { const x = F.find(x => x.k === s.value); d.close(); fiche(x); }; X.push(el('label', 'Voir une autre version', { htmlFor: id + 'v' }), s); }
  X.push(el('label', 'Mon prix, en euros', { htmlFor: id }), pi);
  if (c.perso) X.push(deuxFois('Supprimer cette carte ajoutée à la main', 'Confirmer : supprimer cette carte', () => { col.p = col.p.filter(p => p.k !== c.k); delete col.e[c.k]; delete col.m[c.k]; garder(); d.close(); dessiner(); }));
  voir(); d = fenetre(c.n, ...X); const lu = lireTout(c); if (lu) { if (pv.textContent === 'Sans prix') { pv.textContent = 'Recherche des ventes…'; note.textContent = ''; } lu.then(() => { if (d.isConnected) voir(); }); }
  // La bonne fiche Cardmarket se cherche une seule fois, à la première ouverture de la carte
  if (c.id && !(cote(c)?.f && fraiche(c))) U.coter(c.id, c.lang || 'fr', true).then(q => { if (q.panne) { if (!motif(c)) { c.cm ||= q.cm; c.ce ||= q.ce; } } else cotes[cle(c)] = q; garderCotes(); chiffrer(); if (d.isConnected) voir(); }).catch(() => {});
}
function ajouter() {
  if (cl !== PIKA) return ajouterCarte();
  const q = el('input', null, { type: 'search', placeholder: 'Série, numéro ou version', autocomplete: 'off' }); q.setAttribute('aria-label', 'Chercher dans le classeur'); const l = el('div', null, { className: 'clliste' }), T = cartes().map(c => ({ c, x: net([c.n, c.s, c.num, String(c.num || '').replace(/^[A-Z]*0+/, ''), c.v, mot(c.v), c.bloc].join(' ')) })); let d;
  const voir = () => { const m = net(q.value).split(' ').filter(Boolean), R = m.length ? T.filter(t => m.every(w => /^\d+$/.test(w) ? t.x.split(' ').includes(w) : t.x.includes(w))) : [];
    l.replaceChildren(...R.slice(0, 30).map(({ c }) => { const b = bt(null, 'clligne', () => { d.close(); fiche(c); }), w = el('span'); w.append(el('b', c.n), el('span', [c.s, detail(c)].filter(Boolean).join(', '))); b.append(visuel(c), w, el('em', etat(c) || '')); return b; }));
    if (m.length && !R.length) l.append(el('p', 'Rien de ce nom dans le classeur.', { className: 'mut' })); if (R.length > 30) l.append(el('p', `Et ${R.length - 30} autres. Précise ta recherche.`, { className: 'mut' })); };
  q.oninput = voir; d = fenetre('Ajouter une carte', q, l, ...scans(() => d.close()), bt('Elle n\'est pas dans la liste', 'clbas', () => { d.close(); ajouterCarte(); })); d.classList.add('haut'); q.focus();
}
// Scanner : en continu sur le téléphone, ou une seule photo. trouve : reçoit les cartes possibles
function scans(fermer, trouve) {
  const X = [], i = el('input', null, { type: 'file', accept: 'image/*', hidden: true }), s = el('p', '', { className: 'mut', role: 'status' }), g = el('div', null, { className: 'clscan' });
  if (U.direct) g.append(bt('Scanner des cartes', '', () => { fermer(); U.cible = cl; U.direct(); }));
  const p = bt(U.direct ? 'Photo d\'une carte' : 'Scanner une photo', '', () => i.click()); g.append(p); i.onchange = async () => { const f = i.files[0]; i.value = ''; if (!f) return; p.disabled = true; s.textContent = 'Lecture de la carte…';
    try { const r = await U.reconnaitre(f); if (!r.list.length) s.textContent = 'Carte non reconnue. Prends-la à plat et bien éclairée, ou tape son numéro.'; else { s.textContent = ''; if (trouve) trouve(r); else { fermer(); ajouterCarte(r); } } } catch { s.textContent = 'Cette photo n\'a pas pu être lue. Réessaie.'; } p.disabled = false; };
  X.push(g, i, s); return X;
}
// Ajouter n'importe quelle carte du catalogue français : par nom, numéro ou photo
function ajouterCarte(vu, fait = '') {
  const q = el('input', null, { type: 'search', placeholder: 'Numéro ou nom : 110/203, Lugia…', autocomplete: 'off' }), l = el('div', null, { className: 'clliste' }), st = el('p', fait, { className: 'mut', role: 'status' }); q.setAttribute('aria-label', 'Numéro ou nom de la carte'); let d, n = 0, t;
  const lignes = (L, lang) => l.replaceChildren(...L.slice(0, 40).map(h => { const b = bt(null, 'clligne', () => { d.close(); choisir(h, lang); }), w = el('span'); w.append(el('b', h.c.name), el('span', `${h.setName}, n° ${U.etiquette(h.c.localId, h.sid, h.off)}${lang === 'fr' ? '' : ', ' + lang.toUpperCase()}`)); b.append(visuel({ n: h.c.name, ref: h.c }), w); return b; }));
  const chercher = async () => { const me = ++n, v = q.value.trim(); if (v.length < 2) { l.replaceChildren(); st.textContent = ''; return; } st.textContent = 'Recherche…';
    try { const ix = await U.catalogue(); if (me !== n) return; const seul = /^((svp|mep)\s*)?[a-z]{0,5}\d+[a-z]?(\s*\/\s*[a-z]{0,5}\d+)?$/i.test(v) && !/^\d+$/.test(v), r = U.trouver(ix, seul ? '' : v, seul ? v.replace(/^(svp|mep)\s*/i, '') : ''), L = seul && /^(svp|mep)/i.test(v) ? r.list.filter(h => h.sid === v.slice(0, 3).toLowerCase()) : seul && r.relaxed ? [] : r.list;
      lignes(L, 'fr'); st.textContent = !L.length ? 'Aucune carte trouvée. Essaie le nom du Pokémon.' : r.relaxed ? 'Aucune carte avec ce numéro, voici les plus proches.' : L.length > 40 ? `${L.length} cartes, les 40 premières sont affichées. Ajoute le nom ou la série.` : r.fix ? `Recherche corrigée : « ${r.fix} ».` : ''; } catch { if (me === n) st.textContent = 'Le catalogue ne répond pas. Vérifie ta connexion.'; } };
  const montrer = r => { q.value = ''; n++; if (r.list.length === 1) { d.close(); choisir(r.list[0], r.lang); } else { lignes(r.list, r.lang); st.textContent = 'Laquelle est la tienne ?'; } };
  q.oninput = () => { clearTimeout(t); t = setTimeout(chercher, 250); }; if (vu?.list.length === 1) return choisir(vu.list[0], vu.lang);
  d = fenetre('Ajouter une carte', q, ...scans(() => d.close(), montrer), st, l, bt('Créer la carte à la main', 'clbas', () => { d.close(); creer(); })); d.classList.add('haut'); if (vu) montrer(vu); else q.focus();
}
function choisir(h, lang) {
  const z = pre.get(cl)?.s && lang === 'fr' ? cartes().find(c => c.pre && c.id === h.c.id) : null; if (z) return fiche(z);
  const v = el('select', null, { id: 'clver' }), e = el('select', null, { id: 'clet' }), a = el('input', null, { type: 'text', id: 'clau', placeholder: 'Stamp 20 ans, Cosmos…', maxLength: 40 }), za = el('div'); let d;
  for (const [k, t] of [['normal', 'Normale ou holo'], ['rev', 'Reverse'], ['ed1', 'Édition 1'], ['autre', 'Autre : stamp, motif holo…']]) v.append(el('option', t, { value: k })); za.append(el('label', 'Précise la version', { htmlFor: 'clau' }), a); za.hidden = true; v.onchange = () => { za.hidden = v.value !== 'autre'; if (!za.hidden) a.focus(); };
  e.append(el('option', 'Choisis son état', { value: '' })); for (const k in U.CONDS) e.append(el('option', U.CONDS[k], { value: k })); e.append(el('option', 'Je ne l\'ai pas encore', { value: 'non' }));
  const ok = bt('Ajouter au classeur', 'main', () => { if (!e.value) { e.focus(); er.textContent = 'Choisis son état.'; return; }
    const num = U.etiquette(h.c.localId, h.sid, h.off), sous = [h.setName, num, lang.toUpperCase()].join(', '); ranger([{ id: h.c.id, lang, image: h.c.image, localId: h.c.localId, num, nom: h.c.name, sous, carte: h.c.name + ', ' + sous, variant: v.value === 'rev' ? 'rev' : 'normal', ed: v.value === 'ed1' ? 'first' : '', extra: v.value === 'autre' ? a.value.trim() : '', etat: e.value }], cl);
    d.close(); tri = 'tout'; dessiner(); ajouterCarte(null, `${h.c.name} ${num} : ajoutée. Tu peux continuer.`); }), er = el('p', '', { className: 'bad', role: 'alert' });
  const im = visuel({ n: h.c.name, ref: h.c }, true); im.classList.add('grand'); d = fenetre(h.c.name, im, el('p', `${h.setName}, n° ${U.etiquette(h.c.localId, h.sid, h.off)}`, { className: 'mut' }), el('label', 'État', { htmlFor: 'clet' }), e, el('label', 'Version', { htmlFor: 'clver' }), v, za, er, ok, bt('Ce n\'est pas elle', 'clbas', () => { d.close(); ajouterCarte(); }));
}
async function reduire(f) { const b = await createImageBitmap(f), k = Math.min(1, 420 / b.width), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .78); }
function creer() {
  const pika = cl === PIKA, f = el('form', null, { className: 'clform' }), ch = (t, x) => { const w = el('label', t); w.append(x); f.append(w); return x; }, t = (v, p) => el('input', null, { type: 'text', value: v, placeholder: p, maxLength: 80 });
  const n = ch('Nom', t(pika ? cat.nom : '', '')), s = ch('Série', t('', 'Promo SM')), u = ch('Numéro', t('', 'SM109')), v = ch('Version', t('', 'Reverse, stamp King Jouet…')), z = el('select'); if (pika) { ch('Ranger dans', z); cat.sections.forEach(x => z.append(el('option', x.t, { value: x.id }))); if (cat.sections.some(x => x.id === 'excl')) z.value = 'excl'; }
  const e = ch('État', el('select')); e.append(el('option', 'Je ne l\'ai pas', { value: '' })); for (const k in U.CONDS) e.append(el('option', U.CONDS[k], { value: k })); e.value = 'NM'; const i = ch('Photo (facultatif)', el('input', null, { type: 'file', accept: 'image/*' })), er = el('p', '', { className: 'bad', role: 'alert' }), ok = el('button', 'Ajouter au classeur', { type: 'submit', className: 'main' }); f.append(er, ok); n.required = true; let d;
  f.onsubmit = async ev => { ev.preventDefault(); ok.disabled = true; er.textContent = ''; let img; try { if (i.files[0]) img = await reduire(i.files[0]); } catch { er.textContent = 'Cette photo est illisible. Essaie avec une autre.'; ok.disabled = false; return; }
    const c = { k: 'p' + Date.now().toString(36), n: n.value.trim(), s: s.value.trim(), num: u.value.trim(), v: v.value.trim(), sec: z.value || '', perso: 1 }; if (!pika) c.cl = cl; if (img) c.img = img; col.p.push(c); if (e.value) col.e[c.k] = e.value; const bon = garder(); d.close(); tri = 'tout'; dessiner(); if (bon) [...box.querySelectorAll('.clpoche')].find(b => b.dataset.k === c.k)?.scrollIntoView({ block: 'center' }); else defile.y = 0; };
  d = fenetre('Nouvelle carte', f);
}

// --- Ranger un lot scanné ---
const RANG = ['PO', 'PL', 'LP', 'GD', 'EX', 'NM'];
// L'emplacement du catalogue qui correspond à une carte scannée (français seulement)
function place(x) {
  if ((x.lang || 'fr') !== 'fr' || !x.id) return null; const L = cat.sections.flatMap(s => s.c.filter(c => c.id === x.id).map(c => ({ c, s: s.id }))); if (!L.length) return null; const v = r => L.find(({ c }) => r.test(c.v || ''))?.c;
  if (x.variant === 'rev') return v(/^Reverse/); if (x.variant === 'stamp') return /toys/i.test(x.stamp || '') ? v(/Toys/) : /play/i.test(x.stamp || '') ? v(/Play!/) : null; if (x.ed === 'first') return v(/^Édition 1$/);
  return L.find(({ c }) => c.pv === 1)?.c || v(/^(Normale|Illimitée|)$/) || null;
}
function dansPre(x, id) {
  if ((x.lang || 'fr') !== 'fr' || !x.id) return null; const L = cartesPre(id).flatMap(s => s.c).filter(c => c.id === x.id), dit = net(x.extra || (x.variant === 'stamp' ? x.stamp || '?' : '')).replace(/^(tampon|stamp|reverse|holo) /, '').replace(/pokeball/, 'poke ball').replace(/masterball/, 'master ball');
  if (x.extra || x.variant === 'stamp') return dit.length > 3 && L.find(c => net(c.v).includes(dit)) || null;
  return L.find(c => x.ed === 'first' ? c.v === 'Édition 1' : x.variant === 'rev' ? c.v === 'Reverse' : c.pv === 1) || null;
}
function ranger(l, cible) {
  const N = new Map(); let deja = 0;
  if (cible === 'auto' && l.some(x => !place(x) && !col.c.some(z => dansPre(x, z.id))) && !col.c.some(c => c.id === 'divers')) col.c.push({ id: 'divers', n: 'Divers' });
  for (const x of l) {
    let c = cible === 'auto' || cible === PIKA ? x.extra ? null : place(x) : dansPre(x, cible), id = c && cible === 'auto' ? PIKA : cible;
    if (cible === 'auto' && !c) { const z = col.c.find(z => dansPre(x, z.id)); c = z ? dansPre(x, z.id) : null; id = z ? z.id : 'divers'; }
    if (!c) {
      const b = (x.sous || x.carte.split(', ').slice(1).join(', ')).split(', '), num = x.num || x.localId || '', v = x.variant === 'rev' ? 'Reverse' : x.variant === 'stamp' ? 'Tampon ' + (x.stamp || '') : x.ed === 'first' ? 'Édition 1' : '', k = ('x-' + [id, x.lang || 'fr', x.id || net(x.carte), v, x.extra].filter(Boolean).join('-')).normalize('NFD').replace(/[^\w.-]+/g, '').slice(0, 60);
      c = col.p.find(p => p.k === k); if (!c) { c = { k, n: x.nom || x.carte.split(', ')[0], s: b[0] || '', num, v: [v, x.extra, x.lang && x.lang !== 'fr' ? x.lang.toUpperCase() : ''].filter(Boolean).join(', '), q: num, sec: 'autres', perso: 1 }; if (id !== PIKA) c.cl = id; if (x.id) { c.id = x.id; c.lang = x.lang || 'fr'; c.ref = { id: x.id, image: x.image, localId: x.localId || '' }; c.pv = x.variant === 'rev' ? 2 : x.variant === 'stamp' || x.ed === 'first' ? 0 : 1; } col.p.push(c); }
    }
    if (x.etat === 'non') { N.set(id, (N.get(id) || 0) + 1); continue; } const a = etat(c), e = U.CONDS[x.etat] ? x.etat : 'NM'; if (a) deja++; if (!a || RANG.indexOf(e) > RANG.indexOf(a)) col.e[c.k] = e; // un seul exemplaire par emplacement : le meilleur
    if (x.main && x.prix > 0) noter(c.k, x.prix); N.set(id, (N.get(id) || 0) + 1);
  }
  const ok = garder(), t = [...N].map(([id, n]) => `${n} dans ${nomDe(id)}`).join(', ');
  return ok ? `Rangé dans ta collection : ${t}.${deja ? ` ${deja > 1 ? `${deja} y étaient déjà` : '1 y était déjà'} : le meilleur état est gardé.` : ''}` : msg;
}
export async function proposer(l, outils, scan, dit) {
  await preparer(outils); await Promise.all(col.c.filter(c => c.pk).map(c => chargerPre(c.id))); const vise = U.cible; U.cible = ''; const s = el('select', null, { id: 'clvers' }), nn = el('input', null, { id: 'clneuf', maxLength: 40, autocomplete: 'off', placeholder: 'Dracaufeu, Mew…' }), er = el('p', '', { className: 'bad', role: 'alert' }), z = el('div'), zn = el('div'); let d;
  s.append(el('option', 'Au bon endroit, sinon dans Divers', { value: 'auto' }), ...classeurs().map(c => el('option', c.n, { value: c.id }))); if (!col.c.some(c => c.id === 'divers')) s.append(el('option', 'Divers', { value: 'divers' })); s.append(el('option', 'Nouveau classeur', { value: NEUF }));
  zn.hidden = true; zn.append(el('label', 'Nom du classeur', { htmlFor: 'clneuf' }), nn); s.onchange = () => { zn.hidden = s.value !== NEUF; if (!zn.hidden) nn.focus(); }; z.append(el('label', 'Classeur', { htmlFor: 'clvers' }), s, zn, el('p', 'Le scan ne voit pas si une carte est reverse ou stampée. Dans le classeur, touche la carte pour changer sa version.', { className: 'mut' }));
  const ok = bt(scan ? 'Continuer' : 'Ajouter à la collection', 'main', () => {
    if (scan && !coche.checked) return d.close(); let cible = s.value;
    if (cible === NEUF) { const n = nn.value.trim(); if (!n) { er.textContent = 'Donne un nom à ce classeur.'; nn.focus(); return; } const a = classeurs().find(c => net(c.n) === net(n)); if (a) cible = a.id; else { cible = 'c' + Date.now().toString(36); col.c.push({ id: cible, n }); } }
    else if (cible === 'divers' && !col.c.some(c => c.id === 'divers')) col.c.push({ id: 'divers', n: 'Divers' });
    const t = ranger(l, cible); d.close(); dit(t); if (vise) { cl = cible === 'auto' ? cl : cible; msg = t; document.getElementById('t-col').click(); } });
  const coche = el('input', null, { type: 'checkbox', id: 'clcoche' }), lab = el('label', null, { className: 'clcase', htmlFor: 'clcoche' }); lab.append(coche, 'Ajouter à la collection'); coche.onchange = () => { z.hidden = !coche.checked; }; z.hidden = scan; if (vise && classeurs().some(c => c.id === vise)) { s.value = vise; coche.checked = true; z.hidden = false; }
  d = fenetre(scan ? pl(l.length, 'carte') + (l.length > 1 ? ' scannées' : ' scannée') : 'Ajouter mon lot', ...(scan ? [lab] : []), z, er, ok);
}

// --- Ce qui arrive d'un autre appareil est vérifié champ par champ ---
const decoder = t => nettoyer(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))));
function nettoyer(o) {
  const e = {}, m = {}, j = {}, x = v => String(v || '').slice(0, 80), K = /^[\w.~-]{1,64}$/, liste = a => (Array.isArray(a) ? a : []).slice(0, 5000);
  for (const k in o.e) if (K.test(k) && typeof o.e[k] === 'string' && Object.hasOwn(U.CONDS, o.e[k])) e[k] = o.e[k]; for (const k in o.m || {}) if (K.test(k) && +o.m[k] > 0) { m[k] = U.cents(+o.m[k]); if (/^\d{4}-\d\d-\d\d$/.test(o.d?.[k])) j[k] = o.d[k]; }
  const c = liste(o.c).filter(c => c && /^[a-z0-9]{1,20}$/.test(c.id) && c.id !== PIKA).map(c => { const y = { id: c.id, n: x(c.n) || 'Classeur' }; if (c.pk) y.pk = x(c.pk); return y; }), I = new Set(c.map(c => c.id));
  const p = liste(o.p).filter(c => c && typeof c.k === 'string' && /^[px]/.test(c.k) && K.test(c.k)).map(c => { const y = { k: c.k, n: x(c.n) || cat.nom, s: x(c.s), num: x(c.num), v: x(c.v), sec: x(c.sec), perso: 1 }; if (c.q) y.q = x(c.q); if (typeof c.img === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(c.img)) y.img = c.img; if (I.has(c.cl)) y.cl = c.cl; if (typeof c.id === 'string' && /^[\w.-]{1,40}$/.test(c.id)) { y.id = c.id; y.lang = /^[a-z-]{2,5}$/i.test(c.lang) ? c.lang : 'fr'; y.pv = [1, 2].includes(c.pv) ? c.pv : 0; const im = c.ref?.image; y.ref = { id: c.id, localId: x(c.ref?.localId) }; if (typeof im === 'string' && im.startsWith('https://assets.tcgdex.net/')) y.ref.image = im.slice(0, 200); } return y; });
  // Cartes gradées et objets scellés
  const R = (i) => typeof i === 'string' && /^[\w.-]{1,40}$/.test(i), photo = v => typeof v === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v), num = (v, a, b) => +v >= a && +v <= b ? +v : 0;
  const O = liste(o.o).filter(c => c && typeof c.k === 'string' && /^[gs]\w{1,40}$/.test(c.k)).map(c => { const y = { k: c.k, n: x(c.n) || 'Sans nom' }, g = c.k[0] === 'g'; for (const k of ['s', 'num', 'v']) if (c[k]) y[k] = x(c[k]); if (num(c.a, .01, 1e7)) y.a = U.cents(+c.a); if (photo(c.img)) { y.img = c.img; if (num(c.r, .4, 2)) y.r = +c.r; if (Array.isArray(c.cq) && c.cq.length === 8 && c.cq.every(v => typeof v === 'number' && v >= 0 && v <= 1)) y.cq = c.cq; }
    if (g) { y.so = SC.societe(c.so); y.no = SC.NOTES.includes(c.no) ? c.no : '1'; if (typeof c.ce === 'string' && /^[\w-]{1,16}$/.test(c.ce)) y.ce = c.ce; if (typeof c.ver === 'string' && /^[\w-]{1,40}$/.test(c.ver)) y.ver = c.ver; if (R(c.id)) { y.id = c.id; const im = c.ref?.image; y.ref = { id: c.id, localId: x(c.ref?.localId) }; if (typeof im === 'string' && im.startsWith('https://assets.tcgdex.net/')) y.ref.image = im.slice(0, 200); } }
    else { y.t = Object.hasOwn(SC.GENRES, c.t) ? c.t : 'autre'; y.q = Math.round(num(c.q, 1, 999)) || 1; y.e = Object.hasOwn(SC.ETATS, c.e) ? c.e : 'neuf'; if (typeof c.vp === 'string' && /^(\/photos\/sc-\d+\.webp|[0-9a-f]\/[0-9a-f]{2}\/[\w%.()!&+,-]{3,220})$/.test(c.vp)) y.vp = c.vp; if (typeof c.nt === 'string' && c.nt.trim()) y.nt = c.nt.slice(0, 160); if (R(c.ref?.id)) { const im = c.ref.image; y.ref = { id: c.ref.id, localId: x(c.ref.localId) }; if (typeof im === 'string' && im.startsWith('https://assets.tcgdex.net/')) y.ref.image = im.slice(0, 200); } if (Number.isInteger(c.i) && Math.abs(c.i) < 1e9 && c.i) y.i = c.i; const b = (Array.isArray(c.b) ? c.b : []).slice(0, 12).filter(a => Array.isArray(a) && typeof a[0] === 'string' && num(a[1], 1, 99)).map(a => [x(a[0]), Math.round(+a[1])]); if (b.length) y.b = b; const df = (Array.isArray(c.df) ? c.df : []).slice(0, 12).filter(a => a && /^[argdhb]$/.test(a.f)).map(a => ({ f: a.f, u: num(a.u, 0, 1), v: num(a.v, 0, 1), t: String(a.t || 'Défaut').slice(0, 60), ...(photo(a.img) ? { img: a.img } : {}) })); if (df.length) y.df = df; } if (y.k[0] === 'g') { const m3 = (Array.isArray(c.m3) ? c.m3 : []).filter(photo).slice(0, 2); if (m3.length) { y.m3 = m3; const hd = (Array.isArray(c.hd) ? c.hd : []).slice(0, 2).map(i => /^[0-9a-f]{32}$/.test(i) ? i : ''); if (hd.some(Boolean)) y.hd = hd; } } return y; });
  return { e, m, d: j, c, p, o: O, ...(o.t ? { t: 1 } : {}) };
}
function recevoir(t) {
  let r; try { r = decoder(t); } catch { fenetre('Lien illisible', el('p', 'Le lien est incomplet. Recopie-le en entier depuis l\'autre appareil.')); return; }
  const n = Object.keys(r.e).length; let d; d = fenetre('Recevoir une collection', el('p', `Ce lien contient ${pl(n, 'carte')} avec ${n > 1 ? 'leur' : 'son'} état. Elles s'ajoutent aux tiennes. Si une carte est des deux côtés, c'est l'état du lien qui est gardé.`), bt('Ajouter à ma collection', 'main', () => { Object.assign(col.e, r.e); Object.assign(col.m, r.m); Object.assign(col.d, r.d); for (const c of r.c) if (!col.c.some(p => p.id === c.id)) col.c.push(c); for (const c of r.p) if (!col.p.some(p => p.k === c.k)) col.p.push(c); for (const c of r.o) if (!col.o.some(p => p.k === c.k)) col.o.push(c); if (garder()) msg = 'Collection reçue.'; d.close(); dessiner(); defile.y = 0; }));
}
