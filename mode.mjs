// Mode classeur : le classeur en 3D, à feuilleter au doigt, à la souris ou avec les flèches. Même contenu que la liste.
// Rien ne bouge en continu : seules les pages visibles existent.
import { tissu } from './classeurs.mjs';
// Emblèmes brodés, un par élément : dessins originaux, dans un carré de 100
const MOTIFS = {
  eclair: '<path d="M60 8 24 56h22l-8 36 40-52H54z"/>', flamme: '<path d="M52 8c4 18 24 26 24 50a26 26 0 0 1-52 0c0-12 7-18 11-28 4 6 6 9 7 14 8-9 11-21 10-36z"/><path class="t" d="M50 52c2 9 11 12 11 22a11 11 0 0 1-22 0c0-9 8-12 11-22z"/>',
  vague: '<path d="M8 62c14-2 18-34 42-38 20-3 34 12 32 28-6-10-20-12-26-3-7 11 6 21 36 15-8 18-26 24-44 24-20 0-34-8-40-26z"/><circle cx="78" cy="22" r="5"/><circle cx="64" cy="12" r="3.500"/>', givre: '<path d="M50 6 60 30 86 28 70 50 86 72 60 70 50 94 40 70 14 72 30 50 14 28 40 30z"/><path class="t" d="M50 34 64 50 50 66 36 50z"/>',
  feuille: '<path d="M84 12C40 10 14 30 16 62c0 8 3 14 7 18C34 58 48 44 66 34 50 50 38 64 31 86c30 6 60-14 53-74z"/>', spirale: '<path d="M88 20C70 6 40 8 26 28s-6 46 16 50 38-16 28-32-30-10-28 4c1 7 8 9 12 5 2 8-10 12-17 4-9-11 2-29 20-28 20 1 30 22 22 42-4 10-11 16-19 20 26-2 44-26 40-50-1-9-3-15-12-23z"/>',
  mont: '<path d="M6 82 36 24l16 28 10-16 32 46z"/><path class="t" d="M36 24 25 46l9-4 6 7 7-6z"/>', plume: '<path d="M86 10C54 10 26 26 20 56l-8 32 8 2 6-18c34 2 58-20 60-62z"/><path class="t" d="M74 24C54 34 38 48 28 68l4 1c12-18 26-32 42-45z"/>',
  oeil: '<path d="M6 50C22 26 36 18 50 18s28 8 44 32C78 74 64 82 50 82S22 74 6 50z"/><circle class="t" cx="50" cy="50" r="19"/><circle cx="50" cy="50" r="9"/>', lune: '<path d="M62 8a43 43 0 1 0 30 62A36 36 0 0 1 62 8z"/><path d="m76 26 4 10 10 4-10 4-4 10-4-10-10-4 10-4z"/>',
  fleur: '<circle cx="50" cy="26" r="17"/><circle cx="73" cy="43" r="17"/><circle cx="64" cy="70" r="17"/><circle cx="36" cy="70" r="17"/><circle cx="27" cy="43" r="17"/><circle class="t" cx="50" cy="51" r="11"/>', acier: '<path d="M50 6 88 28v44L50 94 12 72V28z"/><path class="t" d="M50 32 66 41v18L50 68 34 59V41z"/>', etoile: '<path d="M50 6 61 39 94 50 61 61 50 94 39 61 6 50 39 39z"/>' };
