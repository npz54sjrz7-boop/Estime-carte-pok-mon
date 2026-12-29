import { lien, codeNet, codeVu } from './memoire.mjs';
// Classeurs numériques : les cartes à trouver en gris, celles que tu as en couleur avec leur état et leur prix.
const EN_LIGNE = 'https://estime-carte-pok-mon.vercel.app', PIKA = 'pikachu', NEUF = 'nouveau';
let U, box, cat, tri = 'tout', msg = '', cl = PIKA, col, cotes, chiffres = new Map(), tete = null;
const vide = () => ({ e: {}, p: [], c: [], m: {}, r: false });
// s : partage avec l'autre appareil (code, version et dernière copie commune), e : état par emplacement, p : cartes ajoutées, c : autres classeurs, m : prix saisis, r : repères Cardmarket affichés
function lire() { const c = U.lire(); if (!c || typeof c.e !== 'object' || !c.e || !Array.isArray(c.p)) return vide(); return { ...vide(), ...c, c: Array.isArray(c.c) ? c.c : [], m: c.m && typeof c.m === 'object' ? c.m : {} }; }
function lireCotes() { try { return JSON.parse(localStorage.getItem('pk-cotes')) || {}; } catch { return {}; } }
const garderCotes = () => { try { localStorage.setItem('pk-cotes', JSON.stringify(cotes)); } catch {} };
function garder() { const ok = U.garder(col); if (ok) { MEM?.bientot(); navigator.storage?.persist?.().catch(() => {}); return true; } msg = 'Plus de place sur cet appareil : ce changement ne sera pas gardé. Retire une photo de carte ajoutée.'; return false; }
const el = (...a) => U.el(...a), bt = (t, c, f) => { const b = el('button', t, { type: 'button', className: c || '' }); b.onclick = f; return b; }, pl = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;
const net = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/δ/g, 'delta').replace(/☆/g, 'star').replace(/[^a-z0-9]+/g, ' ').trim();
const chez = (p, id) => (p.cl || PIKA) === id, classeurs = () => [{ id: PIKA, n: cat.nom }, ...col.c], nomDe = id => classeurs().find(c => c.id === id)?.n || cat.nom;
function sections() {
  const P = col.p.filter(p => chez(p, cl));
  if (cl === PIKA) { const L = cat.sections.map(s => ({ ...s, c: [...s.c, ...P.filter(p => p.sec === s.id)] })), a = P.filter(p => !cat.sections.some(s => s.id === p.sec)), x = (cat.retires || []).filter(c => col.e[c.k]); if (a.length) L.push({ id: 'autres', t: 'Autres cartes', c: a }); if (x.length) L.push({ id: 'retires', t: 'Retirées du catalogue', c: x }); return L; }
  const g = new Map(); for (const p of P) { const t = p.s || 'Autres cartes'; if (!g.has(t)) g.set(t, []); g.get(t).push(p); } return [...g].map(([t, c], i) => ({ id: 's' + i, t, c }));
}
const cartes = () => sections().flatMap(s => s.c.map(c => ({ ...c, bloc: s.t })));
// Une carte n'est à toi qu'avec un état validé
const etat = c => U.CONDS[col.e[c.k]] ? col.e[c.k] : null, basse = c => etat(c) && etat(c) !== 'NM';
const detail = c => [c.num && 'n° ' + c.num, c.v].filter(Boolean).join(', ');

