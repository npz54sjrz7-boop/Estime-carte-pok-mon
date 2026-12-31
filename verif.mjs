// Onglet « Legit check » : scan guidé, comparaisons automatiques, score.
import { TYPES, SCAN, ETAPES, MESURES, GRADEURS, motif, ancienne, copie, collage, points } from '/controles.mjs';
import { lireEtiquette, nomSoc } from '/gradeurs.mjs';
import * as A from '/analyse.mjs';
import { scanner, possible } from '/scanner.mjs';
let U, box, S, R = {}, etat = '', erreur = '', choix = null, run = 0; const { round } = Math;
const DOS = ['https://images.scrydex.com/pokemon/back/large', 'https://images.pokemontcg.io/back.png'];
const vierge = (type = 'nue') => ({ type, carte: null, grad: '', num: '', rep: {}, fait: false });
const garder = () => { try { localStorage.setItem('pk-ver', JSON.stringify(S)); } catch {} };
const insec = t => typeof t === 'string' ? t.replace(/ ([?!:;%»])/g, '\u00a0$1').replace(/« /g, '«\u00a0') : t;
const el = (t, x, a) => U.el(t, insec(x), a), bt = (t, c, f) => { const b = el('button', t, { type: 'button', className: c || '' }); b.onclick = f; return b; };
const nu = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const attendu = () => { const c = S.carte, v = c?.variants || {}, r = c?.rarity || ''; if (!c) return []; if (/☆|★/.test(c.nom)) return ['dessin']; if (/ultra|illustration|secr|hyper|full|magnifique|arc|dor|double|vmax|vstar|gx|\bex\b/i.test(r + ' ' + c.nom)) return ['partout', 'dessin', 'reste']; const o = []; if (/^(bw|xy|sm|det|g1|dc|dv)/.test(c.id) && !v.holo && !v.reverse) return ['partout', 'dessin', 'reste', 'aucun']; if (v.normal) o.push('aucun'); if (v.holo) o.push('dessin'); if (v.reverse || /^(ex\d|ecard|lc)/.test(c.id)) { /* reverse souvent absentes du catalogue */ o.push(/^ex([5-9]|1\d)-/.test(c.id) ? 'dessin' : 'reste'); /* Bloc EX : dès ex5, le reverse brille dans le dessin */ if (/^(sv|me)/.test(c.id) && !o.includes('aucun')) o.push('aucun'); if (/^lc/.test(c.id)) o.push('partout'); } return o; };
const cx = () => { const a = attendu(); return { copie: !!alerte(), collage: collage(S.carte, S.reflet?.ou), points: points(S.carte), ancienne: ancienne(S.carte?.id), brillante: !(a.length === 1 && a[0] === 'aucun'), motif: S.carte ? motif(S.carte.id) : '' }; };
// Nouvelles copies signalées depuis la dernière version : relues à chaque ouverture, sans mise à jour de l'appli
let veille = { alertes: [] }; fetch(location.port === '8795' ? 'https://estime-carte-pok-mon.vercel.app/veille.json' : 'veille.json', { cache: 'no-store', referrerPolicy: 'no-referrer' }).then(r => r.ok ? r.json() : null).then(v => { if (Array.isArray(v?.alertes)) { veille = v; if (S?.fait && box && !etat) dessiner(); } }).catch(() => {});
const signalee = id => { const a = veille.alertes.find(x => x && Array.isArray(x.ids) && x.ids.includes(id) && typeof x.t === 'string'); return a && { t: a.t, l: Array.isArray(a.l) ? a.l.filter(x => typeof x === 'string').slice(0, 5) : [] }; };
// Alertes qui visent une série ou un type (gradée, scellée) : affichées pour information, sans effet sur le score
const actus = () => { const st = S.carte ? S.carte.id.replace(/-[^-]+$/, '') : ''; return veille.alertes.filter(x => x && typeof x.t === 'string' && !(S.carte && Array.isArray(x.ids) && x.ids.includes(S.carte.id)) && (Array.isArray(x.series) || Array.isArray(x.types)) && (!Array.isArray(x.series) || x.series.includes(st)) && (!Array.isArray(x.types) || x.types.includes(S.type))).sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).slice(0, 3); };
const alerte = () => S.carte && (signalee(S.carte.id) || copie(S.carte.id, /sp[ée]ciale|magnifique|hyper|secr|ultra/i.test(S.carte.rarity || ''), collage(S.carte, S.reflet?.ou)));
const poser = (id, v, txt) => { S.rep[id] = { v, txt }; };
const refs = () => { try { return JSON.parse(localStorage.getItem('pk-ref') || '{}'); } catch { return {}; } }, cleRef = () => S.carte.id.replace(/-[^-]*$/, '') + ':' + (S.reflet?.ou || '');

