// Mémoire commune : la même collection sur le Mac et sur le téléphone.
// Chaque appareil garde aussi une copie de la dernière version commune (s.base). En la comparant à la sienne et à celle
// en ligne, on sait ce qui a changé de chaque côté : rien ne se perd, même après des changements hors connexion.

// Le résumé d'une photo est gardé : la relire en entier à chaque changement bloquait l'écran du téléphone
const SIGS = new Map(), calc = s => { let h = 7; for (let i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) | 0; return s.length + ':' + h; };
export const sig = s => { if (s.length < 5000) return calc(s); let r = SIGS.get(s); if (!r) { if (SIGS.size > 300) SIGS.clear(); SIGS.set(s, r = calc(s)); } return r; };

const resume = x => x.img ? { ...x, img: sig(x.img) } : x, ligne = x => Object.entries({ ...resume(x), ...(x.df ? { df: x.df.map(resume) } : {}), ...(x.m3 ? { m3: x.m3.map(sig) } : {}) }).filter(([, v]) => v !== undefined && v !== '').sort(([a], [b]) => a < b ? -1 : 1);
// Collection mise à plat : une ligne par état, prix noté, carte ajoutée et classeur. Une photo y est résumée.
export function aplat(c) {
  const o = {};
  for (const k in c.e) o['e:' + k] = c.e[k];
  for (const k in c.m) o['m:' + k] = c.m[k] + '|' + (c.d?.[k] || ''); // le prix et le jour où il a été noté vont ensemble
  for (const x of c.c) o['c:' + x.id] = x.pk || x.h?.length ? JSON.stringify([x.n, x.pk || '', x.h || []]) : x.n;
  for (const x of c.p) o['p:' + x.k] = JSON.stringify(ligne(x));
  if (c.t) o['t:tel'] = 1; // un téléphone est déjà relié
  for (const x of c.o || []) o['o:' + x.k] = JSON.stringify(ligne(x)); // cartes gradées et objets scellés
  return o;
}
export const pareil = (a, b) => { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(x => a[x] === b[x]); };

// Réunit les deux côtés. base vaut null à la première liaison : tout s'ajoute, et la version commune l'emporte en cas de désaccord.
export function reunir(base, moi, eux, A = aplat(moi), B = aplat(eux)) {
  const z = base || {}, pris = k => {
    const b = z[k], l = A[k], r = B[k];
    if (l === r || r === b) return moi;
    if (l === b) return eux;
    if (l === undefined) return eux; // retiré ici, modifié là-bas : on garde la carte
    if (r === undefined) return moi;
    return base ? moi : eux;
  };
  const R = { e: {}, m: {}, d: {}, p: [], c: [], o: [] }, U = [...new Set([...Object.keys(B), ...Object.keys(A)])];
  for (const k of U) {
    const t = k[0], i = k.slice(2), s = pris(k);
    if (t === 't') { R.t = 1; continue; }
    if (t === 'e' || t === 'm') { if (s[t][i] !== undefined) R[t][i] = s[t][i]; if (t === 'm' && s.d?.[i]) R.d[i] = s.d[i]; }
    else { const x = (s[t] || []).find(x => (t === 'c' ? x.id : x.k) === i); if (x) R[t].push(x); }
  }
  // Une carte ajoutée dans un classeur que l'autre appareil vient de supprimer : le classeur revient avec elle
  for (const x of R.p) if (x.cl && !R.c.some(c => c.id === x.cl)) R.c.push([...moi.c, ...eux.c].find(c => c.id === x.cl) || { id: x.cl, n: 'Classeur' });
  return R;
}