// --- Prix : cote française Near Mint, puis coefficient de l'état. Une carte manquante compte au prix Near Mint. ---
const cle = c => (c.lang && c.lang !== 'fr' ? c.lang + '/' : '') + c.id, cote = c => c.id ? cotes[cle(c)] : null, aCoter = c => !!(c.id && c.pv);
function prix(c, e = etat(c)) {
  const m = col.m[c.k], q = cote(c), v = c.pc;
  // D'abord les ventes réussies. Peu nombreuses, elles passent après une cote Near Mint fiable.
  const w = vente(c); const s = w && U.prixVentes({ prix: w.p, nb: w.n, vieux: w.x, dernieres: w.l, gradees: w.g }, U.CONDS[e] ? e : 'NM', c.id);
  // Le prix que tu as noté sert de départ : dès qu'il y a assez de ventes réussies, ce sont elles qui comptent
  if (m > 0 && !(s && (s.sur || w.n >= 3 && !w.x))) return { p: m, t: 'ton prix' };
  if (s && (m > 0 || s.sur || !(c.pv === 1 && q?.b > 0 && !q.h) || q.b > 2 * s.base)) return { p: U.cents(s.mid), k: s.k, b: s.base, ven: s, t: s.reel ? 'ventes' : s.sur ? 'd\'après ventes' : 'ventes, à affiner' };
  // Prix relevé en boutique : seulement sans cote française. Il baisse si ta carte est en moins bon état, il ne monte jamais.
  if (v && !(c.pv === 1 && q?.b > 0)) { const k = !e ? 1 : Math.min(1, U.coef(e) / U.coef(v.e)); return { p: U.cents(v.p * k), k, b: v.p, h: v.x, bou: 1, t: v.x ? 'à vérifier' : 'boutique' }; }
  if (!q || !c.pv) return null;
  if (c.pv === 1 && q.b > 0) { const k = !e || e === 'NM' ? 1 : U.coef(e); return { p: U.cents(q.b * k), k, b: q.b, h: q.h, t: q.h ? 'à vérifier' : k < 1 ? U.pct(k) : '' }; }
  const r = c.pv === 2 ? q.rr : q.r; return col.r && r > 0 ? { p: r, t: 'repère', rep: 1 } : null;
}
// --- Ventes réussies (CollectValue) : tout le classeur Pikachu d'un coup, le reste carte par carte, relu chaque jour ---
let ven = null, venFile = false, venStop = false;
const JOUR = 82800000, lireVen = () => { try { const v = JSON.parse(localStorage.getItem('pk-ventes')); return v?.c ? v : null; } catch { return null; } };
const garderVen = () => { try { localStorage.setItem('pk-ventes', JSON.stringify(ven)); } catch {} };
const numV = t => { const f = x => (x || '').replace(/(^|\D)0+(?=\d)/g, '$1'), [a, b] = String(t || '').toUpperCase().replace(/\s/g, '').split('/'), n = f(a.replace(/^(SVP|MEP)/, '')); return [n, /^[A-Z]/.test(n) ? '' : f(b)]; }, colle = t => net(t).replace(/ /g, '');
// Nom de la version chez CollectValue : '' pour la version de base, null si elle n'y est pas séparée
// cv : version précisée dans le catalogue, mo : mot à trouver dans le titre de la vente (Winner, 20 ans…)
const versionV = c => c.cv != null ? c.cv : c.pv === 1 ? '' : /^Reverse$/.test(c.v || '') ? 'reverse' : c.v === 'Édition 1' ? '1st-edition' : null;
function ligneV(c) {
  if (!ven?.t || !c.id || !/pikachu/i.test(c.n)) return null; const sid = colle(c.id.slice(0, c.id.lastIndexOf('-'))).replace(/(tg|gg)$/, ''), [a, b] = numV(c.q || c.num), n = colle(c.n);
  const L = ven.t.filter(x => { const [d, e] = numV(x[2]); return d === a && (!b || !e || b === e) && colle(x[3]).endsWith(sid); }); if (L.length < 2) return L[0] || null; const P = L.filter(x => colle(x[1]) === n); return P.length === 1 ? P[0] : null;
}
const cleV = c => cle(c) + '|' + versionV(c) + (c.mo ? '|' + c.mo : ''), specV = c => ({ ...(versionV(c) ? { version: versionV(c) } : {}), ...(c.mo ? { mots: c.mo } : {}) }), frV = c => c.id && (c.lang || 'fr') === 'fr' && versionV(c) !== null;
function vente(c) {
  if (!ven || !frV(c)) return null; const y = ven.c[cleV(c)]; if (y && Date.now() - y.d < 10 * JOUR) return y;
  if (!versionV(c) && !c.mo) { const x = ligneV(c); if (x) return { i: x[0], p: x[4], n: x[5], u: x[6] }; } return null;
}
// Le détail par état ne se demande que s'il change vraiment le prix : tes cartes et celles qui valent plus de 15 €
const aLire = c => { if (!frV(c)) return 0; const y = ven.c[cleV(c)], g = etat(c), l = ligneV(c), v = versionV(c) || c.mo; if (y && Date.now() - y.d < (g ? JOUR : 7 * JOUR)) return 0; const base = l ? l[4] : 0; if (v) return l && (g || base >= 15 || !y) ? g ? 2 : 1.5 : c.perso && !l ? 2 : 0; return l ? base >= 15 || g && base >= 5 ? g ? 3 : 1 : 0 : c.perso ? 2 : 0; };
async function lireVente(c) {
  const l = ligneV(c), r = await U.ventes(l ? { id: l[0], detail: 1, ...specV(c) } : { carte: c.n, num: c.q || c.num || '', ext: c.s || '', sid: c.id.slice(0, c.id.lastIndexOf('-')), detail: 1, ...specV(c) });
  ven.c[cleV(c)] = r.trouve ? { i: r.id, p: r.prix || 0, n: r.nb || 0, u: r.page || '', x: r.vieux ? 1 : 0, l: (r.dernieres || []).map(y => [y[0], y[1], '', '', '', y[5]]), g: r.gradees || [], d: Date.now() } : { p: 0, n: 0, d: Date.now() }; garderVen(); chiffrer();
}
// La carte que tu regardes passe devant toutes les autres
const lireTout = c => { if (ven?.t && !venStop && frV(c) && !(ven.c[cleV(c)]?.d > Date.now() - JOUR)) return lireVente(c).catch(() => {}); };
async function pomperVentes() {
  if (venFile || venStop) return; venFile = true;
  try {
    ven ??= lireVen() || { c: {}, d: 0 };
    if (Date.now() - ven.d > JOUR) { const r = await U.ventes({ tout: 'Pikachu' }); if (r.cartes?.length) { ven.t = r.cartes; ven.d = Date.now(); garderVen(); chiffrer(); } }
    for (;;) {
      if (!visible()) break;
      const c = cartes().map(c => [aLire(c), c]).filter(x => x[0]).sort((a, b) => b[0] - a[0])[0]?.[1]; if (!c) break;
      await lireVente(c);
      await new Promise(f => setTimeout(f, 3500));
    }
  } catch { venStop = true; setTimeout(() => { venStop = false; if (visible()) pomperVentes(); }, 90000); }
  venFile = false;
}
const attend = c => aCoter(c) && !(vente(c)?.p > 0) && !c.pc && !cote(c) && !(col.m[c.k] > 0);
function ecrirePrix(c, s) { const x = prix(c); s.className = 'clprix' + (x ? '' : ' sans'); s.textContent = x ? U.eur(x.p) + (x.t ? ` (${x.t})` : '') : attend(c) && !panne ? '…' : 'Sans prix'; }
function chiffrer() {
  if (!tete) return; const T = cartes(), S = { a: [0, 0], m: [0, 0] }; let att = 0, rep = 0, dou = 0;
  for (const c of T) { const x = prix(c), g = etat(c) ? S.a : S.m; if (x?.h) dou++; else if (x) g[0] += x.p; else g[1]++; if (attend(c)) att++; if (x?.rep) rep++; const s = chiffres.get(c.k); if (s) ecrirePrix(c, s); }
  tete.a.textContent = U.eur(U.cents(S.a[0])); tete.an.textContent = S.a[1] ? `${S.a[1]} sans prix` : ''; tete.m.textContent = U.eur(U.cents(S.m[0])); tete.mn.textContent = S.m[1] ? `${S.m[1]} sans prix` : '';
  tete.i.textContent = att ? panne ? 'Les cotes ne répondent pas pour le moment. Rouvre l\'onglet plus tard.' : `Recherche des cotes : encore ${pl(att, 'carte')}.` : col.r ? `${pl(rep, 'carte')} au repère Cardmarket, toutes langues et tous états.` : 'Prix des ventes réussies en priorité, sinon cote Near Mint ou prix boutique, ajustés selon l\'état.';
  if (dou && !att) tete.i.textContent += ` ${dou} prix à vérifier, hors total.`;
}
// Les cotes de toutes les cartes se relisent une fois par jour, quand le classeur est à l'écran, celles que tu as d'abord
const fraiche = c => new Date(cote(c)?.d || 0).toDateString() === new Date().toDateString();
let actifs = 0, panne = false, rates = 0, minuteur = 0;
const enCours = new Set(), visible = () => box && !box.hidden && !document.hidden;
function pomper() {
  if (!visible() || panne) return;
  const T = cartes().filter(c => aCoter(c) && !fraiche(c) && !enCours.has(cle(c))).sort((a, b) => !!etat(b) - !!etat(a) || !!cote(a) - !!cote(b));
  while (actifs < 4 && T.length) {
    const c = T.shift(), k = cle(c); if (enCours.has(k)) continue; enCours.add(k); actifs++;
    U.coter(c.id, c.lang || 'fr').then(q => { cotes[k] = { ...q, ...(cotes[k]?.f ? { cm: cotes[k].cm, f: 1 } : {}) }; rates = 0; }, e => { if (/404/.test(e.message)) cotes[k] = { b: 0, r: 0, rr: 0, d: Date.now() }; else if (++rates > 5) panne = true; })
      .finally(() => { actifs--; setTimeout(() => enCours.delete(k), cotes[k] ? 0 : 6000); minuteur ||= setTimeout(() => { minuteur = 0; garderCotes(); chiffrer(); }, 500); pomper(); });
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
async function preparer(outils) { U = outils; col = lire();
  // Anciennes cartes ouvertes sans état choisi : elles repassent en gris
  const q = Object.keys(col.e).filter(k => !U.CONDS[col.e[k]]); if (q.length) { q.forEach(k => delete col.e[k]); if (garder()) msg = `${pl(q.length, 'carte')} sans état ${q.length > 1 ? 'sont repassées' : 'est repassée'} en gris.`; }
  relier(); cotes ??= lireCotes(); cat ??= await catalogue(); }
// --- Mémoire commune au Mac et au téléphone ---
let MEM = null, aRevoir = false; const WEB = !!document.documentElement.dataset.web;
function relier() {
  MEM ??= lien({ lire: () => col, nettoyer, visible, dire: direPartage, poser(R, s) {
    if (R) { col.e = R.e; col.m = R.m; col.p = R.p; col.c = R.c; if (!classeurs().some(c => c.id === cl)) cl = PIKA; }
    col.s = s; U.garder(col); if (R) revoir(); } });
}
// L'écran ne change pas sous une fiche ouverte : il se met à jour à sa fermeture
function revoir() { if (!box || box.hidden || !tete) return; if (document.querySelector('dialog.cldlg[open]')) { aRevoir = true; return; } aRevoir = false; const y = scrollY; dessiner(); scrollTo(0, y); }
const etatPartage = () => MEM.etat === 'erreur' ? MEM.erreur : MEM.etat === 'cours' && !MEM.quand ? 'Mise à jour avec ton autre appareil…' : MEM.quand ? `Collection partagée, à jour à ${new Date(MEM.quand).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : 'Collection partagée';
function direPartage() { document.querySelectorAll('.clpart').forEach(p => { p.textContent = etatPartage(); p.classList.toggle('bad', MEM.etat === 'erreur'); }); }
function partager() {
  const st = el('p', '', { className: 'mut clpart', role: 'status' }), er = el('p', '', { className: 'bad', role: 'alert' }); let d;
  const lancer = async (b, code) => {
    b.disabled = true; er.textContent = ''; const n = b.textContent; b.textContent = 'Un instant…'; col.s = { code }; await MEM.synchro();
    if (MEM.etat === 'erreur') { delete col.s; U.garder(col); er.textContent = MEM.erreur.startsWith('Pas de') ? 'Pas de connexion. Réessaie dans un moment.' : MEM.erreur; b.disabled = false; b.textContent = n; return; }
    d.close(); dessiner(); partager();
  };
  if (col.s?.code) {
    const X = WEB ? [el('p', 'Ce téléphone est relié à ton Mac. Ce que tu changes sur l\'un arrive sur l\'autre.')]
      : [el('p', 'Sur ton téléphone : ouvre l\'appli, onglet Collection, touche « Relier à mon Mac », puis entre ce code. Une seule fois suffit.'), el('strong', codeVu(col.s.code), { className: 'clcode' }),
        bt('Copier le code', 'main', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(codeVu(col.s.code)); b.textContent = 'Code copié'; } catch { b.textContent = 'Copie impossible : recopie-le'; } }), el('p', 'Garde ce code pour toi : il donne accès à ta collection.', { className: 'mut' })];
    d = fenetre('Collection partagée', ...X, st, bt('Mettre à jour maintenant', '', () => MEM.synchro()), deuxFois('Ne plus partager sur cet appareil', 'Confirmer : ta collection reste ici, sans se mettre à jour', () => { delete col.s; U.garder(col); d.close(); dessiner(); })); direPartage(); return;
  }
  if (!WEB) { const b = bt('Activer le partage', 'main', async () => { let c; b.disabled = true; b.textContent = 'Un instant…'; try { const r = await fetch('/partage'); c = r.ok && (await r.json()).code; } catch {} b.textContent = 'Activer le partage'; if (!c) { b.disabled = false; er.textContent = 'Relance l\'application, puis réessaie.'; return; } lancer(b, c); });
    d = fenetre('Partager avec mon téléphone', el('p', 'Ta collection, tes classeurs, tes prix notés et tes photos ajoutées seront gardés dans une mémoire en ligne privée, protégée par un code. Tes deux appareils s\'y mettent à jour tout seuls.'), er, b); return; }
  const i = el('input', null, { type: 'text', id: 'clcode', placeholder: 'XXXX-XXXX-XXXX-XXXX', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, maxLength: 30 }), f = el('form', null, { className: 'clform' }), ok = el('button', 'Relier', { type: 'submit', className: 'main' }), l = el('label', 'Code affiché sur ton Mac'); l.append(i); f.append(l, er, ok);
  f.onsubmit = e => { e.preventDefault(); const c = codeNet(i.value); if (c.length !== 16) { er.textContent = 'Le code a 16 lettres et chiffres.'; i.focus(); return; } lancer(ok, c); };
  const n = Object.keys(col.e).length; d = fenetre('Relier à mon Mac', el('p', 'Sur ton Mac, ouvre l\'onglet Collection et touche « Partager avec mon téléphone ». Un code s\'affiche.'), ...(n ? [el('p', `${pl(n, 'carte')} déjà sur ce téléphone : elles s'ajoutent à celles du Mac. Si l'état d'une carte est différent, celui du Mac est gardé.`, { className: 'mut' })] : []), f); i.focus();
}
export async function monter(b, outils) {
  box = b; await preparer(outils); if (!classeurs().some(c => c.id === cl)) cl = PIKA; panne = false; rates = 0; dessiner(); MEM.synchro();
  const h = /^#col=([\w-]+)$/.exec(location.hash); if (h) { history.replaceState(null, '', location.pathname); recevoir(h[1]); }
}

function dessiner() {
  const T = cartes(), n = T.filter(etat).length, b = T.filter(basse).length, F = { tout: () => true, manque: c => !etat(c), mieux: basse }; chiffres = new Map();
  const t = el('section', null, { className: 'cltete' }), g = el('div', null, { className: 'clchiffre' }), bar = el('div', null, { className: 'clbar' }), i = el('i'); i.style.width = (T.length ? 100 * n / T.length : 0) + '%'; bar.append(i);
  g.append(el('strong', String(n)), el('span', `sur ${pl(T.length, 'carte')}`)); const f = el('div', null, { className: 'clfiltre', role: 'group' }); f.setAttribute('aria-label', 'Cartes affichées');
  for (const [k, nom, q] of [['tout', 'Toutes', T.length], ['manque', 'Manquantes', T.length - n], ['mieux', 'À améliorer', b]]) { const x = bt(null, '', () => { tri = k; dessiner(); }); x.append(el('span', nom), el('b', String(q))); x.setAttribute('aria-pressed', tri === k); f.append(x); }
  const v = el('div', null, { className: 'clvals' }); tete = { i: el('p', '', { className: 'clinfo', role: 'status' }) };
  for (const [k, nom] of [['a', 'Ma collection'], ['m', 'Ce qui me manque']]) { const d = el('div'); d.append(el('span', nom), tete[k] = el('strong'), tete[k + 'n'] = el('small')); v.append(d); }
  if (col.c.length) { const s = el('select', null, { className: 'clchoix' }); s.setAttribute('aria-label', 'Classeur affiché'); classeurs().forEach(c => s.append(el('option', 'Classeur ' + c.n, { value: c.id }))); s.value = cl; s.onchange = () => { cl = s.value; tri = 'tout'; dessiner(); }; t.append(s); } else t.append(el('h2', 'Classeur ' + cat.nom));
  t.append(g, bar, v, tete.i, f, bt('Ajouter une carte', 'main', ajouter), bt(col.r ? 'Retirer les repères Cardmarket' : 'Compléter avec les repères Cardmarket', 'clrep', () => { col.r = !col.r; garder(); dessiner(); }));
  if (col.s?.code) { const b = bt(etatPartage(), 'clrep clpart' + (MEM.etat === 'erreur' ? ' bad' : ''), partager); t.append(b); } else t.append(bt(WEB ? 'Relier à mon Mac' : 'Partager avec mon téléphone', 'clrep', partager));
  const m = el('p', msg, { className: 'clmsg', role: 'status' }); m.hidden = !msg; msg = '';
  const P = [t, m], S = sections().map(s => ({ ...s, vis: s.c.filter(F[tri]) })).filter(s => s.vis.length);
  if (S.length > 1) { const a = el('select', null, { className: 'claller' }); a.setAttribute('aria-label', 'Aller à un bloc'); a.append(el('option', cl === PIKA ? 'Aller à un bloc…' : 'Aller à une série…', { value: '' })); S.forEach(s => a.append(el('option', s.t, { value: s.id }))); a.onchange = () => { document.getElementById('cl-' + a.value)?.scrollIntoView({ block: 'start' }); a.value = ''; }; P.push(a); }
  for (const s of S) { const z = el('section', null, { className: 'clbloc', id: 'cl-' + s.id }), h = el('h3'), g2 = el('div', null, { className: 'clgrille' }); h.append(el('span', s.t), el('small', `${s.c.filter(etat).length} sur ${s.c.length}`)); s.vis.forEach(c => g2.append(poche(c))); z.append(h, g2); P.push(z); }
  if (!S.length) P.push(el('p', !T.length ? 'Ce classeur est vide. Scanne des cartes, puis coche « Ajouter à la collection » à la fin.' : tri === 'mieux' ? 'Aucune carte à améliorer. Ici s\'affichent celles que tu as en dessous de Near Mint.' : 'Ton classeur est complet.', { className: 'clvide' }));
  if (cl !== PIKA) P.push(deuxFois('Supprimer ce classeur', 'Confirmer : supprimer ce classeur et ses cartes', () => { for (const p of col.p.filter(p => chez(p, cl))) { delete col.e[p.k]; delete col.m[p.k]; } col.p = col.p.filter(p => !chez(p, cl)); col.c = col.c.filter(c => c.id !== cl); cl = PIKA; garder(); dessiner(); scrollTo(0, 0); }));
  ven ??= lireVen(); box.replaceChildren(...P); chiffrer(); pomper(); pomperVentes();
}
const deuxFois = (t, sur, f) => bt(t, 'clbas', e => { const b = e.currentTarget; if (b.dataset.sur) return f(); b.dataset.sur = 1; b.textContent = sur; });
function visuel(c, grand) {
  const w = el('span', null, { className: 'climg' }), rien = () => w.replaceChildren(el('span', c.n, { className: 'clsans' })); if (!c.img && !c.ref) { rien(); return w; }
  const i = el('img', null, { alt: '', loading: grand ? 'eager' : 'lazy', decoding: 'async', referrerPolicy: 'no-referrer' }); w.append(i);
  if (c.fx) w.append(el('span', null, { className: 'clfx fx-' + c.fx })); if (c.b) w.append(el('span', c.b, { className: 'cletiq' }));
  if (c.img) { i.onerror = () => { if (grand && i.src !== c.img) i.src = c.img; else rien(); }; i.src = grand ? c.img.replace('/low.webp', '/high.webp') : c.img; } else U.showImg(i, c.ref, !!grand, rien); return w;
}
function poche(c) {
  const e = etat(c), b = bt(null, 'clpoche' + (e ? '' : ' manque') + (basse(c) ? ' mieux' : ''), () => fiche(c)); b.dataset.k = c.k; const v = visuel(c); if (e) v.append(el('em', e));
  const l = el('span', null, { className: 'cllegende' }), p = el('span'); ecrirePrix(c, p); chiffres.set(c.k, p); l.append(el('b', cl === PIKA ? c.s || 'Série inconnue' : c.n), el('span', detail(c) || c.n), p); b.append(v, l);
  b.setAttribute('aria-label', `${c.n}, ${c.s || ''}, ${detail(c)}. ${e ? U.CONDS[e] : 'Manquante'}`); return b;
}
function fenetre(titre, ...x) {
  const d = el('dialog', null, { className: 'cldlg' }), h = el('div', null, { className: 'cldh' }), f = bt('Fermer', 'small', () => d.close()); h.append(el('h2', titre), f); d.append(h, ...x); d.setAttribute('aria-label', titre);
  d.onclose = () => { d.remove(); if (aRevoir) revoir(); }; d.onclick = e => { if (e.target === d) d.close(); }; document.body.append(d); d.showModal(); return d;
}
function maj(c) { const y = scrollY; dessiner(); scrollTo(0, y); [...box.querySelectorAll('.clpoche')].find(b => b.dataset.k === c.k)?.focus({ preventScroll: true }); }
// Recherche eBay et Cardmarket de la version exacte
function liens(c, e) {
  const v = c.v || '', x = [[/sans holo/, 'logo non holo'], [/^Tampon Détective/, 'stamp'], [/^Code/, v.replace('Code ', '')], [/2020, tampon/, 'académie combat'], [/2022, tampon/, 'académie combat'], [/dos japonais/, 'world collection'], [/dos anglais/, 'world collection'], [/Toys/, 'toys r us'], [/Play!/, 'play pokemon'], [/Jumbo/, 'jumbo'], [/Cosmos/, 'cosmos'], [/Cracked/, 'cracked ice'], [/Water/, 'water web'], [/calendrier/, 'calendrier'], [/Journée/, 'pokemon day'], [/Copain/, 'copain ball'], [/queue de/, 'world collection'], [/Winner/, 'winner'], [/Ensemble/, 'pokemon ensemble'], [/20 ans/, 'stamp 20 ans'], [/^Tampon Pokémon GO/, 'stamp']].find(([r]) => r.test(v) && !/^Offerte/.test(v));
  return U.liens({ nom: c.n, sous: '', carte: c.n, num: c.q || c.num || '', lang: c.lang || 'fr', etat: e || etat(c) || 'NM', cm: c.cm || !c.ce && cote(c)?.cm || 0, ce: c.ce || 0, variant: /^Reverse(?! sans)/i.test(v) ? 'rev' : 'normal', ed: v === 'Édition 1' ? 'first' : v === 'Illimitée' ? 'unl' : '', extra: x?.[1] || (c.perso && !c.pv ? v : '') });
}
// Regarder une carte ne change rien : elle n'entre dans la collection qu'avec un état validé.
function fiche(c) {
  const avant = etat(c); let choix = avant;
  const g = el('div', null, { className: 'cletats', role: 'group' }); g.setAttribute('aria-label', 'État de ma carte'); let d;
  const ok = bt('', 'main', () => { col.e[c.k] = choix; garder(); d.close(); maj(c); }), marquer = () => { [...g.children].forEach(b => b.setAttribute('aria-pressed', b.dataset.e === choix)); ok.disabled = !choix || choix === avant; ok.textContent = !choix ? 'Choisis son état' : !avant ? 'Ajouter à ma collection' : 'Enregistrer cet état'; ok.hidden = !!avant && choix === avant; };
  for (const [k, nom] of Object.entries(U.CONDS)) { const b = bt(nom, '', () => { choix = k; marquer(); voir(); }); b.dataset.e = k; g.append(b); } marquer();
  const v = visuel(c, true); v.classList.add('grand');
  const pv = el('strong', '', { className: 'clpv' }), note = el('p', '', { className: 'mut' }), L = el('div', null, { className: 'clliens' }), cm = el('a', 'Cardmarket', { target: '_blank', rel: 'noopener' }), eb = el('a', 'eBay : ventes réussies', { target: '_blank', rel: 'noopener' }); L.append(cm, eb);
  const voir = () => { V.hidden = !(vente(c)?.i && vente(c).n > 0); const x = prix(c, choix), m = col.m[c.k], q = cote(c), r = q && (c.pv === 2 ? q.rr : q.r), l = liens(c, choix); cm.href = l.cm; eb.href = l.sold; pv.textContent = x ? U.eur(x.p) : attend(c) && !panne ? 'Recherche de la cote…' : 'Sans prix';
    note.textContent = [x?.t === 'ton prix' ? 'Prix que tu as noté. Il sera remplacé dès qu\'il y aura assez de ventes réussies.' : x?.ven ? `${x.ven.reel ? 'Prix constaté : ' : 'Prix calculé : '}${x.ven.why}.${x.k < 1 ? ` Ici, ${U.pct(x.k)} de ${U.eur(U.cents(x.b))}, le prix Near Mint.` : ''}${x.ven.sur ? '' : ' À prendre avec prudence.'}` : x?.bou ? `${c.pc.n > 1 ? `Prix du milieu de ${c.pc.n} boutiques` : 'Prix demandé par une seule boutique'}, en ${U.CONDS[c.pc.e]}. Ce n'est pas un prix de vente constaté.${x.k < 1 ? ` Ici, ${U.pct(x.k)} de ${U.eur(x.b)} pour ton état.` : ''}${x.h ? ' Les boutiques ne sont pas d\'accord : il ne compte pas dans le total.' : ''}` : x?.k < 1 ? `Prix calculé : ${U.pct(x.k)} de ${U.eur(x.b)}, la cote Near Mint.` : x?.rep ? '' : x ? 'Cote Near Mint.' : attend(c) && !panne ? '' : 'Pas de cote française fiable pour cette version.', !x?.bou && !x?.ven && x?.b && q?.h ? 'Elle vient d\'une annonce isolée, bien au-dessus du marché : elle ne compte pas dans le total. Vérifie les ventes réussies, puis saisis ton prix.' : '', m > 0 && x && x.t !== 'ton prix' ? `Tu avais noté ${U.eur(m)} : ${x.p === m ? 'pareil' : U.eur(U.cents(Math.abs(x.p - m))) + (x.p > m ? ' de plus' : ' de moins')} aujourd'hui.` : '', r > 0 ? `Repère Cardmarket, ${c.pv ? 'toutes langues' : 'toutes langues et sans distinguer cette version'} : ${U.eur(r)}.` : ''].filter(Boolean).join(' '); };
  const id = 'clp' + Math.random().toString(36).slice(2, 7), pi = el('input', null, { id, inputMode: 'decimal', placeholder: 'Facultatif', autocomplete: 'off', value: col.m[c.k] > 0 ? String(col.m[c.k]).replace('.', ',') : '' }); pi.onchange = () => { const n = parseFloat(pi.value.replace(/[\s€]/g, '').replace(',', '.')); if (n > 0) col.m[c.k] = U.cents(n); else delete col.m[c.k]; garder(); voir(); chiffrer(); };
  const B = el('details', null, { className: 'clbou' }), BL = c.pc?.l || [], lien = u => /^https:\/\//.test(u) ? u : '#';
  if (BL.length) { const u = el('ul'); for (const [n, p, s, j, a, st] of BL) { const li = el('li'); li.append(el('a', n, { href: lien(a), target: '_blank', rel: 'noopener noreferrer' }), ` : ${U.eur(p)}, ${U.CONDS[s] || 'état non précisé'}, ${st ? 'en stock' : 'épuisée'}`); u.append(li); }
    B.append(el('summary', `${pl(BL.length, 'annonce')} en boutique, dès ${U.eur(Math.min(...BL.map(o => o[1])))}`), u, el('p', `Prix demandés, relevés le ${BL.map(o => o[3]).sort().at(-1).split('-').reverse().join('/')}.`, { className: 'mut' })); }
  // Les dernières ventes ne se chargent que si tu les ouvres
  const V = el('details', null, { className: 'clbou' }), z = el('div'); V.append(el('summary', 'Dernières ventes réussies'), z); V.ontoggle = () => { if (!V.open || z.childElementCount) return; z.append(el('p', 'Chargement…', { className: 'mut' }));
    U.ventes({ id: vente(c).i, detail: 1, ...specV(c) }).then(r => z.replaceChildren(...U.venVue(r)), () => { z.replaceChildren(); V.open = false; V.firstChild.textContent = 'Dernières ventes : réessaie dans un moment'; }); };
  const X = [v, el('p', [c.s, detail(c)].filter(Boolean).join(', '), { className: 'mut' }), ...(c.o ? [el('p', c.o, { className: 'mut' })] : []), el('p', avant ? 'État de ta carte' : 'Tu l\'as ? Choisis son état', { className: 'clq' }), g, ok, ...(avant ? [bt('Je ne l\'ai plus', 'clbas', () => { delete col.e[c.k]; garder(); d.close(); maj(c); })] : []), pv, note, V, ...(c.pc ? [B] : []), L];
  const F = c.id && !c.perso && cl === PIKA ? cartes().filter(x => x.id === c.id && !x.perso) : [];
  if (F.length > 1) { const s = el('select', null, { id: id + 'v' }); F.forEach(x => s.append(el('option', [x.v || 'Normale', x.bloc].join(', '), { value: x.k }))); s.value = c.k; s.onchange = () => { const x = F.find(x => x.k === s.value); d.close(); fiche(x); }; X.push(el('label', 'Voir une autre version', { htmlFor: id + 'v' }), s); }
  X.push(el('label', 'Prix payé ou vu, en euros', { htmlFor: id }), pi);
  if (c.perso) X.push(deuxFois('Retirer du classeur', 'Confirmer : retirer cette carte', () => { col.p = col.p.filter(p => p.k !== c.k); delete col.e[c.k]; delete col.m[c.k]; garder(); d.close(); dessiner(); }));
  voir(); d = fenetre(c.n, ...X); const lu = lireTout(c); if (lu) { if (pv.textContent === 'Sans prix') { pv.textContent = 'Recherche des ventes…'; note.textContent = ''; } lu.then(() => { if (d.isConnected) voir(); }); }
  // La bonne fiche Cardmarket se cherche une seule fois, à la première ouverture de la carte
  if (c.id && !(cote(c)?.f && fraiche(c))) U.coter(c.id, c.lang || 'fr', true).then(q => { cotes[cle(c)] = q; garderCotes(); chiffrer(); if (d.isConnected) voir(); }).catch(() => {});
}
function ajouter() {
  if (cl !== PIKA) return creer();
  const q = el('input', null, { type: 'search', placeholder: 'Série, numéro ou version', autocomplete: 'off' }); q.setAttribute('aria-label', 'Chercher dans le classeur'); const l = el('div', null, { className: 'clliste' }), T = cartes().map(c => ({ c, x: net([c.n, c.s, c.num, String(c.num || '').replace(/^[A-Z]*0+/, ''), c.v, c.bloc].join(' ')) })); let d;
  const voir = () => { const m = net(q.value).split(' ').filter(Boolean), R = m.length ? T.filter(t => m.every(w => /^\d+$/.test(w) ? t.x.split(' ').includes(w) : t.x.includes(w))) : [];
    l.replaceChildren(...R.slice(0, 30).map(({ c }) => { const b = bt(null, 'clligne', () => { d.close(); fiche(c); }), w = el('span'); w.append(el('b', c.n), el('span', [c.s, detail(c)].filter(Boolean).join(', '))); b.append(visuel(c), w, el('em', etat(c) || '')); return b; }));
    if (m.length && !R.length) l.append(el('p', 'Rien de ce nom dans le classeur.', { className: 'mut' })); if (R.length > 30) l.append(el('p', `Et ${R.length - 30} autres. Précise ta recherche.`, { className: 'mut' })); };
  q.oninput = voir; d = fenetre('Ajouter une carte', q, l, bt('Elle n\'est pas dans la liste', 'clbas', () => { d.close(); creer(); })); d.classList.add('haut'); q.focus();
}
async function reduire(f) { const b = await createImageBitmap(f), k = Math.min(1, 420 / b.width), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .78); }
function creer() {
  const pika = cl === PIKA, f = el('form', null, { className: 'clform' }), ch = (t, x) => { const w = el('label', t); w.append(x); f.append(w); return x; }, t = (v, p) => el('input', null, { type: 'text', value: v, placeholder: p, maxLength: 80 });
  const n = ch('Nom', t(pika ? cat.nom : '', '')), s = ch('Série', t('', 'Promo SM')), u = ch('Numéro', t('', 'SM109')), v = ch('Version', t('', 'Reverse, tampon King Jouet…')), z = el('select'); if (pika) { ch('Ranger dans', z); cat.sections.forEach(x => z.append(el('option', x.t, { value: x.id }))); if (cat.sections.some(x => x.id === 'excl')) z.value = 'excl'; }
  const e = ch('État', el('select')); e.append(el('option', 'Je ne l\'ai pas', { value: '' })); for (const k in U.CONDS) e.append(el('option', U.CONDS[k], { value: k })); e.value = 'NM'; const i = ch('Photo (facultatif)', el('input', null, { type: 'file', accept: 'image/*' })), er = el('p', '', { className: 'bad', role: 'alert' }), ok = el('button', 'Ajouter au classeur', { type: 'submit', className: 'main' }); f.append(er, ok); n.required = true; let d;
  f.onsubmit = async ev => { ev.preventDefault(); ok.disabled = true; er.textContent = ''; let img; try { if (i.files[0]) img = await reduire(i.files[0]); } catch { er.textContent = 'Cette photo est illisible. Essaie avec une autre.'; ok.disabled = false; return; }
    const c = { k: 'p' + Date.now().toString(36), n: n.value.trim(), s: s.value.trim(), num: u.value.trim(), v: v.value.trim(), sec: z.value || '', perso: 1 }; if (!pika) c.cl = cl; if (img) c.img = img; col.p.push(c); if (e.value) col.e[c.k] = e.value; const bon = garder(); d.close(); tri = 'tout'; dessiner(); if (bon) [...box.querySelectorAll('.clpoche')].find(b => b.dataset.k === c.k)?.scrollIntoView({ block: 'center' }); else scrollTo(0, 0); };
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
function ranger(l, cible) {
  const N = new Map(); let deja = 0;
  if (cible === 'auto' && l.some(x => !place(x)) && !col.c.some(c => c.id === 'divers')) col.c.push({ id: 'divers', n: 'Divers' });
  for (const x of l) {
    let c = cible === 'auto' || cible === PIKA ? place(x) : null; const id = c ? PIKA : cible === 'auto' ? 'divers' : cible;
    if (!c) {
      const b = (x.sous || x.carte.split(', ').slice(1).join(', ')).split(', '), num = x.num || x.localId || '', v = x.variant === 'rev' ? 'Reverse' : x.variant === 'stamp' ? 'Tampon ' + (x.stamp || '') : x.ed === 'first' ? 'Édition 1' : '', k = ('x-' + [id, x.lang || 'fr', x.id || net(x.carte), v, x.extra].filter(Boolean).join('-')).normalize('NFD').replace(/[^\w.-]+/g, '').slice(0, 60);
      c = col.p.find(p => p.k === k); if (!c) { c = { k, n: x.nom || x.carte.split(', ')[0], s: b[0] || '', num, v: [v, x.extra, x.lang && x.lang !== 'fr' ? x.lang.toUpperCase() : ''].filter(Boolean).join(', '), q: num, sec: 'autres', perso: 1 }; if (id !== PIKA) c.cl = id; if (x.id) { c.id = x.id; c.lang = x.lang || 'fr'; c.ref = { id: x.id, image: x.image, localId: x.localId || '' }; c.pv = x.variant === 'rev' ? 2 : x.variant === 'stamp' || x.ed === 'first' ? 0 : 1; } col.p.push(c); }
    }
    const a = etat(c), e = U.CONDS[x.etat] ? x.etat : 'NM'; if (a) deja++; if (!a || RANG.indexOf(e) > RANG.indexOf(a)) col.e[c.k] = e; // un seul exemplaire par emplacement : le meilleur
    if (x.main && x.prix > 0) col.m[c.k] = x.prix; N.set(id, (N.get(id) || 0) + 1);
  }
  const ok = garder(), t = [...N].map(([id, n]) => `${n} dans ${nomDe(id)}`).join(', ');
  return ok ? `Rangé dans ta collection : ${t}.${deja ? ` ${deja > 1 ? `${deja} y étaient déjà` : '1 y était déjà'} : le meilleur état est gardé.` : ''}` : msg;
}
export async function proposer(l, outils, scan, dit) {
  await preparer(outils); const s = el('select', null, { id: 'clvers' }), nn = el('input', null, { id: 'clneuf', maxLength: 40, autocomplete: 'off', placeholder: 'Dracaufeu, Mew…' }), er = el('p', '', { className: 'bad', role: 'alert' }), z = el('div'), zn = el('div'); let d;
  s.append(el('option', 'Au bon endroit : Pikachu ou Divers', { value: 'auto' }), ...classeurs().map(c => el('option', c.n, { value: c.id }))); if (!col.c.some(c => c.id === 'divers')) s.append(el('option', 'Divers', { value: 'divers' })); s.append(el('option', 'Nouveau classeur', { value: NEUF }));
  zn.hidden = true; zn.append(el('label', 'Nom du classeur', { htmlFor: 'clneuf' }), nn); s.onchange = () => { zn.hidden = s.value !== NEUF; if (!zn.hidden) nn.focus(); }; z.append(el('label', 'Classeur', { htmlFor: 'clvers' }), s, zn, el('p', 'Le scan ne voit pas si une carte est reverse ou tamponnée. Dans le classeur, touche la carte pour changer sa version.', { className: 'mut' }));
  const ok = bt(scan ? 'Continuer' : 'Ajouter à la collection', 'main', () => {
    if (scan && !coche.checked) return d.close(); let cible = s.value;
    if (cible === NEUF) { const n = nn.value.trim(); if (!n) { er.textContent = 'Donne un nom à ce classeur.'; nn.focus(); return; } const a = classeurs().find(c => net(c.n) === net(n)); if (a) cible = a.id; else { cible = 'c' + Date.now().toString(36); col.c.push({ id: cible, n }); } }
    else if (cible === 'divers' && !col.c.some(c => c.id === 'divers')) col.c.push({ id: 'divers', n: 'Divers' });
    const t = ranger(l, cible); d.close(); dit(t); });
  const coche = el('input', null, { type: 'checkbox', id: 'clcoche' }), lab = el('label', null, { className: 'clcase', htmlFor: 'clcoche' }); lab.append(coche, 'Ajouter à la collection'); coche.onchange = () => { z.hidden = !coche.checked; }; z.hidden = scan;
  d = fenetre(scan ? pl(l.length, 'carte') + (l.length > 1 ? ' scannées' : ' scannée') : 'Ajouter mon lot', ...(scan ? [lab] : []), z, er, ok);
}

// --- Ce qui arrive d'un autre appareil est vérifié champ par champ ---
const decoder = t => nettoyer(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))));
function nettoyer(o) {
  const e = {}, m = {}, x = v => String(v || '').slice(0, 80), K = /^[\w.~-]{1,64}$/, liste = a => (Array.isArray(a) ? a : []).slice(0, 5000);
  for (const k in o.e) if (K.test(k) && typeof o.e[k] === 'string' && Object.hasOwn(U.CONDS, o.e[k])) e[k] = o.e[k]; for (const k in o.m || {}) if (K.test(k) && +o.m[k] > 0) m[k] = U.cents(+o.m[k]);
  const c = liste(o.c).filter(c => c && /^[a-z0-9]{1,20}$/.test(c.id) && c.id !== PIKA).map(c => ({ id: c.id, n: x(c.n) || 'Classeur' })), I = new Set(c.map(c => c.id));
  const p = liste(o.p).filter(c => c && typeof c.k === 'string' && /^[px]/.test(c.k) && K.test(c.k)).map(c => { const y = { k: c.k, n: x(c.n) || cat.nom, s: x(c.s), num: x(c.num), v: x(c.v), sec: x(c.sec), perso: 1 }; if (c.q) y.q = x(c.q); if (typeof c.img === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(c.img)) y.img = c.img; if (I.has(c.cl)) y.cl = c.cl; if (typeof c.id === 'string' && /^[\w.-]{1,40}$/.test(c.id)) { y.id = c.id; y.lang = /^[a-z-]{2,5}$/i.test(c.lang) ? c.lang : 'fr'; y.pv = [1, 2].includes(c.pv) ? c.pv : 0; const im = c.ref?.image; y.ref = { id: c.id, localId: x(c.ref?.localId) }; if (typeof im === 'string' && im.startsWith('https://assets.tcgdex.net/')) y.ref.image = im.slice(0, 200); } return y; });
  return { e, m, c, p };
}
function recevoir(t) {
  let r; try { r = decoder(t); } catch { fenetre('Lien illisible', el('p', 'Le lien est incomplet. Recopie-le en entier depuis l\'autre appareil.')); return; }
  const n = Object.keys(r.e).length; let d; d = fenetre('Recevoir une collection', el('p', `Ce lien contient ${pl(n, 'carte')} avec ${n > 1 ? 'leur' : 'son'} état. Elles s'ajoutent aux tiennes. Si une carte est des deux côtés, c'est l'état du lien qui est gardé.`), bt('Ajouter à ma collection', 'main', () => { Object.assign(col.e, r.e); Object.assign(col.m, r.m); for (const c of r.c) if (!col.c.some(p => p.id === c.id)) col.c.push(c); for (const c of r.p) if (!col.p.some(p => p.k === c.k)) col.p.push(c); if (garder()) msg = 'Collection reçue.'; d.close(); dessiner(); scrollTo(0, 0); }));
}
