// Classeur numérique : les cartes à trouver en gris, celles que tu as en couleur avec leur état.
const CLE = 'pk-col', EN_LIGNE = 'https://estime-carte-pok-mon.vercel.app';
let U, box, cat, tri = 'tout', msg = '', col = lire();
function lire() { try { const c = JSON.parse(localStorage.getItem(CLE)); if (c && typeof c.e === 'object' && c.e && Array.isArray(c.p)) return c; } catch {} return { e: {}, p: [] }; }
function garder() { try { localStorage.setItem(CLE, JSON.stringify(col)); navigator.storage?.persist?.(); return true; } catch { msg = 'Plus de place sur cet appareil : ce changement n\'est pas enregistré. Supprime une photo de carte ajoutée.'; col = lire(); return false; } }
const el = (...a) => U.el(...a), bt = (t, c, f) => { const b = el('button', t, { type: 'button', className: c || '' }); b.onclick = f; return b; };
const net = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/δ/g, 'delta').replace(/☆/g, 'star').replace(/[^a-z0-9]+/g, ' ').trim();
const sections = () => cat.sections.map(s => ({ ...s, c: [...s.c, ...col.p.filter(p => p.sec === s.id)] }));
const cartes = () => sections().flatMap(s => s.c.map(c => ({ ...c, bloc: s.t })));
// '?' : la carte est là, son état reste à choisir
const etat = c => col.e[c.k] === '?' || U.CONDS[col.e[c.k]] ? col.e[c.k] : null, basse = c => etat(c) && !['NM', '?'].includes(etat(c)), dire = e => e === '?' ? 'État ?' : e;
const detail = c => [c.num && 'n° ' + c.num, c.v].filter(Boolean).join(', ');

async function catalogue() {
  const l = location.port === '8795' ? [EN_LIGNE + '/classeur-pikachu.json', '/classeur-pikachu.json'] : ['/classeur-pikachu.json'];
  for (const u of l) try { const r = await fetch(u, { cache: 'no-cache', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) }), j = r.ok && await r.json(); if (Array.isArray(j?.sections)) return j; } catch {}
  throw Error('classeur');
}
export async function monter(b, outils) {
  U = outils; box = b; cat ??= await catalogue(); dessiner();
  const h = /^#col=([\w-]+)$/.exec(location.hash); if (h) { history.replaceState(null, '', location.pathname); recevoir(h[1]); }
}

