// Les sociétés de gradation, et la lecture de leurs étiquettes. Vérifié le 30/12/2026 sur de vraies photos de boîtiers vendus en boutique.
// Code : [nom affiché, pays, ce qu'on lit en toutes lettres (majuscules, sans espaces), sigle seul sur sa ligne, page de vérification, site du QR code]
const S = (site, ...h) => [site, new RegExp(`(^|\\.)(${h.join('|').replace(/\./g, '\\.')})$`)];
export const SOCIETES = {
  PSA: ['PSA', 'États-Unis', /PROFESSIONALSPORTSAUTH/, /^PSA$/, ...S('https://www.psacard.com/cert/', 'psacard.com')],
  PCA: ['PCA', 'France', /PCAGRADE|PROFESSIONALCARDSAUTHENTICATOR/, /^PCA$/, ...S('https://www.pcagrade.com/', 'pcagrade.com')],
  CCC: ['CCC', 'France', /C{2,4}[GCO]?[RC]A?DING/, /^CCC$/, ...S('https://cccgrading.com/fr/verification-carte-ccc', 'cccgrading.com')],
  CollectAura: ['Collect Aura', 'France', /COLLECTAUR/, null, ...S('https://www.collectaura.com/en/pages/check-the-authenticity-of-a-card', 'collectaura.com')],
  CGC: ['CGC', 'États-Unis', /CERTIF\w{2,3}GUARANT|CGCUNIVERSAL|CGCCARDS|CGCTRADING/, /^\w{0,2}CGC$/, ...S('https://www.cgccards.com/certlookup/', 'cgccards.com', 'cgcgrading.com', 'cgccomics.com')],
  BGS: ['BGS (Beckett)', 'États-Unis', /BECKET/, /^(BGS|BVG)$/, ...S('https://www.beckett.com/grading/card-lookup', 'beckett.com')],
  SGC: ['SGC', 'États-Unis', /SPORTSCARDGUARANTY/, /^SGC$/, ...S('https://gosgc.com/cert-code-lookup', 'gosgc.com', 'sgccard.com')],
  Pure: ['Pure Grading', 'France', /PUREGRADING/, null, ...S('https://app.puregrading.com/authenticite', 'puregrading.com')],
  MTG: ['MTG Grade', 'France', /MTGGRADE/, null, ...S('https://www.mtggrade.com/verifier-carte', 'mtggrade.com')],
  SFG: ['SFG', 'France', /SOCI[EÉ]T[EÉ]FRAN\w{1,3}ISEDEGRAD|SFG[0O]\d{5}/, /^S[EF][GLB]$/],
  Prograding: ['Prograding', 'France', /PROGRADING/, null],
  ACE: ['ACE', 'Royaume-Uni', /ACEGRADING/, /^ACE$/, ...S('https://acegrading.com/cert/', 'acegrading.com')],
  TAG: ['TAG', 'États-Unis', /TAGGRADING|TECHNICALAUTHENTICATION/, /^TAG$/, ...S('https://my.taggrading.com/card/', 'taggrading.com')],
  AGS: ['AGS', 'États-Unis', /AUTOMATEDGRADING|ROBOGRADING|AGSCARD/, /^AGS$/, ...S('https://agscard.com/cert-lookup', 'agscard.com')],
  GMA: ['GMA', 'États-Unis', /GMAGRADING/, /^GM[AE]$/, ...S('https://gmagrading.com', 'gmagrading.com')],
  HGA: ['HGA', 'États-Unis', /HYBRIDGRADING/, /^HGA$/],
  RCG: ['RCG', 'États-Unis', /REVOLUTIONCARDGRADING/, /^RCG$/],
  AP: ['AP Grading', 'Allemagne', /APGRADING/, null, ...S('https://check.apgrading.de', 'apgrading.de', 'apgrading.net')],
  AOG: ['AOG', 'Allemagne', /ABSOLUTEOBJECTIVE|AOGGRADING/, /^AOG$/],
  GSG: ['GSG', 'Allemagne', /GOLDSTANDARDGRADING|GSGRADING/, /^(GSG|GS)$/, ...S('https://gs-grading.com', 'gs-grading.com', 'popreport.de')],
  PGS: ['PGS Platin', 'Allemagne', /PLATIN-?GRADING/, /^PGS$/, ...S('https://platin-grading.de', 'platin-grading.de')],
  GRAAD: ['GRAAD', 'Italie', /GRADEAUTHORITY/, /^GRAAD$/],
  EG: ['European Grading', 'Espagne', /EUROPEANGRADING/, null],
  BCG: ['BCG', 'Belgique', /BELGIANCARDGRADING/, /^BCG$/],
  UGS: ['UGS', 'Pays-Bas', /UGSGRADING/, /^UGS$/],
  Majesty: ['Majesty', 'Royaume-Uni', /MAJESTYGRADING/, null, ...S('https://www.majestygrading.com', 'majestygrading.com')],
  KSA: ['KSA', 'Canada', /KSACERTIF|KSAGRADING/, /^KSA$/, ...S('https://www.ksagrading.com/pages/verification', 'ksagrading.com')],
  MNT: ['MNT', 'Canada', /MNTGRADING/, null, ...S('https://mntgrading.com/verification-lookup', 'mntgrading.com')],
  ARS: ['ARS', 'Japon', /ARSGRADING|ARS\d{1,2}\+?\/10/, /^ARS$/],
  BRG: ['BRG', 'Corée du Sud', /BRGGRADING|BREAKGRADING/, /^BRG$/],
  CCIC: ['CCIC', 'Chine', /CHINACERTIFICATION/, /^CCIC$/],
  Zeagley: ['Zeagley', 'États-Unis', /ZEAGLEY/, null, ...S('https://zeagley.com', 'zeagley.com')],
  ARK: ['ARK', 'Australie', /ARKGRADING/, null, ...S('https://arkgrading.com.au', 'arkgrading.com.au')] };