let nC = 0; const net = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
// Le titre se coupe en trois lignes au plus et prend la taille qui remplit la couverture
function lignes(t, max) { const L = ['']; for (const m of t.split(/\s+/)) { const l = L.at(-1); if (l && (l + ' ' + m).length > max) L.push(m); else L[L.length - 1] = l ? l + ' ' + m : m; } if (L.length > 3) { L.length = 3; L[2] = L[2].slice(0, max - 1) + '…'; } return L; }
export function couverture(el, { nom, pk }, mini) {
  const c = el('div', null, { className: 'mccouv' + (mini ? ' mini' : '') }), z = tissu(pk), k = 'br' + ++nC, seul = !pk, serie = /^set:/.test(pk || ''); for (const p of ['fond', 'reflet', 'fil']) c.style.setProperty('--' + p, z[p]);
  const ecu = !seul && !(mini && serie), texte = !mini || !ecu, L = texte ? lignes(nom || 'Classeur', mini || seul ? 9 : 13) : [], T = Math.min(mini ? 58 : 46, 232 / (Math.max(...L.map(l => l.length), 1) * .66)), cy = mini ? 200 : 158, y0 = ecu ? 300 - (L.length - 1) * T * .25 : 200 - (L.length - 1) * T * .55 + T * .35;
  // Point satiné : un fil clair et un fil sombre, couchés en biais
  const fil = (id, a, f) => `<pattern id="${k}${id}" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(${a})"><rect width="3.2" height="3.2" fill="${f}"/><path d="M0 .5h3.2" stroke="#fff" stroke-opacity=".38"/><path d="M0 2.500h3.2" stroke="#000" stroke-opacity=".32"/></pattern>`;
  const s = el('span', null, { className: 'mcbrode' }), brod = z.motif === 'eclair' ? '#ffd23c' : z.fil;
  s.innerHTML = `<svg viewBox="0 0 300 400" aria-hidden="true"><defs>${fil('a', 28, z.fil)}${fil('b', -34, brod)}${fil('c', 62, z.ecu)}</defs>` + (ecu ? `<g transform="translate(162 ${cy}) scale(${mini ? 1.42 : 1})"><circle r="82" fill="#000" opacity=".28" cy="4"/><circle r="78" fill="${z.ecu}"/><circle r="78" fill="url(#${k}c)" opacity=".5"/><circle r="78" fill="none" stroke="${brod}" stroke-width="9"/><circle r="78" fill="none" stroke="#000" stroke-opacity=".34" stroke-width="9" stroke-dasharray="1.300 2.700"/><g transform="translate(-51 -51) scale(1.02)" class="mcemb" style="--ecu:${z.ecu}" fill="url(#${k}b)" stroke="${brod}">${MOTIFS[z.motif]}</g></g>` : '')
    + L.map((l, i) => `<text x="162" y="${y0 + i * T * 1.1}" font-size="${T}" fill="url(#${k}a)" stroke="${z.fil}">${net(l)}</text>`).join('') + '</svg>';
  c.append(el('i', null, { className: 'mcpiq' }), s); return c;
}
export function ouvrir({ el, titre, couv, cartes, poche, apres, dos }) {
  const d = el('dialog', null, { className: 'mc' }), haut = el('div', null, { className: 'mchaut' }), nomv = el('strong', titre), x = el('button', 'Fermer', { type: 'button' }), scene = el('div', null, { className: 'mcscene' }), livre = el('div', null, { className: 'mclivre' }), G = el('div', null, { className: 'mcpage g' }), D = el('div', null, { className: 'mcpage d' }), bas = el('div', null, { className: 'mcbas' }), prec = el('button', '‹', { type: 'button' }), suiv = el('button', '›', { type: 'button' }), ou = el('input', null, { type: 'range', min: 0, step: 1 }), dit = el('span', null, { className: 'mcdit' });
  d.setAttribute('aria-label', 'Mode classeur : ' + titre); prec.setAttribute('aria-label', 'Page précédente'); suiv.setAttribute('aria-label', 'Page suivante'); ou.setAttribute('aria-label', 'Aller à une page'); dit.setAttribute('role', 'status');
  haut.append(nomv, x); livre.append(el('div', null, { className: 'mctranche' }), G, D); scene.append(livre); const rang = el('div', null, { className: 'mcrang' }); rang.append(prec, ou, suiv); bas.append(dit, rang); d.append(haut, scene, bas);
  const doux = matchMedia('(prefers-reduced-motion:reduce)'); let L = [], faces = 0, double = false, p = 0, mv = null, fermeture = false;
  // Une face : couverture, intérieur, page de 9 pochettes ou dos. En vue simple, seules les faces de droite comptent.
  const pages = () => Math.ceil(L.length / 9), interieur = () => el('div', null, { className: 'mcint' });
  // Chaque page n'est dessinée qu'une fois, puis gardée : ses photos ne se rechargent pas quand on tourne
  const gardees = new Map(), pageDe = n => { let g = gardees.get(n); if (!g) gardees.set(n, g = dessinerPage(n)); return g; };
  function dessinerPage(n) {
    const g = el('div', null, { className: 'mcfeuille' }), z = L.slice(n * 9, n * 9 + 9);
    for (let i = 0; i < 9; i++) { const q = el('div', null, { className: 'mcpoche' }); if (z[i]) q.append(poche(z[i])); g.append(q); } g.append(el('small', String(n + 1))); return g;
  }
  // Derrière une page, on voit le vrai dos des cartes, rangées en miroir
  function dosPage(n) { const g = el('div', null, { className: 'mcfeuille dos' }), z = L.slice(n * 9, n * 9 + 9); for (let i = 0; i < 9; i++) { const q = el('div', null, { className: 'mcpoche' }), j = Math.floor(i / 3) * 3 + 2 - i % 3; const u = z[j] && dos?.(z[j]); if (u) q.append(el('img', null, { src: u, alt: '', className: 'mcverso', referrerPolicy: 'no-referrer' })); g.append(q); } return g; }
  let couvN = null; const couvF = () => { if (couvN) return couvN; const c = couvN = couverture(el, couv()); c.append(el('span', 'Touche ou glisse pour ouvrir', { className: 'mcaide' })); return c; };
  // Feuille i : recto à droite, verso à gauche une fois tournée
  const recto = i => i === 0 ? couvF() : double ? pageDe(2 * (i - 1)) : pageDe(i - 1), verso = i => i === 0 || !double ? i === 0 ? interieur() : dosPage(i - 1) : 2 * i - 1 < pages() ? pageDe(2 * i - 1) : interieur();
  const nF = () => 1 + (double ? Math.ceil(pages() / 2) : pages()), max = () => double ? nF() : nF() - 1;
  function poser() {
    const W = scene.clientWidth, H = scene.clientHeight; double = W > 700 && W > H * 1.05; const h = Math.min(H - 16, (W - 28) / (double ? 2 : 1) / .75), w = h * .75;
    livre.style.setProperty('--w', w + 'px'); livre.style.setProperty('--h', h + 'px'); d.classList.toggle('double', double);
  }
  const poserDans = (x, n) => { if (x.childNodes.length !== (n ? 1 : 0) || x.firstChild !== (n || null)) x.replaceChildren(...(n ? [n] : [])); };
  // Deux images d'écran plus tard, même si la fenêtre est cachée
  const ensuite = f => { let fait = false; const g = () => { if (!fait) { fait = true; f(); } }; requestAnimationFrame(() => requestAnimationFrame(g)); setTimeout(g, 120); };
  const nettes = x => Promise.race([Promise.all([...x.querySelectorAll('img')].map(i => i.decode().catch(() => {}))), new Promise(f => setTimeout(f, 300))]);
  function rendre(garde) {
    p = Math.max(0, Math.min(p, max())); d.classList.toggle('ferme', p === 0); livre.querySelectorAll('.mctour').forEach(z => { if (z !== garde) z.remove(); });
    poserDans(G, double && p > 0 ? verso(p - 1) : null); poserDans(D, p < nF() ? recto(p) : interieur()); D.classList.toggle('nu', p >= nF());
    livre.style.setProperty('--x', double && p === 0 ? '-50%' : '0%'); ou.max = max(); ou.value = p; prec.disabled = p === 0; suiv.disabled = p === max();
    const a = double ? 2 * p - 3 : p - 1, n = pages(), v = (double ? [a, a + 1] : [a]).filter(i => i >= 0 && i < n), z = L.slice((v[0] ?? 0) * 9, ((v.at(-1) ?? -1) + 1) * 9), s = [...new Set(z.map(c => c.bloc))];
    dit.textContent = p === 0 ? `${L.length} carte${L.length > 1 ? 's' : ''}, ${n} page${n > 1 ? 's' : ''}` : !v.length ? 'Fin du classeur' : `Page${v.length > 1 ? 's' : ''} ${v.map(i => i + 1).join(' et ')} sur ${n}${s.length ? ' · ' + (s.length > 2 ? s[0] + '…' : s.join(', ')) : ''}`; prevoir();
  }
  // Les images des pages voisines se chargent d'avance, une fois celles à l'écran arrivées
  let avance = 0;
  function prevoir() { clearTimeout(avance); avance = setTimeout(() => { if (fermeture) return; const a = double ? 2 * p - 3 : p - 1, k = double ? 2 : 1; for (let i = Math.max(0, a - k); i <= a + 3 * k; i++) if (i < pages()) pageDe(i); for (const i of gardees.keys()) if (Math.abs(i - a) > 10) gardees.delete(i); }, 350); }
  // La feuille qui tourne : angle de 0 (à droite) à -180 (à gauche). Une page est faite de trois bandes, pliées entre les colonnes de cartes, jamais dessus ; la couverture reste rigide.
  // Ses faces sont des copies : les vraies pages restent en place dessous et rien ne se recharge.
  const PLIS = [0, 35.76, 66.24, 100], BORD = 1.5;
  function lever(sens) {
    if (mv || (sens > 0 ? p >= max() : p <= 0)) return null;
    const i = sens > 0 ? p : p - 1, X = i === 0 ? [0, 100] : PLIS, n = X.length - 1, t = el('div', null, { className: 'mctour' }), R = recto(i), V = verso(i), J = [], de = v => `calc(var(--w) * ${(v / 100).toFixed(4)})`; let dans = t;
    for (let j = 0; j < n; j++) { const b = el('div', null, { className: 'mcbande' + (j === n - 1 ? ' bout' : '') }), bout = j === n - 1 ? 0 : BORD; b.style.width = de(X[j + 1] - X[j]); b.style.left = j ? de(X[j] - X[j - 1]) : 0;
      for (const [x, d0, e, c] of [[R, X[j], BORD, ''], [V, 100 - X[j + 1], bout, ' v']]) { const f = el('div', null, { className: 'mcface' + c }), v = el('div', null, { className: 'mcvue' }); f.style.inset = `0 ${-bout}px 0 ${-BORD}px`; v.style.left = `calc(var(--w) * ${(-d0 / 100).toFixed(4)} + ${e}px)`; const y = x.cloneNode(true); y.querySelectorAll('img').forEach(z => { z.decoding = 'sync'; }); v.append(y); f.append(v, el('i', null, { className: 'mcombre' })); b.append(f); } dans.append(b); J.push(b); dans = b; }
    const dessous = () => { if (sens > 0) poserDans(D, i + 1 < nF() ? recto(i + 1) : interieur()); else poserDans(G, double && i > 0 ? verso(i - 1) : null); };
    // La feuille n'apparaît qu'une fois ses photos prêtes ; la page d'en dessous change juste après
    t.style.opacity = '.001'; livre.append(t); const m = mv = { t, J, sens, a: sens > 0 ? 0 : -180 }; angle(m.a);
    m.pret = nettes(t).then(() => { if (mv !== m) return; t.style.opacity = ''; if (i === 0 && double) livre.style.setProperty('--x', sens > 0 ? '0%' : '-50%'); return new Promise(f => ensuite(() => { if (mv === m) dessous(); f(); })); });
    return m;
  }
  function angle(a) {
    mv.a = a; const s = Math.sin(-a * Math.PI / 180), n = mv.J.length, c = n > 1 ? 22 * s * mv.sens : 0; livre.style.setProperty('--s', s * .6);
    mv.J.forEach((b, j) => { const z = j ? -2 * c / (n - 1) : a + c, ici = a + c - 2 * c * j / Math.max(1, n - 1); b.style.transform = `rotateY(${z}deg)`; b.style.setProperty('--o', Math.abs(Math.sin(ici * Math.PI / 180)) * .5); });
  }
  function finir(va) {
    let t0; const m = mv, de = m.a, but = (m.sens > 0) === va ? -180 : 0, T = Math.max(180, (m.J.length > 1 ? 780 : 900) * Math.abs(but - de) / 180), lance = de !== 0 && de !== -180; m.fin = true;
    const fini = () => { if (mv !== m) return; mv = null; livre.style.setProperty('--s', 0); if (va) p += m.sens; rendre(m.t); ensuite(() => m.t.remove()); if (file) { const s = file; file = 0; tourner(s); } };
    if (doux.matches) return fini();
    const pas = () => { if (mv !== m) return; const k = Math.min(1, (performance.now() - t0) / T), e = lance ? 1 - (1 - k) ** 3 : k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; angle(de + (but - de) * e); if (k < 1) requestAnimationFrame(pas); else fini(); }; m.pret.then(() => { if (mv !== m) return; t0 = performance.now(); setTimeout(fini, T + 200); requestAnimationFrame(pas); });
  }
  let file = 0; const tourner = s => { if (mv) { if (mv.fin) file = s; return; } if (lever(s)) finir(true); };
  prec.onclick = () => tourner(-1); suiv.onclick = () => tourner(1); ou.oninput = () => { if (mv) return; p = +ou.value; rendre(); }; x.onclick = () => d.close();
  d.onkeydown = e => { if (e.target === ou) return; const s = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key]; if (s) { e.preventDefault(); tourner(s); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); if (!mv) { p = e.key === 'Home' ? 0 : max(); rendre(); } } };
  // Glisser : la page suit le doigt, puis se couche du côté où on la lâche
  let g = null; scene.onpointerdown = e => { if (e.button || mv) return; g = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, bouge: false }; };
  scene.onpointermove = e => { if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x; if (!g.bouge) { if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(e.clientY - g.y)) return; if (!lever(dx < 0 ? 1 : -1)) { g = null; return; } g.bouge = true; try { scene.setPointerCapture(g.id); } catch {} } const w = livre.querySelector('.d').offsetWidth * (double ? 1.7 : 1.15), k = Math.max(0, Math.min(1, mv.sens > 0 ? -dx / w : dx / w)); if (!doux.matches) angle(mv.sens > 0 ? -180 * k : -180 + 180 * k); g.k = k; };
  let glisse = 0; const lacher = e => { if (!g || e.pointerId !== g.id) return; const z = g; g = null; if (!z.bouge) return; glisse = performance.now(); finir(e.type !== 'pointercancel' && (z.k > .4 || z.k > .06 && performance.now() - z.t < 320)); }; scene.onpointerup = scene.onpointercancel = lacher;
  scene.addEventListener('click', e => { if (performance.now() - glisse < 350) { e.preventDefault(); e.stopPropagation(); return; } if (p === 0) { e.stopPropagation(); tourner(1); } }, true);
  const taille = new ResizeObserver(() => { if (!d.open || mv) return; const av = double, n = av ? 2 * p - 2 : p; poser(); if (av !== double && p) p = double ? Math.ceil((n + 1) / 2) : Math.max(1, n); rendre(); });
  d.onclose = () => { taille.disconnect(); fermeture = true; d.remove(); document.documentElement.classList.remove('mcouvert'); apres?.(); };
  document.body.append(d); document.documentElement.classList.add('mcouvert'); d.showModal(); L = cartes(); poser(); rendre(); taille.observe(scene); suiv.focus({ preventScroll: true });
  return { get ouvert() { return !fermeture; }, maj() { if (fermeture || mv) return; L = cartes(); gardees.clear(); couvN = null; rendre(); } };
}