export function monter(conteneur, outils) { U = outils; box = conteneur; if (!S) { S = vierge(); try { const v = JSON.parse(localStorage.getItem('pk-ver') || '{}'); if (v.fait !== undefined) S = { ...S, ...v }; } catch {} if (!TYPES.some(([k]) => k === S.type)) S = vierge(); } dessiner(); }
export async function ouvrirCarte(x) { S = vierge(); R = {}; run++; erreur = ''; choix = null; dessiner(); await choisir(x.id, x.lang || 'fr'); dessiner(); }
async function choisir(id, lang) {
  const c = await U.loadCard(id, lang);
  S.carte = { id: c.id, lang, image: c.image, localId: c.localId, nom: c.name, serie: c.set.name, num: c.localId + (c.set.cardCount?.official && /^\d/.test(c.localId) ? '/' + c.set.cardCount.official : ''), hp: c.hp, rarity: c.rarity, variants: c.variants, attaques: (c.attacks || []).map(a => ({ n: a.name, d: a.damage })) }; garder();
}

// ---------- Écran ----------
function dessiner() {
  const n = A.noter(S.type, cx(), S.fait ? S.rep : {}), P = [tete(n)];
  if (choix) { const s = el('section'), g = el('div', null, { className: 'vfplus' }); s.append(el('h2', 'Laquelle est-ce ?')); for (const h of choix.l) g.append(bt(`${h.c.name}, ${h.setName}, n° ${h.c.localId}`, 'small', async () => { const p = choix.p; choix = null; etat = 'Je compare…'; dessiner(); await choisir(h.c.id, choix?.lang || h.lang || 'fr'); analyser(p); })); s.append(g); P.push(s); }
  if (S.carte) { const s = el('section'), c = el('div', null, { className: 'vfcarte' }), im = el('img', null, { alt: '', className: 'thumb' }), w = el('div'); U.showImg(im, S.carte, false, () => im.remove()); w.append(el('strong', S.carte.nom), el('span', `${S.carte.serie}, ${S.carte.num}, ${S.carte.lang.toUpperCase()}`, { className: 'mut' })); c.append(im, w); s.append(c); P.push(s); }
  if (S.fait && !etat && !choix) { const al = alerte(); if (al) P.push(copies(al)); const ac = actus(); if (ac.length) P.push(nouvelles(ac)); P.push(...n.etapes.filter(e => e.l.length).map(e => bloc(e, n.ton === 'faux'))); if (S.type === 'gradee') P.push(certif()); if (S.reflet && S.carte && n.ton !== 'faux') P.push(reference()); P.push(limites()); }
  box.replaceChildren(...P);
}
function tete(n) {
  const s = el('section', null, { className: 'price vfhead ' + (S.fait && !etat ? n.ton : 'vide') });
  if (etat) { s.append(el('h2', etat), el('p', 'Garde l\'appli ouverte, ça prend quelques secondes.')); s.setAttribute('role', 'status'); const j = el('div', null, { className: 'vfj va' }); j.append(el('i')); s.append(j); return s; }
  if (!S.fait || n.score == null) {
    s.append(el('h2', 'Legit check'), el('p', 'Authentique ou contrefaçon ? Filme la carte en suivant les instructions, l\'appli compare tout toute seule.')); const t = el('div', null, { className: 'vft2', role: 'group' }); t.setAttribute('aria-label', 'Type de carte'); for (const [k, nom] of TYPES) { const b = bt(nom, '', () => { S = { ...vierge(k), carte: S.carte }; garder(); dessiner(); }); b.setAttribute('aria-pressed', S.type === k); t.append(b); } U.glisser?.(t, 'type'); s.append(t);
    if (possible() && U.web) s.append(bt('Lancer le scan', 'sun vfgo', () => lancer())); else s.append(el('p', 'Le scan se fait avec l\'appli sur ton téléphone : il faut une bonne caméra.')); if (S.fait) erreur ||= 'Le scan n\'a rien donné d\'exploitable. Recommence sur un fond uni, avec plus de lumière.'; if (erreur) s.append(Object.assign(el('p', erreur, { className: 'vferr' }), { role: 'alert' })); return s;
  }
  const h = el('div', null, { className: 'vfsc' }), v = el('p', n.titre, { className: 'vft' }); v.setAttribute('role', 'status'); const peu = n.ton === 'vide', faux = n.score < 50; h.append(el('strong', peu ? '?' : (faux ? 100 - n.score : n.score) + ' %'), v); const j = el('div', null, { className: 'vfj' }), i = el('i'); i.style.width = (peu ? 0 : faux ? 100 - n.score : n.score) + '%'; j.append(i); j.setAttribute('aria-hidden', 'true'); s.append(h, j);
  const m = [...n.doutes.map(([k]) => (S.rep[k.id].v ? faux ? 'Contre elle : ' : 'À surveiller : ' : 'Anomalie : ') + S.rep[k.id].txt), ...n.manque.map(k => 'À refaire pour affiner : ' + k.t[0].toLowerCase() + k.t.slice(1) + '.')]; if (m.length) { const u = el('ul'); m.slice(0, 5).forEach(x => u.append(el('li', x))); s.append(u); }
  if (S.avant && !peu && S.avant.faux !== faux) s.append(el('p', `Ton scan précédent de cette carte disait l'inverse (« ${S.avant.t} »). Fais-en un troisième, avec une bonne lumière, pour départager.`, { className: 'vferr' }));
  if (faux && !peu) s.append(el('p', 'Plusieurs points peuvent sembler normaux plus bas : une bonne contrefaçon en réussit beaucoup. C\'est ce verdict qui compte.', { className: 'vfmax' }));
  s.append(el('p', `Estimation, pas une garantie. ${n.couv} % des comparaisons ont pu être faites.`, { className: 'vfmax' })); if (erreur) s.append(el('p', erreur, { className: 'vferr' }));
  const b = el('div', null, { className: 'bar' }); if (possible() && U.web) b.append(bt('Refaire le scan', 'sun', () => lancer())); b.append(bt('Autre carte', '', () => { S = vierge(S.type); R = {}; run++; erreur = ''; garder(); dessiner(); scrollTo(0, 0); })); s.append(b); return s;
}
const PHOTO = { id: 'recto', recto: 'recto', dos: 'dos', loupe: 'texte', reflets: 'reflet', matiere: 'tranche', etiq: 'qr', sachet: 'sachet' };
// Un verdict, un seul pourcentage : les rubriques disent seulement ce qu'elles ont vu
const avis = (e, faux) => { const V = e.l.map(k => S.rep[k.id]?.v).filter(v => v != null); return !V.length ? ['Pas vérifié', ''] : V.includes(0) ? ['Anomalie', ' non'] : V.some(v => v < 1) ? ['À surveiller', ' moy'] : faux ? ['Rien vu d\'anormal', ''] : ['Conforme', ' ok']; };
function bloc(e, faux) {
  const [dit, ton] = avis(e, faux);
  const s = el('section'), h = el('div', null, { className: 'vfeh' }); h.append(el('h2', e.nom), el('span', dit, { className: 'vfpc' + ton })); s.append(h);
  for (const k of e.l) { const r = S.rep[k.id], v = r?.v, l = el('div', null, { className: 'vfl' }), i = el('span', v == null ? '–' : v === 1 ? '✓' : v ? '?' : '✕', { className: 'vfi ' + (v == null ? '' : v === 1 ? 'ok' : v ? 'moy' : 'non') }), w = el('div'); i.setAttribute('role', 'img'); i.setAttribute('aria-label', v == null ? 'Pas vérifié' : v === 1 ? 'Conforme' : v ? 'Doute' : 'Anomalie'); w.append(el('strong', k.t), el('span', r?.txt ? r.txt[0].toUpperCase() + r.txt.slice(1) : 'Pas vérifié.')); l.append(i, w, el('span', 'coef. ' + k.c, { className: 'tag' })); s.append(l); }
  const p = R[e.cle]; if (p?.length) { const d = el('div', null, { className: 'vfplus' }); d.append(...p); s.append(d); }
  const et = SCAN[S.type].find(x => x.id === PHOTO[e.cle]); if (et && possible() && U.web && e.cle !== 'id') s.append(bt('Refaire : ' + et.t[0].toLowerCase() + et.t.slice(1), 'small vfre', () => lancer([et]))); return s;
}
function nouvelles(L) { const s = el('section', null, { className: 'vfcop' }); s.append(el('h2', 'Nouvelles contrefaçons signalées')); for (const a of L) { const u = el('ul'); s.append(el('p', a.t)); (Array.isArray(a.l) ? a.l : []).filter(x => typeof x === 'string').slice(0, 5).forEach(x => u.append(el('li', x))); s.append(u); } s.append(el('p', 'À vérifier toi-même : ça ne change pas le score.')); return s; }
function copies(a) { const s = el('section', null, { className: 'vfcop' }), u = el('ul'); s.append(el('h2', 'Attention aux contrefaçons haut de gamme'), el('p', a.t), el('p', 'Ce qu\'elles ratent encore :')); a.l.forEach(x => u.append(el('li', x))); s.append(u, el('p', 'Un bon dos, une bonne tranche ou le light test n\'innocentent plus la carte : certaines contrefaçons sont collées sur une vraie. Si elle vaut cher, fais-la expertiser.')); return s; }
function certif() {
  const s = el('section'), g = S.grad && GRADEURS[S.grad]; s.append(el('h2', 'La photo du certificat')); if (!g && S.grad) { s.append(el('p', `${nomSoc(S.grad)} : je ne connais pas sa page de vérification. Cherche son site officiel toi-même, sans passer par le QR code.`)); return s; } if (!g) { s.append(el('p', 'Je n\'ai pas reconnu la société de gradation sur l\'étiquette. Refais l\'étape de l\'étiquette.')); return s; }
  const q = S.num.replace(/[^\w-]/g, ''), l = el('a', `Ouvrir le certificat ${nomSoc(S.grad)}`, { className: 'vflien', target: '_blank', rel: 'noopener', href: /\/$/.test(g[0]) && q && S.grad !== 'PCA' ? g[0] + encodeURIComponent(q) : g[0] }), b = el('div', null, { className: 'vfs' });
  for (const [t, v, c] of [['Même carte', 1, 'ok'], ['Différente', 0, 'non']]) { const x = bt(t, c, () => { S.rep.certmarques = { v, txt: v ? 'même carte que sur la photo officielle.' : 'ce n\'est pas la carte de la photo officielle.' }; garder(); const y = scrollY; dessiner(); scrollTo(0, y); }); x.setAttribute('aria-pressed', S.rep.certmarques?.v === v); b.append(x); }
  s.append(el('p', `Ces sites bloquent les robots : c'est la seule chose que tu dois regarder toi-même.${q ? ' Numéro : ' + q + '.' : ''}`), l, el('p', 'Les mêmes petits défauts, le même centrage ?', { className: 'vfqu' }), b); return s;
}
function reference() {
  const s = el('section'), r = refs(), k = cleRef(), n = (r[k] || []).length; s.append(el('h2', 'Tes cartes authentiques servent de référence'), el('p', `Aucune base publique ne contient les reflets de chaque carte. Quand tu es certain qu'une carte est authentique, garde ses reflets : l'appli y comparera les suivantes de la même série. ${n ? `${n} en mémoire pour ${S.carte.serie}.` : `Rien en mémoire pour ${S.carte.serie}.`}`));
  const b = bt(S.gardee ? 'Référence gardée' : 'Carte authentique, garder comme référence', '', () => { (r[k] ??= []).push(S.reflet.signe); r[k] = r[k].slice(-6); try { localStorage.setItem('pk-ref', JSON.stringify(r)); S.gardee = true; garder(); } catch {} const y = scrollY; dessiner(); scrollTo(0, y); }); b.disabled = !!S.gardee; s.append(b); return s;
}
function limites() {
  const d = el('details'), s = el('section', null, { className: 'vfnote' }), u = el('ul'); for (const e of ETAPES) for (const k of e.l) if (k.ou.split(' ').includes(S.type) && !MESURES[S.type].includes(k.id)) u.append(el('li', k.t));
  d.append(el('summary', 'Ce que la vidéo ne peut pas voir'), el('p', 'Le score est un indice, pas une probabilité : seul le contrôle du dos a été essayé sur de vraies et des contrefaçons (138 photos). Pour une carte chère, termine par un expert. Ces points restent à contrôler en main :'), u); s.append(d); return s;
}