function dessiner() {
  const T = cartes(), n = T.filter(etat).length, b = T.filter(basse).length, F = { tout: () => true, manque: c => !etat(c), mieux: basse };
  const t = el('section', null, { className: 'cltete' }), g = el('div', null, { className: 'clchiffre' }), bar = el('div', null, { className: 'clbar' }), pl = el('i'); pl.style.width = 100 * n / T.length + '%'; bar.append(pl);
  g.append(el('strong', String(n)), el('span', `sur ${T.length} cartes`)); const f = el('div', null, { className: 'clfiltre', role: 'group' }); f.setAttribute('aria-label', 'Cartes affichées');
  for (const [k, nom, q] of [['tout', 'Toutes', T.length], ['manque', 'Manquantes', T.length - n], ['mieux', 'À améliorer', b]]) { const x = bt(null, '', () => { tri = k; dessiner(); }); x.append(el('span', nom), el('b', String(q))); x.setAttribute('aria-pressed', tri === k); f.append(x); }
  t.append(el('h2', 'Classeur ' + cat.nom), g, bar, f, bt('Ajouter une carte', 'main', ajouter));
  const m = el('p', msg, { className: 'clmsg', role: 'status' }); m.hidden = !msg; msg = '';
  const P = [t, m], S = sections().map(s => ({ ...s, vis: s.c.filter(F[tri]) })).filter(s => s.vis.length);
  if (S.length > 1) { const a = el('select', null, { className: 'claller' }); a.setAttribute('aria-label', 'Aller à un bloc'); a.append(el('option', 'Aller à un bloc…', { value: '' })); S.forEach(s => a.append(el('option', s.t, { value: s.id }))); a.onchange = () => { document.getElementById('cl-' + a.value)?.scrollIntoView({ block: 'start' }); a.value = ''; }; P.push(a); }
  for (const s of S) { const z = el('section', null, { className: 'clbloc', id: 'cl-' + s.id }), h = el('h3'), g2 = el('div', null, { className: 'clgrille' }); h.append(el('span', s.t), el('small', `${s.c.filter(etat).length} sur ${s.c.length}`)); s.vis.forEach(c => g2.append(poche(c))); z.append(h, g2); P.push(z); }
  if (!S.length) P.push(el('p', tri === 'mieux' ? 'Aucune carte à améliorer. Ici s\'affichent celles que tu as en dessous de Near Mint.' : 'Ton classeur est complet.', { className: 'clvide' }));
  P.push(bt('Transférer vers un autre appareil', 'clbas', transferer)); box.replaceChildren(...P);
}
function visuel(c, grand) {
  const w = el('span', null, { className: 'climg' }), rien = () => w.replaceChildren(el('span', c.n, { className: 'clsans' })); if (!c.img) { rien(); return w; }
  const i = el('img', null, { alt: '', loading: grand ? 'eager' : 'lazy', decoding: 'async', referrerPolicy: 'no-referrer' }); i.onerror = () => { if (grand && i.src !== c.img) i.src = c.img; else rien(); }; i.src = grand ? c.img.replace('/low.webp', '/high.webp') : c.img; w.append(i); return w;
}
function poche(c) {
  const e = etat(c), b = bt(null, 'clpoche' + (e ? '' : ' manque') + (basse(c) ? ' mieux' : ''), () => ouvrir(c)); b.dataset.k = c.k; const v = visuel(c); if (e) v.append(el('em', dire(e)));
  const l = el('span', null, { className: 'cllegende' }); l.append(el('b', c.s || 'Série inconnue'), el('span', detail(c) || c.n)); b.append(v, l);
  b.setAttribute('aria-label', `${c.n}, ${c.s || ''}, ${detail(c)}. ${e ? U.CONDS[e] || 'État à choisir' : 'Manquante'}`); return b;
}
function fenetre(titre, ...x) {
  const d = el('dialog', null, { className: 'cldlg' }), h = el('div', null, { className: 'cldh' }), f = bt('Fermer', 'small', () => d.close()); h.append(el('h2', titre), f); d.append(h, ...x); d.setAttribute('aria-label', titre);
  d.onclose = () => d.remove(); d.onclick = e => { if (e.target === d) d.close(); }; document.body.append(d); d.showModal(); return d;
}
function maj(c) { const y = scrollY; dessiner(); scrollTo(0, y); [...box.querySelectorAll('.clpoche')].find(b => b.dataset.k === c.k)?.focus({ preventScroll: true }); }
// Toucher une carte manquante l'ajoute tout de suite ; l'état se choisit ensuite.
function ouvrir(c) { const neuve = !etat(c); if (neuve) { col.e[c.k] = '?'; if (!garder()) { dessiner(); scrollTo(0, 0); return; } maj(c); } fiche(c, neuve); }
function fiche(c, neuve) {
  const g = el('div', null, { className: 'cletats', role: 'group' }); g.setAttribute('aria-label', 'État de ma carte'); let d;
  for (const [k, nom] of [...Object.entries(U.CONDS), ['', 'Je ne l\'ai pas']]) { const b = bt(nom, '', () => { if (k) col.e[c.k] = k; else delete col.e[c.k]; garder(); d.close(); maj(c); }); b.setAttribute('aria-pressed', (etat(c) || '') === k); g.append(b); }
  const v = visuel(c, true); v.classList.add('grand'); const X = [v, el('p', [c.s, detail(c)].filter(Boolean).join(', '), { className: 'mut' }), el('p', neuve ? 'Ajoutée. Quel est son état ?' : 'État de ta carte', { className: 'clq' }), g];
  if (c.perso) X.push(bt('Retirer du classeur', 'clbas', e => { const b = e.currentTarget; if (!b.dataset.sur) { b.dataset.sur = 1; b.textContent = 'Confirmer : retirer cette carte'; return; } col.p = col.p.filter(p => p.k !== c.k); delete col.e[c.k]; garder(); d.close(); dessiner(); }));
  d = fenetre(c.n, ...X);
}
function ajouter() {
  const q = el('input', null, { type: 'search', placeholder: 'Série, numéro ou version', autocomplete: 'off' }); q.setAttribute('aria-label', 'Chercher dans le classeur'); const l = el('div', null, { className: 'clliste' }), T = cartes().map(c => ({ c, x: net([c.n, c.s, c.num, String(c.num || '').replace(/^[A-Z]*0+/, ''), c.v, c.bloc].join(' ')) })); let d;
  const voir = () => { const m = net(q.value).split(' ').filter(Boolean), R = m.length ? T.filter(t => m.every(w => /^\d+$/.test(w) ? t.x.split(' ').includes(w) : t.x.includes(w))) : [];
    l.replaceChildren(...R.slice(0, 30).map(({ c }) => { const b = bt(null, 'clligne', () => { d.close(); ouvrir(c); }), w = el('span'); w.append(el('b', c.n), el('span', [c.s, detail(c)].filter(Boolean).join(', '))); b.append(visuel(c), w, el('em', dire(etat(c)) || '')); return b; }));
    if (m.length && !R.length) l.append(el('p', 'Rien de ce nom dans le classeur.', { className: 'mut' })); if (R.length > 30) l.append(el('p', `Et ${R.length - 30} autres. Précise ta recherche.`, { className: 'mut' })); };
  q.oninput = voir; d = fenetre('Ajouter une carte', q, l, bt('Elle n\'est pas dans la liste', 'clbas', () => { d.close(); creer(); })); d.classList.add('haut'); q.focus();
}
async function reduire(f) { const b = await createImageBitmap(f), k = Math.min(1, 420 / b.width), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .78); }
function creer() {
  const f = el('form', null, { className: 'clform' }), ch = (t, x) => { const w = el('label', t); w.append(x); f.append(w); return x; }, t = (v, p) => el('input', null, { type: 'text', value: v, placeholder: p, maxLength: 80 });
  const n = ch('Nom', t(cat.nom, '')), s = ch('Série', t('', 'Promo SM')), u = ch('Numéro', t('', 'SM109')), v = ch('Version', t('', 'Reverse, tampon King Jouet…')), z = ch('Ranger dans', el('select')); cat.sections.forEach(x => z.append(el('option', x.t, { value: x.id }))); if (cat.sections.some(x => x.id === 'excl')) z.value = 'excl';
  const e = ch('État', el('select')); e.append(el('option', 'Je ne l\'ai pas', { value: '' })); for (const k in U.CONDS) e.append(el('option', U.CONDS[k], { value: k })); e.value = 'NM'; const i = ch('Photo (facultatif)', el('input', null, { type: 'file', accept: 'image/*' })), er = el('p', '', { className: 'bad', role: 'alert' }), ok = el('button', 'Ajouter au classeur', { type: 'submit', className: 'main' }); f.append(er, ok); n.required = true; let d;
  f.onsubmit = async ev => { ev.preventDefault(); ok.disabled = true; er.textContent = ''; let img; try { if (i.files[0]) img = await reduire(i.files[0]); } catch { er.textContent = 'Cette photo est illisible. Essaie avec une autre.'; ok.disabled = false; return; }
    const c = { k: 'p' + Date.now().toString(36), n: n.value.trim() || cat.nom, s: s.value.trim(), num: u.value.trim(), v: v.value.trim(), sec: z.value, perso: 1 }; if (img) c.img = img; col.p.push(c); if (e.value) col.e[c.k] = e.value; const bon = garder(); d.close(); tri = 'tout'; dessiner(); if (bon) [...box.querySelectorAll('.clpoche')].find(b => b.dataset.k === c.k)?.scrollIntoView({ block: 'center' }); else scrollTo(0, 0); };
  d = fenetre('Nouvelle carte', f);
}
// --- Transfert entre le téléphone et le Mac : tout est dans le lien, rien n'est envoyé à un serveur ---
const coder = () => { const o = new TextEncoder().encode(JSON.stringify({ e: col.e, p: col.p.map(({ img, ...c }) => /^https:/.test(img || '') ? { ...c, img } : c) })); let s = ''; o.forEach(x => s += String.fromCharCode(x)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
function decoder(t) { const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))), e = {}, S = new Set(cat.sections.map(s => s.id)), x = v => String(v || '').slice(0, 80);
  for (const k in o.e) if (/^[\w.~-]{1,60}$/.test(k) && typeof o.e[k] === 'string' && (o.e[k] === '?' || Object.hasOwn(U.CONDS, o.e[k]))) e[k] = o.e[k];
  return { e, p: (Array.isArray(o.p) ? o.p : []).slice(0, 500).filter(c => c && /^p[a-z0-9]{1,20}$/.test(c.k)).map(c => ({ k: c.k, n: x(c.n) || cat.nom, s: x(c.s), num: x(c.num), v: x(c.v), sec: S.has(c.sec) ? c.sec : cat.sections.at(-1).id, perso: 1 })) }; }