const MOTS = { code: 'Ce code n\'est pas le bon.', memoire: 'La mémoire commune n\'est pas encore ouverte.', taille: 'Trop de photos ajoutées pour la mémoire commune.' };
// Accepte le code seul ou le lien complet du QR code
export const codeNet = t => String(t || '').replace(/^.*#relier=/s, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const codeVu = t => t.replace(/(.{4})(?=.)/g, '$1-');

// Les lots passent par le même échange, avec leurs propres règles : o.doc, o.aplat, o.reunir, o.propre, o.avant (ce qui part d'abord), o.delai, o.retour, o.repos.
// o.lire() : collection de cet appareil, o.poser(R, s) : l'enregistre, o.nettoyer(x) : vérifie ce qui arrive, o.dire() : état à afficher
export function lien(o) {
  const plat_ = o.aplat || aplat, unir = o.reunir || reunir;
  let actif = null, encore = false, minuteur = 0, vu = 0;
  const M = { etat: '', erreur: '', quand: 0 };
  async function appel(s, corps) {
    const r = await fetch('/memoire', { method: corps ? 'POST' : 'GET', body: corps, cache: 'no-store', signal: AbortSignal.timeout(50000), keepalive: !!corps && corps.length < 50000,
      headers: { 'X-Estimateur': '1', 'X-Format': '8', 'X-Code': s.code, ...(o.doc ? { 'X-Doc': o.doc } : {}), ...(s.v ? { 'X-Version': s.v } : {}) } });
    if (r.status === 412) return { conflit: 1 };
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(MOTS[r.status === 413 ? 'taille' : j.erreur] || 'La mémoire commune ne répond pas. Nouvel essai automatique.');
    return j;
  }
  const propre = o.propre || (c => o.nettoyer({ e: c.e, m: c.m, d: c.d, p: c.p, c: c.c, o: c.o, t: c.t || o.tel }));
  async function tour(lecture) {
    if (o.lire().s?.code) await o.avant?.();
    for (let n = 0; n < 5; n++) {
      const s = o.lire().s; if (!s?.code) return;
      let A = propre(o.lire());
      if (lecture || !s.v || !s.base) {
        const r = await appel(s); vu = Date.now(); if (o.lire().s?.code !== s.code) return;
        if (r.vide) { if (s.v) throw Error('La mémoire commune a été effacée. Ta collection reste sur cet appareil.'); }
        else if (!r.pareil) {
          const eux = o.nettoyer(r.col); o.poser(unir(s.base, o.lire(), eux, plat_(propre(o.lire())), plat_(eux)), { code: s.code, v: r.v, base: plat_(eux) });
          A = propre(o.lire());
        }
      }
      const t = o.lire().s, plat = plat_(A); if (t.base && pareil(plat, t.base)) return;
      const r = await appel(t, JSON.stringify(A)); if (o.lire().s?.code !== s.code) return;
      if (r.conflit) { lecture = true; if (!t.v) o.poser(null, { code: t.code }); continue; }
      o.poser(null, { code: t.code, v: r.v, base: plat });
      if (pareil(plat_(propre(o.lire())), plat)) return;
      lecture = false;
    }
    throw Error('La mémoire commune est occupée. Nouvel essai automatique.');
  }
  // Un seul échange à la fois : un changement fait pendant l'échange part juste après
  M.synchro = (lecture = true) => {
    clearTimeout(minuteur); minuteur = 0;
    if (!o.lire().s?.code) return Promise.resolve();
    if (actif) { encore ||= !lecture; return actif; }
    M.etat = 'cours'; o.dire();
    return actif = tour(lecture).then(() => { M.etat = 'ok'; M.erreur = ''; M.quand = Date.now(); }, e => { M.etat = 'erreur'; M.erreur = /^(La mémoire|Ce code|Trop)/.test(e.message) ? e.message : 'Pas de connexion : tes changements partiront plus tard.'; })
      .then(() => { actif = null; o.dire(); if (encore) { encore = false; M.bientot(); } });
  };
  M.bientot = () => { if (o.lire().s?.code) { clearTimeout(minuteur); minuteur = setTimeout(() => M.synchro(false), o.delai?.() ?? 3000); } };
  // En quittant l'appli, ce qui attend part tout de suite. En revenant, on relit l'autre appareil.
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (minuteur) M.synchro(false); } else if ((o.retour || o.visible)() && Date.now() - vu > (o.repos || 5000)) M.synchro(); });
  setInterval(() => { if (o.visible() && !minuteur) M.synchro(); }, 60000);
  return M;
}