// ---------- Scan et comparaisons ----------
let rd; const refDos = () => rd ??= image(DOS).then(r => { if (!r) rd = null; return r && toileDe(r.b); });
async function lancer(seul) {
  erreur = ''; let p; try { p = await scanner(seul || SCAN[S.type].map(e => ({ ...e })), { el, lireQR: A.lireQR, dos: await refDos() }); } catch (x) { erreur = x.message; return dessiner(); }
  if (!p) return; if (!Object.keys(p).length) { erreur = 'Aucune étape n\'a été filmée.'; return dessiner(); }
  if (!seul) { const c = S.carte, t = S.type, n = S.fait && c ? A.noter(t, cx(), S.rep) : null, av = n?.score != null && n.ton !== 'vide' ? { faux: n.score < 50, t: n.titre } : null; S = { ...vierge(t), carte: c, choisie: !!c, avant: av }; R = {}; } S.gardee = false; analyser(p); scrollTo(0, 0);
}
const dire = t => { etat = t; dessiner(); return A.pause(); };
async function image(urls) { for (const u of urls) try { const q = await fetch(u, { cache: 'force-cache', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000) }), b = await q.blob(); if (/^image/.test(b.type)) return { b: await createImageBitmap(b), u }; } catch {} return null; }
const toileDe = b => { const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); return c; };
let clair, clairDos; // dernier recto redressé, pour suivre la carte pendant les reflets
async function analyser(p) {
  const me = ++run, slab = S.type === 'gradee' ? { l: .6, cy: .56 } : undefined;
  try {
    if (p.recto) {
      await dire('Je reconnais la carte…'); const f = await new Promise(r => p.recto[0].toBlob(r, 'image/jpeg', .93)), vu = await U.look(await createImageBitmap(p.recto[0]), true);
      if (!S.carte) { const r = await U.identifier(f, vu); if (me !== run) return; if (r.hit) await choisir(r.hit.c.id, r.lang); else if (r.ask?.length) { etat = ''; choix = { l: r.ask.slice(0, 6), p, lang: r.lang }; S.choisie = true; return dessiner(); } else poser('existe', null, 'carte introuvable dans le catalogue. Refais le recto ; si ça recommence, c\'est mauvais signe.'); }
      if (S.carte) { const m = vu.find(x => x.id === S.carte.id); poser('existe', m && m.s > .6 ? 1 : S.choisie && vu[0]?.s > .8 && !m ? .5 : null, m && m.s > .6 ? `c'est bien l'illustration de ${S.carte.nom}, ${S.carte.serie}.` : 'illustration différente ou difficile à reconnaître.'); await dire('Je compare le recto à l\'original…'); await recto(p.recto, slab); }
    }
    if (me !== run) return; if (p.dos) { await dire('Je compare le dos à un vrai dos…'); await dos(p.dos); }
    if (p.dosreflet) { await dire('Je regarde le verso en mouvement…'); await dosReflet(p.dosreflet); }
    if (p.reflet && S.carte) { await dire('Je compare les reflets…'); await reflet(p.reflet, slab); }
    if (p.texte) { await dire('Je regarde l\'impression…'); await loupe(p.texte); }
    if (p.tranche) laTranche(p.tranche);
    if (p.epais) lEpaisseur(p.epais); accord();
    if (lecture) { await dire('Je relis les textes…'); await lecture; lecture = null; }
    if (p.sachet) { await dire('Je lis le sachet…'); await sachet(p.sachet); }
    if (p.etiquette) { await dire('Je lis l\'étiquette…'); await etiquette(p.etiquette); }
    if (p.qr || p.qrtexte) { await dire('Je lis le QR code…'); let t = p.qrtexte; for (const c of t ? [] : p.qr) if ((t = await A.lireQR(c).catch(() => null))) break; leQR(t); }
  } catch (e) { console.error('comparaison', e); erreur = 'Une comparaison a échoué. Vérifie ta connexion, puis recommence.'; }
  if (me !== run) return; etat = ''; S.fait = true; garder(); dessiner();
}
// Cale les images sur une référence et garde ce qu'elles ont toutes en commun : un reflet ou un flou isolé ne compte pas
async function caler(images, ref, ou) { const T = toileDe(ref), o = []; for (const c of images.slice(0, 3)) { const k = A.chercher(c, T, ou); if (k.e < .3) continue; const s = await A.superposer(c, k.H, ref), l = A.lireSuperposition(s); if (l.ok) o.push({ c, s, l }); if (o.length === 2 || o[0]?.l.part < .06) break; } if (!o.length) return null; o.sort((a, b) => a.l.part - b.l.part); return { ...o[0], n: o.length }; }
// Seuils réglés sur 138 vraies photos de dos et une trentaine de rectos (vrais et faux) : une vraie carte montre jusqu'à 8 % d'écarts, une copie courante 24 %
// Recto : les vraies photos montrent jusqu'à 18 % d'écarts, et les faux en ont peu. Il ne peut donc ni accuser fort, ni beaucoup rassurer.
const jugeRecto = l => l.part > .4 ? null : l.part > .22 ? .5 : l.part < .1 && l.zones < .2 ? 1 : null;
const juge = l => l.part > .3 ? null : l.part > .2 ? 0 : l.part > .12 ? .5 : l.part < .09 && l.zones < .15 ? 1 : null;
async function recto(im, ou) {
  const ref = await image(U.imgUrls(S.carte, true).map(U.imgLibre)); if (!ref) return poser('miseenpage', null, 'image officielle indisponible pour cette carte.');
  const k = await caler(im, ref.b, ou); if (!k) return poser('miseenpage', null, 'superposition impossible : trop de reflets, d\'angle, ou un fond chargé.');
  const net = A.vueNette(k.c, k.s.H), fr = S.carte.lang !== 'fr' || /\/fr\//.test(ref.u); clair = k; S.fin = k.s.fin; R.recto = comparer(net, ref.b, [...k.l.decale, ...k.l.differe], 'Officielle');
  if (!fr) poser('miseenpage', null, 'l\'image officielle française n\'est pas disponible.'); else { const v = jugeRecto(k.l); poser('miseenpage', v, v === 1 ? 'tout tombe au même endroit que sur l\'image officielle. Les bonnes contrefaçons y arrivent aussi.' : v == null ? 'écarts pas assez nets pour conclure. Refais le recto bien à plat.' : `textes ou cadres décalés de plus de 0,7 mm sur ${round(k.l.part * 100)} % de la carte.`); }
  S.vif = A.vivacite(k.s); if (cx().points) { const l = await scans(ref); if (l) { const e = await A.empreinte(net, ref.b, l).catch(() => null), d = e && e.h - e.c; poser('empreinte', !e ? null : d > .45 && e.h > .75 ? .5 : d < .15 ? 1 : null, !e ? 'pas assez de points visibles sur les scans.' : d > .45 && e.h > .75 ? `${round(e.h * 100)} % des points holo sont exactement ceux d'un scan publié en ligne. Deux vraies cartes n'ont jamais les mêmes points.` : d < .15 ? 'tes points holo ne sont pas ceux des scans connus.' : 'ressemblance trop faible pour conclure.'); } }
  const dE = A.couleur(k.s, true); poser('couleurs', dE < 9 ? 1 : null, dE < 9 ? 'proches de l\'image officielle.' : 'différentes, mais ta lumière peut l\'expliquer.');
  if (!fr) return poser('texte', null, 'pas d\'image française pour comparer.');
  lecture = createImageBitmap(net).then(b => U.ocr(b, 'tout')).catch(() => []).then(l => comparerTexte(l.map(x => nu(x.texte))));
}
// Scan d'un autre exemplaire de la même carte, pour isoler les points du foil
async function scans(ref) { const m = /^(.+)-([^-]+)$/.exec(S.carte.id); if (!m || !/\/fr\//.test(ref.u)) return null; const r = await image([`https://images.pokemontcg.io/${m[1]}/${m[2]}_hires.png`, `https://images.pokemontcg.io/${m[1]}/${m[2]}.png`]).catch(() => null); return r?.b || null; }
// La lecture du texte tourne à côté pendant les autres comparaisons
let lecture;
function comparerTexte(lignes) {
  if (lignes.length < 4) return poser('texte', null, 'texte illisible sur la vidéo.');
  const colle = lignes.join(''), C = S.carte, dedans = t => { const m = nu(t); if (!m || colle.includes(m)) return true; if (m.length < 6) return false; const tol = Math.max(1, m.length / 6 | 0); return lignes.some(z => { for (let i = 0; i + m.length - tol <= z.length; i++) if (U.dist(m, z.slice(i, i + m.length), tol) <= tol) return true; return false; }); };
  const att = [[C.nom.replace(/ (ex|gx|v|vmax|vstar)$/i, ''), 'nom'], ...(C.hp ? [[C.hp, 'PV']] : []), ...C.attaques.map(a => [a.n, 'attaque'])].filter(([t]) => t), rate = att.filter(([t]) => !dedans(t)); poser('texte', !rate.length && att.length > 1 ? 1 : null, rate.length ? `je n'ai pas retrouvé : ${rate.map(([t, q]) => `${q} « ${t} »`).slice(0, 3).join(', ')}.` : 'nom, PV et attaques lus et conformes.');
}
async function dos(im) {
  const ref = await image(DOS); if (!ref) return poser('dosforme', null, 'image de référence du dos indisponible.'); const k = await caler(im, ref.b);
  if (!k) { poser('verso', null, 'dos pas assez lisible. Refais cette étape.'); return poser('dosforme', null, 'superposition impossible.'); }
  poser('verso', 1, 'c\'est bien le dos international.'); const vd = A.vueNette(k.c, k.s.H), T = A.teintesDos(vd), net = !T.brule && T.gris > 45 && T.gris < 240; clairDos = vd; poser('dosbleu', !net ? null : T.bleu > .66 && T.rouge < .34 ? .5 : T.rouge > .35 && T.bleu < .64 ? 1 : null, !net ? 'lumière trop faible ou trop forte pour juger les couleurs.' : T.bleu > .66 && T.rouge < .34 ? 'bleu du bord trop vif et rouge trop pur par rapport à un vrai dos. C\'est le défaut typique des bonnes contrefaçons.' : T.rouge > .35 && T.bleu < .64 ? T.rouge > .5 ? 'dos un peu pâli, comme une vraie carte qui a vécu.' : 'bleu et rouge conformes à un vrai dos.' : 'couleurs entre les deux, sans conclure.'); S.vifdos = A.vivacite(k.s);
  R.dos = comparer(vd, ref.b, [...k.l.decale, ...k.l.differe], 'Vrai dos'); const v = juge(k.l), mou = false; poser('dosforme', v, v === 0 || v === .5 ? `dessin décalé par rapport à un vrai dos sur ${round(k.l.part * 100)} % de la surface.` : v == null ? 'écarts pas assez nets pour conclure. Refais le dos bien à plat.' : mou ? 'dessin du dos nettement plus flou que le recto.' : 'même dessin qu\'un vrai dos, bien net.');
}
const LIEU = { partout: 'sur toute la carte', dessin: 'sur l\'illustration', reste: 'autour de l\'illustration', aucun: 'nulle part' };
async function reflet(im, ou) {
  if (!clair) return poser('zone', null, 'refais d\'abord le recto.'); const moi = A.vueNette(clair.c, clair.s.H), k = A.chercher(im[0], moi, ou); const r = await A.reflets(im, moi, k.H); if (!r.ok) { delete S.reflet; return poser('zone', null, 'j\'ai perdu la carte pendant le mouvement. Bouge plus doucement.'); }
  S.reflet = { ou: r.ou, signe: r.signe }; const film = el('div', null, { className: 'vffilm' }); film.append(r.carte, ...r.vues); R.reflets = [film, el('p', 'En jaune : là où les couleurs changent avec l\'angle.', { className: 'mut' })];
  const pt = r.vif, vit = pt && pt.d > .006 && pt.d - pt.b > .006, lisse = pt && r.n >= 14 && r.dessin > .6 && pt.d < .002; if (cx().points) poser('scintille', !pt || r.n < 10 ? null : vit ? 1 : lisse ? .5 : null, !pt || r.n < 10 ? 'pas assez d\'images nettes en mouvement. Penche plus lentement.' : vit ? 'les points du holo s\'allument et s\'éteignent un par un, comme un vrai foil.' : lisse ? 'les couleurs glissent en arc-en-ciel lisse, sans points qui s\'allument. C\'est le défaut des autocollants holo.' : 'trop peu de mouvement pour trancher. Penche davantage la carte.');
  // Sans point visible, « pas les mêmes points » ne prouve rien
  if (lisse && !vit && cx().points && S.rep.empreinte?.v === 1) poser('empreinte', null, 'aucun point holo visible sur ta carte, rien à comparer.');
  const a = attendu(), t = a.map(x => LIEU[x]).join(' ou '), full = a.includes('partout'); if (!a.length) poser('zone', null, 'version inconnue au catalogue.'); else if (!r.ou) poser('zone', null, `reflets trop faibles ou trop mélangés pour conclure. Attendu : ${t}.`);
  else if (a.includes(r.ou)) poser('zone', 1, `${r.ou === 'aucun' ? 'pas de reflet coloré' : 'couleurs qui bougent ' + LIEU[r.ou]}, comme sur l'original.`); else if (r.ou === 'aucun') poser('zone', full ? .5 : null, `aucun reflet coloré vu. Attendu : ${full ? 'une carte holo' : t}. Refais-le avec le flash.`); else if (r.ou === 'partout' && collage(S.carte, r.ou)) poser('zone', .5, `ça brille sur toute la carte, texte compris. Sur l'original, ça brille ${t}. C'est ce que fait un autocollant holo collé dessus.`);
  else poser('zone', a.length === 1 && a[0] === 'aucun' && r.ou === 'partout' ? .5 : null, `reflets ${LIEU[r.ou]}, alors qu'on attend : ${t}.`);
  const l = refs()[cleRef()] || []; if (!r.ou || r.ou === 'aucun') return poser('motif', null, 'pas de motif à comparer.'); if (!l.length) return poser('motif', null, 'aucune vraie carte de cette série dans tes références.' + (cx().motif ? ' ' + cx().motif.replace(/ Compare quand même.*$/, '') : ''));
  const d = Math.min(...l.map(x => A.ecartSigne(x, r.signe))); poser('motif', d < .22 ? 1 : d > .5 ? .5 : null, d < .22 ? 'même type de motif que ta carte de référence.' : d > .5 ? 'motif différent de ta carte de référence.' : 'motif proche de ta référence, sans certitude.');
}
async function dosReflet(im) {
  let moi = clairDos; if (!moi) { const r = await image(DOS); if (!r) return; moi = toileDe(r.b); } const r = await A.reflets(im, moi, A.chercher(im[0], moi).H); if (!r.ok) return poser('dosbrille', null, 'j\'ai perdu le dos pendant le mouvement.');
  poser('dosbrille', r.ou === 'partout' ? .5 : r.ou === 'aucun' ? 1 : null, r.ou === 'partout' ? 'le dos renvoie des couleurs partout, un vrai dos ne le fait pas.' : r.ou === 'aucun' ? 'pas de reflet coloré, comme sur un vrai dos.' : 'reflets trop mélangés pour conclure.'); const f = el('div', null, { className: 'vffilm' }); f.append(r.carte, ...r.vues); (R.dos ??= []).push(f);
}
async function loupe(im) {
  const l = im.map(A.noirPlein).filter(x => x?.net && x.n > 700).sort((a, b) => b.n - a.n)[0], plein = l && l.ecart < 12 && l.teinte < 28 && l.n > 1500, points = l && im.map(A.noirPlein).filter(x => x?.net && x.n > 700 && x.ecart > 26 && x.teinte > 30).length > 1; // vu sur deux images au moins
  poser('noir', plein ? 1 : points ? .5 : null, !l ? 'lettres trop petites ou floues sur la vidéo : approche-toi plus.' : plein ? 'noir plein, sans points.' : points ? 'l\'intérieur des lettres semble fait de points.' : 'pas assez net pour trancher.');
  if (!cx().ancienne) return; const t = await A.trame(im[0]); poser('bord', !t.ok ? null : t.trame ? .5 : t.uni ? 1 : null, !t.ok ? 'pas assez net.' : t.trame ? 'points d\'impression dans une zone qui devrait être unie.' : t.uni ? 'couleur unie, sans points.' : 'pas assez net pour trancher.');
}
function lEpaisseur(im) { const R = im.map(A.epaisseur).filter(x => x.ok && x.e >= 9).map(x => x.r).sort((a, b) => a - b), r = R[R.length >> 1], u = R.length > 1 && R.at(-1) / R[0] < 1.25;
  poser('epais', !u ? null : r > 1.3 ? .5 : r > .8 && r < 1.2 ? 1 : null, !u ? 'mesure pas assez nette. Refais-la de plus près, les deux cartes bien collées côte à côte.' : r > 1.3 ? `${r.toFixed(1).replace('.', ',')} fois plus épaisse que ta vraie carte : une couche a sûrement été collée.` : r > .8 && r < 1.2 ? 'même épaisseur que ta vraie carte.' : r <= .8 ? 'plus fine que ta vraie carte. Vérifie que tu ne les as pas inversées.' : 'légèrement plus épaisse, sans conclure.'); }
// Une carte vieillit des deux côtés, et le téléphone voit les deux faces pareil : l'écart entre avant et dos ne dépend pas de la lumière
function accord() { const q = S.vif && S.vifdos ? S.vif / S.vifdos : null; if (q) poser('accord', q < 1.3 ? 1 : null, q > 1.75 ? 'l\'avant est plus vif que le dos. Le soleil peut l\'expliquer, donc ça ne compte pas contre la carte.' : q < 1.3 ? 'l\'avant et le dos ont la même vivacité.' : 'léger écart entre l\'avant et le dos, sans conclure.'); }
function laTranche(im) { const T = im.map(A.tranche).filter(t => t?.ok), l = [...T].sort((a, b) => b.creux - a.creux)[0];
  // Il faut que deux images au moins disent la même chose, et assez de détail pour séparer les couches
  const F = T.filter(t => t.e >= 14 && t.traits), louche = F.filter(t => t.traits > 1 || t.pos < .3 || t.pos > .7).length, bon = F.filter(t => t.traits === 1 && t.pos > .38 && t.pos < .62).length;
  poser('couche', louche > 1 ? .5 : bon > 1 && !louche ? 1 : null, louche > 1 ? 'je vois une couche en plus ou un trait sombre décalé : peut-être un faux recto collé sur une vraie carte.' : bon > 1 && !louche ? 'un seul trait sombre, bien au milieu.' : 'tranche pas assez nette pour compter les couches. Approche-toi encore.'); poser('tranche', l && l.creux > 18 ? 1 : null, !l ? 'tranche trop fine ou floue sur la vidéo.' : l.creux > 18 ? 'ligne sombre au milieu, comme sur une vraie.' : 'je ne vois pas la ligne sombre du milieu. La caméra ne suffit pas pour conclure.'); }
async function sachet(im) {
  const t = (await U.ocr(await createImageBitmap(im[0]), 'tout').catch(() => [])).map(l => l.texte).join(' '), v = document.createElement('canvas'), k = 440 / im[0].width; v.width = 440; v.height = im[0].height * k; v.getContext('2d').drawImage(im[0], 0, 0, v.width, v.height); v.className = 'vfsac'; R.sachet = [v];
  const fr = /\bFR\b/.test(t), code = /\d{8,}/.test(t.replace(/\s/g, '')); poser('sachet', code && (fr || S.carte?.id !== 'svp-085') ? 1 : null, t.length < 6 ? 'je n\'arrive pas à lire le carton.' : `${code ? 'code-barres lu' : 'code-barres pas lu'}${S.carte?.id === 'svp-085' ? fr ? ', « FR » présent' : ', « FR » pas trouvé : regarde dans l\'onglet du logo de tri' : ''}. Un bon sachet ne prouve pas que la carte est authentique.`);
}
async function etiquette(im) {
  const t = (await U.ocr(await createImageBitmap(im[0]), 'tout').catch(() => [])).map(l => l.texte), E = lireEtiquette(await U.ocr(await createImageBitmap(im[0]), 'etiquette').catch(() => []), im[0].height / im[0].width), brut = t.join(' '); if (!t.length) return poser('etiqcarte', null, 'étiquette illisible.');
  const g = E.so, n = E.ce || (brut.match(/\d{7,10}/g) || []).pop(); if (g) S.grad = g; if (n) S.num = n; if (!S.carte) return poser('etiqcarte', null, 'carte non reconnue.');
  const num = String(S.carte.localId).replace(/^0+/, ''), ok = new RegExp('(#|\\b)0*' + num.replace(/\W/g, '') + '\\b', 'i').test(brut), nom = nu(brut).includes(nu(S.carte.nom.split(' ')[0])); poser('etiqcarte', ok ? 1 : null, ok ? `numéro ${num} ${nom ? 'et nom ' : ''}retrouvé${nom ? 's' : ''} sur l'étiquette.` : `je n'ai pas retrouvé le numéro ${num} sur l'étiquette. Vérifie-le.`);
}
function leQR(t) {
  if (!t) return poser('etiqqr', null, 'pas de QR code lisible. Certains anciens slabs n\'en ont pas.'); let u; try { u = new URL(t.trim()); } catch {} const site = u && Object.keys(GRADEURS).find(k => GRADEURS[k][1].test(u.hostname.toLowerCase())), num = (t.match(/\d{6,}/g) || []).pop(); R.etiq = [el('p', 'Contenu du QR code : ' + t.slice(0, 160), { className: 'mut vflong' })];
  if (!site && S.grad && !GRADEURS[S.grad]) return poser('etiqqr', null, `je ne connais pas le site officiel de ${nomSoc(S.grad)} : je ne peux pas juger ce QR code.`); if (!site) return poser('etiqqr', 0, 'le QR code ne mène pas au site officiel d\'une société connue. Ne l\'ouvre pas.'); const n = S.num.replace(/\D/g, ''); S.grad = site; if (n && num && n !== num) return poser('etiqqr', .5, `le QR code contient ${num}, j'ai lu ${n} sur l'étiquette. Vérifie ce numéro.`); if (num) S.num = num;
  const psa = site === 'PSA' && /\/psa\/?$/i.test(u.pathname); poser('etiqqr', psa ? .5 : 1, psa ? 'adresse terminée par « /psa » : des collectionneurs l\'ont vu sur de faux slabs en 2026.' : `site officiel ${site}${num ? ', numéro ' + num : ''}.`);
}
// Deux images superposées, un curseur pour passer de ta carte à la référence
function comparer(photo, ref, zones, nom) {
  const w = el('div', null, { className: 'vfcmp' }), [a, b] = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = photo.width; c.height = photo.height; return c; }), g = a.getContext('2d'), k = photo.width / A.RL, P = new Path2D(); g.drawImage(photo, 0, 0); b.getContext('2d').drawImage(ref, 0, 0, b.width, b.height); for (const z of zones) P.rect(z.x * k, z.y * k, z.T * k, z.T * k); g.fillStyle = '#d11f2f55'; g.fill(P, 'nonzero');
  const r = el('input', null, { type: 'range', min: 0, max: 100, value: 0 }); r.setAttribute('aria-label', 'Passer de ta carte à la référence'); r.oninput = () => b.style.opacity = r.value / 100; b.style.opacity = 0; const t = el('div', null, { className: 'vfcap' }); t.append(el('span', 'Ta carte'), el('span', nom)); w.append(a, b); return [w, r, t];
}