function recevoir(t) {
  let r; try { r = decoder(t); } catch { fenetre('Lien illisible', el('p', 'Le lien est incomplet. Recopie-le en entier depuis l\'autre appareil.')); return; }
  const n = Object.keys(r.e).length; let d; d = fenetre('Recevoir un classeur', el('p', `Ce lien contient ${n} carte${n > 1 ? 's' : ''} avec ${n > 1 ? 'leur' : 'son'} état. Elles s'ajoutent aux tiennes. Si une carte est des deux côtés, c'est l'état du lien qui est gardé.`), bt('Ajouter à mon classeur', 'main', () => { Object.assign(col.e, r.e); for (const c of r.p) if (!col.p.some(p => p.k === c.k)) col.p.push(c); if (garder()) msg = 'Classeur reçu.'; d.close(); dessiner(); scrollTo(0, 0); }));
}
function transferer() {
  const n = Object.keys(col.e).length, u = EN_LIGNE + '/#col=' + coder(), r = el('p', '', { className: 'mut', role: 'status' }), i = el('input', null, { type: 'text', placeholder: 'Colle le lien ici', autocomplete: 'off' }); i.setAttribute('aria-label', 'Lien reçu'); let d;
  d = fenetre('Transférer le classeur', el('p', 'Copie le lien, envoie-le-toi, puis colle-le au même endroit dans l\'appli de l\'autre appareil. Tes photos ajoutées ne partent pas avec.'), bt('Copier le lien', 'main', async () => { try { await navigator.clipboard.writeText(u); r.textContent = `Lien copié : ${n} carte${n > 1 ? 's' : ''}.`; } catch { i.value = u; i.select(); r.textContent = 'Copie le lien affiché ci-dessous.'; } }), r, i, bt('Recevoir ce lien', '', () => { const m = /#col=([\w-]+)/.exec(i.value); if (!m) { r.textContent = 'Colle d\'abord un lien de classeur.'; return; } d.close(); recevoir(m[1]); }));
}