export const nomSoc = s => SOCIETES[s]?.[0] || s;
// Même forme que l'ancienne liste du vérificateur : [page, site attendu dans le QR code]
export const GRADEURS = Object.fromEntries(Object.entries(SOCIETES).filter(([, s]) => s[4]).map(([k, s]) => [k, [s[4], s[5]]]));

const maj = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase(), colle = t => maj(t).replace(/[^A-Z0-9+\-/.]/g, '');
const chiffre = t => { t = t.trim().replace(',', '.').replace(/^([5-9])5$/, '$1.5'); if (/^(10\s*\+|\+\s*10)$/.test(t)) return '10+'; return /^(10|[1-9](\.5)?)$/.test(t) ? t : /^10\.0$/.test(t) ? '10' : /^[1-9]\.0$/.test(t) ? t[0] : ''; };
// Mot de la note, en anglais, en français, en allemand
const MOTS = /^(BLACKLABEL|GOLDLABEL|PRISTINE|PERFECT|PARFAIT|GEM-?M(IN)?T|NM-?\/?-?(MT|MINT)|MINT|MLMINT|MINR|MNT|M\.?MINT|NEARMINT|NM|EX-?MT|EXCELLENT|EX|VG-?EX|VERYGOOD|VG|GOOD|FAIR|POOR|PR|NEUF(SUP)?|PR\.?DUNEUF|PROCHEDUNEUF|EXC\.?-?NEARMINT|EXC|BON|MOYEN|AUTHENTI(C|QUE))\+?$/;
// La note que vaut le mot, quand le chiffre n'a pas pu être lu (étiquettes dorées)
const VAUT = { PSA: { 'GEM-?M(IN)?T': 10, MINT: 9, 'NM-?MT\\+': 8.5, 'NM-?MT': 8, NM: 7, 'EX-?MT': 6, EX: 5 }, CGC: { 'P?R?I?STIN\\w?': 10, 'GEMMINT': 10, 'MINT\\+': 9.5, MINT: 9, 'NM/MINT\\+': 8.5, 'NM/MINT': 8, 'NEARMINT\\+': 7.5, NEARMINT: 7 }, PCA: { NEUFSUP: 10, GEMMINT: 10, NEUF: 9.5, MINT: 9.5, PROCHEDUNEUF: 9, NEARMINT: 9 }, BGS: { PRISTINE: 10, GEMMINT: 9.5, MINT: 9 }, CollectAura: { GEMMINT: 10, 'MINT\\+': 9.5, MINT: 9 }, ACE: { GEMMINT: 10, MINT: 9 } };
VAUT.AGS = { ...VAUT.PSA, 'MINT\\+': 9.5 }; VAUT.GMA = VAUT.PSA;
// Longueur habituelle du numéro de certificat
const LONG = { PSA: [7, 9], PCA: [7, 8], CCC: [9, 9], CGC: [10, 13], BGS: [8, 10], SGC: [7, 7], Pure: [6, 6], ACE: [5, 8], AGS: [8, 8], GMA: [9, 9], PGS: [6, 6] };

