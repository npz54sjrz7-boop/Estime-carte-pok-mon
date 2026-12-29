// Mode classeur : le classeur en 3D, à feuilleter au doigt, à la souris ou avec les flèches. Même contenu que la liste.
// Rien ne tourne en continu : seules les pages visibles existent, et l'écran ne bouge que quand on tourne une page.
import { teinte } from './classeurs.mjs';
const PIKA = `<svg viewBox="0 0 240 240" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><defs><linearGradient id="ID" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset=".45" stop-color="#ffd42a"/><stop offset=".7" stop-color="#c8920f"/><stop offset="1" stop-color="#ffe98a"/></linearGradient></defs>
<path d="M170 196l22-10-10-20 26-10-8-22 34-14 2-44-62 32 8 20-24 10 6 18-14 8z" fill="url(#ID)" opacity=".95"/>
<path d="M66 96C46 74 26 44 20 14c26 8 54 34 68 62zM154 78c12-30 36-58 62-68-2 32-18 64-42 86z" fill="url(#ID)"/>
<path d="M20 14c5 24 17 44 29 60l17-24C52 34 36 20 20 14zM216 10c-3 24-12 44-24 62l-19-22c12-18 28-32 43-40z" fill="#17171c"/>
<path d="M120 66c44 0 70 30 72 64 1 12-2 24-8 34 10 14 14 30 14 48 0 10-10 16-22 16H64c-12 0-22-6-22-16 0-18 4-34 14-48-6-10-9-22-8-34 2-34 28-64 72-64z" fill="url(#ID)"/>
<path d="M62 176c14 14 34 21 58 21s44-7 58-21" stroke="#17171c" stroke-width="3" opacity=".35"/>
<circle cx="84" cy="124" r="11.500" fill="#17171c"/><circle cx="156" cy="124" r="11.500" fill="#17171c"/><circle cx="87.500" cy="119.500" r="4" fill="#fff"/><circle cx="159.500" cy="119.500" r="4" fill="#fff"/>
<path d="M116.500 138h7l-3.500 4z" fill="#17171c" stroke="#17171c" stroke-width="2"/><path d="M100 148c5 8 15 8 20 0 5 8 15 8 20 0" stroke="#17171c" stroke-width="3.500"/><path d="M108 153c2 14 22 14 24 0-4 2-9 1-12-3-3 4-8 5-12 3z" fill="#b5382c"/>
<circle cx="64" cy="152" r="14" fill="#d8402f"/><circle cx="176" cy="152" r="14" fill="#d8402f"/>
<path d="M88 214c-2-10 0-18 6-24M152 214c2-10 0-18-6-24" stroke="#17171c" stroke-width="3" opacity=".6"/></svg>`;
let nPika = 0;
// Couverture : similicuir matelassé, surpiqûre, dessin ou illustration, titre doré, fermeture éclair
export function couverture(el, { nom, noms, pika, image }, mini) {
  const c = el('div', null, { className: 'mccouv' + (mini ? ' mini' : '') }), [a, b] = teinte(noms || nom); c.style.setProperty('--c1', a); c.style.setProperty('--c2', b);
  const m = el('div', null, { className: 'mcmotif' }); if (pika) m.innerHTML = PIKA.replaceAll('ID', 'pk' + ++nPika); else if (image) { m.classList.add('fen'); m.append(image); } else m.append(el('span', (nom || '?').trim()[0].toUpperCase()));
  c.append(el('i', null, { className: 'mcpiq' }), m); if (!mini) c.append(el('strong', nom), el('small', 'Collection')); return c;
}
export function ouvrir({ el, titre, couv, cartes, poche, apres }) {
  const d = el('dialog', null, { className: 'mc' }), haut = el('div', null, { className: 'mchaut' }), nomv = el('strong', titre), x = el('button', 'Fermer', { type: 'button' }), scene = el('div', null, { className: 'mcscene' }), livre = el('div', null, { className: 'mclivre' }), G = el('div', null, { className: 'mcpage g' }), D = el('div', null, { className: 'mcpage d' }), bas = el('div', null, { className: 'mcbas' }), prec = el('button', '‹', { type: 'button' }), suiv = el('button', '›', { type: 'button' }), ou = el('input', null, { type: 'range', min: 0, step: 1 }), dit = el('span', null, { className: 'mcdit' });
  d.setAttribute('aria-label', 'Mode classeur : ' + titre); prec.setAttribute('aria-label', 'Page précédente'); suiv.setAttribute('aria-label', 'Page suivante'); ou.setAttribute('aria-label', 'Aller à une page'); dit.setAttribute('role', 'status');
  haut.append(nomv, x); livre.append(el('div', null, { className: 'mctranche' }), G, D); scene.append(livre); const rang = el('div', null, { className: 'mcrang' }); rang.append(prec, ou, suiv); bas.append(dit, rang); d.append(haut, scene, bas);
  const doux = matchMedia('(prefers-reduced-motion:reduce)'); let L = [], faces = 0, double = false, p = 0, mv = null, fermeture = false;
  // Une face : couverture, intérieur, page de 9 pochettes ou dos. En vue simple, seules les faces de droite comptent.
  const pages = () => Math.ceil(L.length / 9), interieur = () => el('div', null, { className: 'mcint' });
  function pageDe(n) {
    const g = el('div', null, { className: 'mcfeuille' }), z = L.slice(n * 9, n * 9 + 9);
    for (let i = 0; i < 9; i++) { const q = el('div', null, { className: 'mcpoche' }); if (z[i]) q.append(poche(z[i])); g.append(q); } g.append(el('small', String(n + 1))); return g;
  }
  const couvF = () => { const c = couverture(el, couv()); c.append(el('span', 'Touche ou glisse pour ouvrir', { className: 'mcaide' })); return c; };
  // Feuille i : recto à droite, verso à gauche une fois tournée
  const recto = i => i === 0 ? couvF() : double ? pageDe(2 * (i - 1)) : pageDe(i - 1), verso = i => i === 0 || !double ? i === 0 ? interieur() : el('div', null, { className: 'mcfeuille dos' }) : 2 * i - 1 < pages() ? pageDe(2 * i - 1) : interieur();
  const nF = () => 1 + (double ? Math.ceil(pages() / 2) : pages()), max = () => double ? nF() : nF() - 1;
  function poser() {
    const W = scene.clientWidth, H = scene.clientHeight; double = W > 700 && W > H * 1.05; const h = Math.min(H - 16, (W - 28) / (double ? 2 : 1) / .75), w = h * .75;
    livre.style.setProperty('--w', w + 'px'); livre.style.setProperty('--h', h + 'px'); d.classList.toggle('double', double);
  }
  function rendre() {
    p = Math.max(0, Math.min(p, max())); d.classList.toggle('ferme', p === 0); livre.querySelectorAll('.mctour').forEach(z => z.remove());
    G.replaceChildren(...(double && p > 0 ? [verso(p - 1)] : [])); D.replaceChildren(p < nF() ? recto(p) : interieur()); D.classList.toggle('nu', p >= nF());
    livre.style.setProperty('--x', double && p === 0 ? '-50%' : '0%'); ou.max = max(); ou.value = p; prec.disabled = p === 0; suiv.disabled = p === max();
    const a = double ? 2 * p - 3 : p - 1, n = pages(), v = (double ? [a, a + 1] : [a]).filter(i => i >= 0 && i < n), z = L.slice((v[0] ?? 0) * 9, ((v.at(-1) ?? -1) + 1) * 9), s = [...new Set(z.map(c => c.bloc))];
    dit.textContent = p === 0 ? `${L.length} carte${L.length > 1 ? 's' : ''}, ${n} page${n > 1 ? 's' : ''}` : !v.length ? 'Fin du classeur' : `Page${v.length > 1 ? 's' : ''} ${v.map(i => i + 1).join(' et ')} sur ${n}${s.length ? ' · ' + (s.length > 2 ? s[0] + '…' : s.join(', ')) : ''}`; prevoir();
  }
  // Les images des pages voisines se chargent d'avance, une fois celles à l'écran arrivées
  let avance = 0; const pretes = new Set();
  function prevoir() { clearTimeout(avance); avance = setTimeout(() => { if (fermeture) return; const a = double ? 2 * p - 3 : p - 1, k = double ? 2 : 1; for (let i = Math.max(0, a - k); i <= a + 3 * k; i++) if (!pretes.has(i) && i < pages()) { pretes.add(i); pageDe(i); } }, 350); }
  // La feuille qui tourne : angle de 0 (à droite) à -180 (à gauche)
  function lever(sens) {
    if (mv || (sens > 0 ? p >= max() : p <= 0)) return null;
    const i = sens > 0 ? p : p - 1, t = el('div', null, { className: 'mctour' }), f = el('div', null, { className: 'mcface' }), b = el('div', null, { className: 'mcface v' }); f.append(recto(i), el('i', null, { className: 'mcombre' })); b.append(verso(i), el('i', null, { className: 'mcombre' })); t.append(f, b);
    if (sens > 0) { D.replaceChildren(i + 1 < nF() ? recto(i + 1) : interieur()); if (i === 0) livre.style.setProperty('--x', '0%'); }
    else { G.replaceChildren(...(double && i > 0 ? [verso(i - 1)] : [])); if (i === 0 && double) livre.style.setProperty('--x', '-50%'); }
    livre.append(t); mv = { t, sens, a: sens > 0 ? 0 : -180 }; angle(mv.a); return mv;
  }
  function angle(a) { mv.a = a; mv.t.style.transform = `rotateY(${a}deg)`; mv.t.style.setProperty('--o', Math.sin(-a * Math.PI / 180) * .5); }
  function finir(va) {
    const m = mv, but = (m.sens > 0) === va ? -180 : 0, t = Math.max(140, 520 * Math.abs(but - m.a) / 180); m.fin = true;
    const fini = () => { if (mv !== m) return; mv = null; if (va) p += m.sens; rendre(); if (file) { const s = file; file = 0; tourner(s); } };
    if (doux.matches) return fini(); m.t.style.transition = `transform ${t}ms cubic-bezier(.35,.05,.3,1)`; m.t.classList.add('va'); m.t.offsetWidth; angle(but); setTimeout(fini, t + 20);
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
  return { get ouvert() { return !fermeture; }, maj() { if (fermeture || mv) return; L = cartes(); pretes.clear(); rendre(); } };
}