// E : lignes { texte, x, y, l, h } en part de l'image, r : hauteur / largeur de la photo
export function lireEtiquette(E, r = 1) {
  const L = E.map(e => ({ t: e.texte.trim(), m: maj(e.texte).trim(), c: colle(e.texte), x: e.x + e.l / 2, y: (e.y + e.h / 2) * r, h: e.h * r, l: e.l })), tout = L.map(e => e.c).join(' ');
  const res = { so: '', no: '', ce: '', num: '', sur: false }, ligne = q => L.find(e => q.test(e.c));
  // 1. La société : son nom en toutes lettres, puis son sigle seul sur une ligne
  for (const [k, s] of Object.entries(SOCIETES)) if (s[2].test(tout)) { res.so = k; res.sur = true; break; }
  if (!res.so) for (const [k, s] of Object.entries(SOCIETES)) if (s[3] && L.some(e => s[3].test(e.c.replace(/[^A-Z]/g, '')) && (!/\d/.test(e.c) || /^[A-Z]{3,5}-?\d{6,}$/.test(e.c)))) { res.so = k; res.sur = true; break; }
  const mots = L.filter(e => MOTS.test(e.c)), longs = L.filter(e => !/[/©]/.test(e.t)).map(e => ({ e, n: /^(?:PSA|PCA|CCC|CGC|BGS|SGC|AGS|GMA|ACE|PGS|TAG)?[^A-Z\d]*(\d{5,13})[^A-Z\d]*$/.exec(e.m.replace(/(\d) (?=\d)/g, '$1'))?.[1] })).filter(q => q.n);
  // 2. Sinon, la mise en page : beaucoup d'étiquettes n'ont qu'un logo dessiné
  if (!res.so) {
    const c = ligne(/CENT(ER|RE)ING|CENTRAGE/), u = ligne(/SURF/), g = ligne(/EDGES|COTES/), o = ligne(/C[OC]RNERS|COINS/), pres = (a, b) => a && b && Math.abs(a.y - b.y) < Math.max(a.h, b.h) * .8, der = longs.map(q => q.n.length);
    if (c && (u || g || o)) res.so = /CENTRAGE|COTES/.test(tout) ? 'CCC' : pres(c, u) && (pres(c, g) || pres(c, o)) ? 'Pure' : pres(c, u) ? der.some(n => n > 5) ? '' : 'MTG' : pres(c, o) ? der.includes(9) ? 'CCC' : der.includes(6) ? 'PGS' : 'BGS' : '';
    else {
      const gem = /GEM-?MT(?!\w)|NM-MT|EX-MT|VG-EX/.test(tout), n8 = longs.find(q => /^000\d{5}$/.test(q.n)), diese = L.some(e => /^#/.test(e.t));
      if (n8 && (gem || mots.length)) res.so = 'AGS'; else if (longs.some(q => /^80\d{7}$/.test(q.n))) res.so = 'GMA'; else if (gem || diese && mots.length && der.some(n => n === 8 || n === 9)) res.so = 'PSA'; else if (mots.length && der.some(n => n === 6 || n === 7) && L.some(e => /^(19|20)\d\d/.test(e.t))) res.so = 'ACE';
    }
  }
  // 3. La note : le chiffre seul le plus gros, plutôt à côté de son mot (Mint, Neuf…)
  const bas = Math.max(...mots.map(e => e.y + e.h * 1.5), ...(res.so ? [] : [0])), C = L.map(e => ({ e, n: chiffre(e.t) })).filter(q => q.n).map(q => { const v = mots.some(w => Math.abs(w.x - q.e.x) < .16 && Math.abs(w.y - q.e.y) < (q.e.h + w.h) * 1.1); return { ...q, s: q.e.h * (v ? 3 : 1) * (mots.length && q.e.y > bas + q.e.h ? .2 : 1) }; }).sort((a, b) => b.s - a.s);
  const h0 = [...L].sort((a, b) => a.h - b.h)[L.length >> 1]?.h || 0; if (C[0] && (C[0].s > h0 * 1.25 || res.so && C.length === 1)) res.no = C[0].n;
  if (!res.no && VAUT[res.so]) for (const [q, n] of Object.entries(VAUT[res.so])) if (L.some(e => new RegExp('^' + q + '$').test(e.c))) { res.no = String(n); break; }
  if (/AUTHENTI(QUE|C)(\s|$)/.test(tout) && (!res.no || L.some(e => e.c === 'A'))) res.no = 'A';
  // Les 10 à part : le mot écrit dessous les distingue. special : reste à voir la couleur, dorée ou noire
  const dit = q => L.some(e => q.test(e.c)); if (res.no === '10+' && res.so !== 'PCA') res.no = '10';
  if (res.no === '10' || !res.no || res.no === '10+') {
    if (res.so === 'PCA' && dit(/^COLLECTOR$/)) res.no = '10+'; else if (/BLACKLABEL/.test(tout) && /^(CCC|BGS)$/.test(res.so)) res.no = '10BL'; else if (res.so === 'CGC' && dit(/^PERFECT/)) res.no = '10PF'; else if (/^(CGC|SGC|TAG)$/.test(res.so) && dit(/^PRISTINE/)) res.no = '10P';
    else if (res.so === 'CCC' && dit(/^(PARFAIT|PRISTINE)$/) || res.so === 'BGS' && (res.no === '10' || dit(/^PRISTINE$/))) { res.no = '10GL'; res.special = L.find(e => /^(PARFAIT|PRISTINE)$/.test(e.c)) || null; }
  }
  // 4. Le certificat
  const sfg = /SFG[0O\d]{6}/.exec(tout.replace(/ /g, '')); if (res.so === 'SFG') res.ce = sfg ? 'SFG' + sfg[0].slice(3).replace(/O/g, '0') : ''; else { const [a, b] = LONG[res.so] || [6, 13]; res.ce = (longs.find(q => q.n.length >= a && q.n.length <= b) || {}).n || ''; }
  // 5. Le numéro de la carte
  for (const q of [/(?:^|[\s-])([A-Z]{0,5}\d{1,3}\s*\/\s*[A-Z]{0,5}\d{2,3})(?!\d)/, /#\s*([A-Z]{0,5}\d{1,3})(?!\d)/, /[A-Z\d]\s?-\s?((?:TG|GG|SV|RC|SWSH|SM|XY|BW)?\d{1,3})$/]) { const e = L.map(e => q.exec(e.m)).find(Boolean); if (e) { res.num = e[1].replace(/\s/g, ''); break; } }
  return res;
}
