// La boîte à slabs : de vrais volumes calculés par la puce graphique (WebGL 2), sans bibliothèque. Unité : le millimètre.
// On touche la boîte, elle s'ouvre, les slabs en sortent. Rien n'est redessiné quand rien ne bouge : la batterie est épargnée.
import { forme, etiquette, etiquetteDos } from './slab.mjs';
import { DOS } from './emballages.mjs';

// --- Petites matrices (par colonnes) ---
export const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
export const dep = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]), rx = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }, ry = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }, ech = (a, b) => new Float32Array([a, 0, 0, 0, 0, b, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
export const persp = (f, a, n, l) => { const t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (l + n) / (n - l), -1, 0, 0, 2 * l * n / (n - l), 0]); }, chaine = (...M) => M.reduce(mul);
export const borne = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), doux = t => t * t * (3 - 2 * t), entre = (t, a, b) => doux(borne((t - a) / (b - a))), mel = (a, b, t) => a + (b - a) * t;

// --- Formes : un contour rectangulaire arrondi, balayé le long d'un profil [retrait, profondeur] ---
export function contour(l, h, r, i) {
  const P = [], w = l / 2 - i, k = h / 2 - i, q = Math.max(.05, r - i), n = 9;
  for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let j = 0; j <= n; j++) { const a = (a0 + j / n) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); P.push([sx * (w - q) + c * q, sy * (k - q) + s * q, c, s]); } return P;
}
export function balayer(l, h, r, profil, { bouts = 3, cx = 0, cy = 0, poly } = {}) {
  const V = [], N = [], tour = (l, h, r, q) => poly ? poly.map(p => [p[0] * (l - 2 * q), p[1] * (h - 2 * q), p[2], p[3]]) : contour(l, h, r, q); const S = profil.slice(1).map((b, i) => { const a = profil[i], u = -(b[0] - a[0]), z = b[1] - a[1], m = Math.hypot(u, z) || 1; return [z / m, -u / m]; });
  const lisse = (i, j) => { const a = S[i], b = S[j]; if (!b || a[0] * b[0] + a[1] * b[1] < .7) return a; const x = a[0] + b[0], y = a[1] + b[1], m = Math.hypot(x, y); return [x / m, y / m]; };
  for (let i = 0; i < S.length; i++) {
    const A = tour(l, h, r, profil[i][0]), B = tour(l, h, r, profil[i + 1][0]), na = lisse(i, i - 1), nb = lisse(i, i + 1), za = profil[i][1], zb = profil[i + 1][1], pt = (p, z, n) => { V.push(p[0] + cx, p[1] + cy, z); N.push(p[2] * n[0], p[3] * n[0], n[1]); };
    for (let j = 0; j < A.length; j++) { const j2 = (j + 1) % A.length; pt(A[j], za, na); pt(A[j2], za, na); pt(B[j2], zb, nb); pt(A[j], za, na); pt(B[j2], zb, nb); pt(B[j], zb, nb); }
  }
  const bout = (p, s) => { const C = tour(l, h, r, p[0]); for (let j = 0; j < C.length; j++) { const a = C[j], b = C[(j + 1) % C.length]; for (const q of s > 0 ? [[0, 0], a, b] : [[0, 0], b, a]) { V.push(q[0] + cx, q[1] + cy, p[1]); N.push(0, 0, s); } } };
  if (bouts & 1) bout(profil[0], -1); if (bouts & 2) bout(profil.at(-1), 1); return { V, N };
}
export const reunir = (...M) => ({ V: M.flatMap(m => m.V), N: M.flatMap(m => m.N) });
export const arc = (d, r, n = 5) => [...Array(n + 1)].map((_, i) => { const a = i / n * Math.PI / 2; return [r - r * Math.cos(a), d - r + r * Math.sin(a)]; });
// Un liseré en relief autour d'une fenêtre, et la paroi qui descend vers l'intérieur
const fenetre = (l, h, r, z, prof, cx, cy) => reunir(balayer(l + 4, h + 4, r + 2, [[0, z], [.35, z + .45], [1, z + .45], [1.5, z - .1]], { bouts: 0, cx, cy }), balayer(l, h, r, [[0, prof], [-.35, z]], { bouts: 0, cx, cy }));
function coque(f) {
  const d = f.E / 2, b = 1.3, bord = arc(d, b), av = [...bord, [3.4, d], [4, d - .55]], ar = av.map(([i, z]) => [i, -z]).reverse(), [ex, ey, el, eh] = f.et, X = ex + el / 2 - f.L / 2, Y = f.H / 2 - ey - eh / 2, zc = d - .55, cy = f.H / 2 - f.ca - 44;
  return reunir(balayer(f.L, f.H, f.R, [...ar, [0, -.35], [.4, -.1], [.4, .1], [0, .35], ...av]), fenetre(el + 1.5, eh + 1.5, 1.5, zc, .7, X, Y), fenetre(65, 90, 3.6, zc, .7, 0, cy), balayer(el + 6, 1.6, .8, [[0, zc], [.3, zc + .4], [.5, zc + .4]], { bouts: 2, cy: f.H / 2 - (ey + eh + f.ca) / 2 }));
}
export const plat = (l, h, r, e) => balayer(l, h, r, [[0, -e / 2], [0, e / 2]]);

// Un slab filmé montre déjà ses fenêtres sur la photo : la coque reste lisse
function coqueLisse(f) { const d = f.E / 2, b = 1.3, av = arc(d, b), ar = av.map(([i, z]) => [i, -z]).reverse(); return balayer(f.L, f.H, f.R, [...ar, [0, -.35], [.4, -.1], [.4, .1], [0, .35], ...av]); }
// --- Couleurs ---
export const VS = `#version 300 es
in vec3 p;in vec3 n;uniform mat4 M,VP;out vec3 w,no,lo,ln;void main(){vec4 q=M*vec4(p,1.);w=q.xyz;no=mat3(M)*n;lo=p;ln=n;gl_Position=VP*q;}`;
const FS = `#version 300 es
precision highp float;in vec3 w,no,lo,ln;uniform vec3 oeil,teinte;uniform vec4 cadre;uniform int genre;uniform float voile;uniform sampler2D av,ar;out vec4 s;
float pan(vec3 r,vec3 L,vec2 t,float f){vec3 U=normalize(cross(L,vec3(0,1,.01))),W=cross(U,L);float d=dot(r,L);if(d<=0.)return 0.;vec2 q=abs(vec2(dot(r,U),dot(r,W))/d);return smoothstep(t.x+f,t.x-f,q.x)*smoothstep(t.y+f,t.y-f,q.y);}
// Un studio photo : une grande boîte à lumière à gauche, une bande à droite, une rampe derrière
vec3 studio(vec3 r,float f){vec3 c=mix(vec3(.035,.035,.045),vec3(.17,.175,.2),smoothstep(-.6,1.,r.y));c+=vec3(1.,.98,.95)*1.15*pan(r,normalize(vec3(-.62,.62,.55)),vec2(.42,.3),f);c+=vec3(.82,.9,1.)*.85*pan(r,normalize(vec3(.92,.12,.38)),vec2(.1,.9),f);c+=vec3(1.)*.8*pan(r,normalize(vec3(.1,.75,-.65)),vec2(1.1,.12),f);c+=vec3(1.,.9,.7)*.25*pan(r,normalize(vec3(0.,-.8,.6)),vec2(.8,.15),f+.1);return c;}
void main(){
 vec3 V=normalize(oeil-w),N=normalize(no);if(!gl_FrontFacing)N=-N;float nv=max(dot(N,V),0.),F=.04+.96*pow(1.-nv,5.);vec3 R=reflect(-V,N);
 if(genre==0){ // plastique transparent
  float bis=1.-smoothstep(.8,.995,abs(normalize(ln).z));vec3 c=studio(R,.03)*(F*1.25+.012+bis*.16);vec3 t=refract(-V,N,.67);c+=studio(t,.12)*bis*.2;float a=.022+.16*bis+.3*pow(1.-nv,2.5);c+=teinte*a*.55;s=vec4(c,clamp(a+F*.6,0.,1.));
 }else if(genre==1){ // carte ou étiquette : une image devant, une derrière, la tranche claire
  vec3 L=normalize(ln);vec2 q=(lo.xy-cadre.xy)/cadre.zw+.5;vec3 c;if(L.z>.5)c=texture(av,vec2(q.x,1.-q.y)).rgb;else if(L.z<-.5)c=texture(ar,vec2(1.-q.x,1.-q.y)).rgb;else c=vec3(.88);
  float l=.8+.2*max(dot(N,normalize(vec3(-.4,.55,.75))),0.)+.05;c=c*l+studio(R,.35)*F*.5;s=vec4(c,1.);
  }else if(genre==5){ // une carte en main : papier satiné, reflet irisé qui glisse quand on la penche
  vec3 L=normalize(ln);vec2 q=(lo.xy-cadre.xy)/cadre.zw+.5;vec3 c;float av2=step(.5,L.z);if(L.z>.5)c=texture(av,vec2(q.x,1.-q.y)).rgb;else if(L.z<-.5)c=texture(ar,vec2(1.-q.x,1.-q.y)).rgb;else c=vec3(.9);
  float l=.84+.2*max(dot(N,normalize(vec3(-.4,.55,.75))),0.);float ph=dot(q,vec2(1.1,.7))+N.x*2.6+N.y*1.9;vec3 ir=.5+.5*cos(6.2832*(ph*1.3+vec3(0.,.33,.67)));float ba=pow(.5+.5*cos(6.2832*(ph*.8)),6.);float lu=dot(c,vec3(.3,.6,.1));c=c*l+av2*ir*ba*.2*smoothstep(.12,.7,lu)*smoothstep(.0,.25,length(N.xy))+studio(R,.3)*F*.7;s=vec4(c,1.);
 }else if(genre==2){ // matière opaque
  float l=.35+.65*max(dot(N,normalize(vec3(-.4,.7,.6))),0.);vec3 c=teinte*l+studio(R,.45)*(F*.8+.05);s=vec4(c,1.);
 }else if(genre==3){ // métal
  vec3 c=teinte*(studio(R,.12)*1.1+.22);s=vec4(c,1.);
 }else{ // ombre au sol
  vec2 q=lo.xy/cadre.zw*2.;float a=smoothstep(1.,.1,length(q))*.6;s=vec4(0.,0.,0.,a);}
 s*=voile;}`;

export const image = U => new Promise((ok, ko) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.referrerPolicy = 'no-referrer'; i.onload = () => ok(i); i.onerror = ko; i.src = U; });
export const toile = (l, h, f) => { const c = document.createElement('canvas'); c.width = l; c.height = h; f(c.getContext('2d'), l, h); return c; };
const attente = (n, img) => toile(504, 704, (g, l, h) => { const d = g.createLinearGradient(0, 0, l, h); d.addColorStop(0, '#e9e9ee'); d.addColorStop(1, '#cfd0d8'); g.fillStyle = d; g.fillRect(0, 0, l, h); g.fillStyle = '#55555f'; g.font = '700 44px "Helvetica Neue",Arial,sans-serif'; g.textAlign = 'center'; let y = h / 2 - 20, t = ''; for (const m of (n || 'Carte').split(' ')) { if (t && g.measureText(t + ' ' + m).width > l - 80) { g.fillText(t, l / 2, y); y += 54; t = m; } else t = (t + ' ' + m).trim(); } g.fillText(t, l / 2, y); });
// Dos de carte neutre, dessiné ici
const verso = () => toile(504, 704, (g, l, h) => { g.fillStyle = '#1b3f8f'; g.fillRect(0, 0, l, h); g.save(); g.beginPath(); g.roundRect(26, 26, l - 52, h - 52, 18); g.clip(); const d = g.createRadialGradient(l / 2, h / 2, 20, l / 2, h / 2, 430); d.addColorStop(0, '#8fc3f5'); d.addColorStop(.45, '#3c78cf'); d.addColorStop(1, '#173a86'); g.fillStyle = d; g.fillRect(0, 0, l, h); g.translate(l / 2, h / 2); for (let i = 0; i < 7; i++) { g.rotate(Math.PI * 2 / 7); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(120, -60, 190, -260, 40, -420); g.lineWidth = 34; g.strokeStyle = '#ffffff16'; g.stroke(); } g.restore(); });

export function possible() { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } }

const CSS = `.bsc{touch-action:none;position:relative;background:radial-gradient(90% 62% at 50% 46%,#4a4a57,#26262e 52%,#121216)}.bsc canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab}.bsc.boite canvas{cursor:pointer}.vtact{display:flex;justify-content:center;gap:6px;margin:0 0 8px}.vtact button{min-height:44px;font-size:.88rem;background:#ffffff1f;border-color:#ffffff33;color:#fff;padding-inline:13px}.vtact button[aria-pressed=true]{background:#fff;color:#17171c}.vtnom{display:block;font-size:1.05rem}`;
export function ouvrir({ el, titre, objets, ouvrir: fiche, apres, urls, relais = u => u, debut, nue }) {
  if (!document.getElementById('bscss')) document.head.append(el('style', CSS, { id: 'bscss' }));
  const bt = (t, n, f) => { const b = el('button', t, { type: 'button' }); if (n) b.setAttribute('aria-label', n); b.onclick = f; return b; }, d = el('dialog', null, { className: 'mc' }), haut = el('div', null, { className: 'mchaut' }), scene = el('div', null, { className: 'mcscene bsc boite' }), cv = el('canvas'), bas = el('div', null, { className: 'mcbas' }), nom = el('strong', '', { className: 'vtnom' }), dit = el('span', '', { className: 'mcdit' }), act = el('div', null, { className: 'vtact' }), rang = el('div', null, { className: 'mcrang' }), ou = el('input', null, { type: 'range', min: 0, step: 1 });
  const bOuv = bt('Ouvrir la boîte', '', () => basculer(true)), bRet = bt('Retourner', '', () => { yCible = Math.round((yCible - Y0) / Math.PI) * Math.PI + Math.PI + Y0; demander(); }), bLib = bt('Tourner', '', () => loupe(!pres)), bFic = bt('Fiche', '', () => L[p] && fiche(L[p].x)), bRan = bt('Ranger', 'Ranger les slabs dans la boîte', () => basculer(false));
  const prec = bt('‹', 'Slab précédent', () => aller(p - 1)), suiv = bt('›', 'Slab suivant', () => aller(p + 1)); ou.setAttribute('aria-label', 'Aller à un slab'); d.setAttribute('aria-label', 'Vue 3D : ' + titre); dit.setAttribute('role', 'status'); cv.setAttribute('role', 'img');
  haut.append(el('strong', titre), bt('Fermer', '', () => d.close())); scene.append(cv); act.append(bOuv, bRet, bLib, bFic, bRan); rang.append(prec, ou, suiv); bas.append(nom, dit, act, rang); d.append(haut, scene, bas);
  const calme = matchMedia('(prefers-reduced-motion:reduce)').matches, Y0 = -.3;
  let L = objets(), p = 0, W = 1, H = 1, gl, prog, u = {}, G = {}, S = new Map(), vide, versoT, plaqueT, anis, perdu = false;
  let o = 0, oC = 0, q = 0, z = 0, pres = false, yaw = Y0, yCible = Y0, pit = .06, pCible = .06, vit = 0, image0 = 0, avant = 0; // o : ouverture, q : place affichée, z : loupe

  // --- Préparation ---
  const tampon = m => { const v = gl.createVertexArray(); gl.bindVertexArray(v); for (const [a, t] of [['p', m.V], ['n', m.N]]) { const i = gl.getAttribLocation(prog, a), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(t), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0); } return { v, n: m.V.length / 3 }; };
  const texture = i => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (anis) gl.texParameterf(gl.TEXTURE_2D, anis.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
  const PR = () => Math.max(74, Math.min(7, L.length) * 12 + 22), BH = 96, CH = 54; // profondeur, hauteur du corps et du couvercle
  function preparer() {
    gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' }); prog = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(prog, x); }
    gl.linkProgram(prog); gl.useProgram(prog); for (const k of ['M', 'VP', 'oeil', 'teinte', 'cadre', 'genre', 'voile', 'av', 'ar']) u[k] = gl.getUniformLocation(prog, k); gl.uniform1i(u.av, 0); gl.uniform1i(u.ar, 1); anis = gl.getExtension('EXT_texture_filter_anisotropic'); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    G = { carte: tampon(plat(63, 88, 3, nue ? .36 : .5)), sol: tampon(plat(1, 1, .1, .001)), loquet: tampon(balayer(15, 22, 2.5, [[0, 0], ...arc(3.2, 1.4), [3, 3.2], [3.6, 2.4]])), charn: tampon(balayer(26, 7, 3, [[0, 0], ...arc(3, 1.4)])), plaque: tampon(balayer(62, 26, 3, [[0, 0], ...arc(1.4, .7)])), poignee: tampon(balayer(44, 9, 4.4, [[0, 0], ...arc(6, 3)])) };
    vide = texture(toile(4, 4, g => { g.fillStyle = '#777'; g.fillRect(0, 0, 4, 4); })); versoT = texture(verso()); image(relais(DOS)).then(i => { if (perdu || !d.isConnected) return; gl.deleteTexture(versoT); versoT = texture(i); demander(); }, () => {}); if (!nue) boite(); S = new Map(); perdu = false;
  }
  // Le corps et le couvercle : vus de dessus, un contour arrondi qu'on monte, puis qu'on creuse
  function boite() {
    const P = PR(), l = 104; G.corps = tampon(balayer(l, P + 10, 7, [[3, 0], [.9, .9], [0, 3], [0, BH - 6], [-1.2, BH - 5], [-1.2, BH], [2.6, BH], [3.4, BH - 1], [3.4, 6]])); G.mousse = tampon(balayer(l - 6.6, P + 3.4, 4, [[0, BH - 16], [.8, BH - 13], [3.5, BH - 13], [4.2, BH - 15], [4.4, 7]], { bouts: 0 }));
    G.lisere = tampon(balayer(l + 2.6, P + 12.6, 8, [[0, BH - 3.4], [-.35, BH - 2.6], [0, BH - 1.8]], { bouts: 0 })); G.couv = tampon(balayer(l, P + 10, 7, [[3.4, CH - 5], [3.4, 1], [2.6, 0], [-1.2, 0], [-1.2, 5], [0, 6], [0, CH - 9], ...arc(CH, 9)]));
    plaqueT = texture(toile(992, 416, (g, w, h) => { const d = g.createLinearGradient(0, 0, w, h); d.addColorStop(0, '#f7d64a'); d.addColorStop(.5, '#ffe98c'); d.addColorStop(1, '#eebf26'); g.fillStyle = d; g.fillRect(0, 0, w, h); g.fillStyle = '#17171c'; g.textAlign = 'center'; g.font = '800 128px "Helvetica Neue",Arial,sans-serif'; g.fillText('Mes gradées', w / 2, 200); g.font = '600 82px "Helvetica Neue",Arial,sans-serif'; g.fillText(`${L.length} ${L.length > 1 ? 'slabs' : 'slab'}`, w / 2, 322); }));
  }
  function jeter(s) { for (const t of [s.carte, s.etiq, s.dos, s.mA, s.mB]) if (t && t !== vide) gl.deleteTexture(t); }
  function slab(i) {
    const x = L[i], tenu = S.get(x.k); if (tenu) return tenu; const f = forme(x.x.so), c = 'c' + x.x.so; G[c] ??= tampon(coque(f)); G['e' + c] ??= tampon(plat(f.et[2], f.et[3], .8, .5)); if (f.fond) G['f' + c] ??= tampon(plat(f.L - 5, f.H - 5, 2.5, .3));
    const s = { f, c, k: x.k, etiq: texture(etiquette(x.x, 1024)), dos: texture(etiquetteDos(x.x)), carte: texture(attente(x.nom)) }; S.set(x.k, s);
    if (x.x.m3?.[0] && !nue) { s.l = 'l' + x.x.so; G[s.l] ??= tampon(coqueLisse(f)); G['i' + s.l] ??= tampon(plat(f.L - 3.4, f.H - 3.4, f.R - 1, .8)); Promise.all([image(x.x.m3[0]), x.x.m3[1] ? image(x.x.m3[1]) : image(relais(DOS)).catch(() => verso()).then(i => toile(480, Math.round(480 * f.H / f.L), (g, l, h) => { const k = l / f.L; g.fillStyle = f.fond || '#d9dade'; g.fillRect(0, 0, l, h); const e = etiquetteDos(x.x); g.drawImage(e, (f.L - f.et[0] - f.et[2]) * k, f.et[1] * k, f.et[2] * k, f.et[3] * k); g.drawImage(i, (f.L - 63) / 2 * k, f.ca * k, 63 * k, 88 * k); }))]).then(([a, b]) => { if (S.get(x.k) !== s || perdu || !d.isConnected) return; s.mA = texture(a); s.mB = texture(b); demander(); }, () => {}); }
    (async () => { let im = null; for (const h of urls(x.x)) { try { im = await image(h); break; } catch {} if (!d.isConnected) return; } if (!im && x.x.img) im = await photo(x.x).catch(() => null); if (!im || S.get(x.k) !== s || perdu || !d.isConnected) return;
      gl.deleteTexture(s.carte); s.carte = texture(im); if (['CollectAura', 'Pure', 'ACE'].includes(x.x.so) && im.width) { gl.deleteTexture(s.etiq); s.etiq = texture(etiquette(x.x, 1024, im)); } s.pret = 1; demander(); })(); return s;
  }
  // Sans visuel au catalogue, on découpe la carte dans ta photo du slab
  async function photo(x) { const i = await image(x.img), r = i.width / i.height, f = forme(x.so), dec = r < .67; return toile(504, 704, g => dec ? g.drawImage(i, i.width * (f.L - 63) / 2 / f.L, i.height * f.ca / f.H, i.width * 63 / f.L, i.height * 88 / f.H, 0, 0, 504, 704) : g.drawImage(i, 0, 0, 504, 704)); }

  // --- Dessin ---
  const FOV = .5; let cam = null;
  function peindre(t, M, { genre = 2, c = [1, 1, 1], av, ar, cadre = [0, 0, 1, 1], voile = 1 } = {}) { gl.uniformMatrix4fv(u.M, false, M); gl.uniform1i(u.genre, genre); gl.uniform3fv(u.teinte, c); gl.uniform4fv(u.cadre, cadre); gl.uniform1f(u.voile, voile); if (genre === 1 || genre === 5) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, av || vide); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ar || versoT); gl.activeTexture(gl.TEXTURE0); } gl.bindVertexArray(t.v); gl.drawArrays(gl.TRIANGLES, 0, t.n); }
  const hexa = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  function dessinerSlab(s, M) {
    if (nue) return peindre(G.carte, mul(M, ech(1.5, 1.5)), { genre: 5, av: s.carte, cadre: [0, 0, 63, 88] });
    const f = s.f, [ex, ey, l, h] = f.et; if (s.mA) { gl.depthMask(true); peindre(G['i' + s.l], M, { genre: 1, av: s.mA, ar: s.mB, cadre: [0, 0, f.L, f.H] }); gl.depthMask(false); gl.enable(gl.CULL_FACE); for (const face of [gl.FRONT, gl.BACK]) { gl.cullFace(face); peindre(G[s.l], M, { genre: 0, c: [.86, .92, .96] }); } gl.disable(gl.CULL_FACE); gl.depthMask(true); return; }
 gl.depthMask(true); if (f.fond) peindre(G['f' + s.c], mul(M, dep(0, 0, -.9)), { c: hexa(f.fond) });
    peindre(G['e' + s.c], mul(M, dep(ex + l / 2 - f.L / 2, f.H / 2 - ey - h / 2, 0)), { genre: 1, av: s.etiq, ar: s.dos, cadre: [0, 0, l, h] }); peindre(G.carte, mul(M, dep(0, f.H / 2 - f.ca - 44, 0)), { genre: 1, av: s.carte, cadre: [0, 0, 63, 88] });
    if (f.fond) { peindre(G['e' + s.c], mul(M, dep(ex + l / 2 - f.L / 2, f.H / 2 - ey - h / 2, -1.5)), { genre: 1, av: s.dos, ar: s.dos, cadre: [0, 0, l, h] }); peindre(G.carte, mul(M, dep(0, f.H / 2 - f.ca - 44, -1.35)), { genre: 1, cadre: [0, 0, 63, 88] }); } // la plaque noire laisse voir le dos
    gl.depthMask(false); gl.enable(gl.CULL_FACE); for (const face of [gl.FRONT, gl.BACK]) { gl.cullFace(face); peindre(G[s.c], M, { genre: 0, c: [.86, .92, .96] }); } gl.disable(gl.CULL_FACE); gl.depthMask(true);
  }
  function rendre() {
    if (perdu) return; const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(W * dpr), h = Math.round(H * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const asp = W / H, tan = Math.tan(FOV / 2), P = PR(), D1 = Math.max(76 / (tan * .84), 48 / (tan * asp * .66)), Dz = Math.max(73 / (tan * .93), 45 / (tan * asp * .84)), D0 = Math.max(120 / (tan * .84), (62 + P * .3) / (tan * asp * .8)), sor = entre(o, .42, 1), dist = mel(mel(D0, D1, sor), Dz, z) * (1 + .3 * entre(o, .1, .4) * (1 - entre(o, .55, .95))), elev = mel(.36, 0, sor);
    const vue = chaine(dep(0, 0, -dist), rx(elev)), oeil = [0, Math.sin(elev) * dist, Math.cos(elev) * dist]; cam = { dist, tan }; gl.uniformMatrix4fv(u.VP, false, mul(persp(FOV, asp, 20, 4000), vue)); gl.uniform3fv(u.oeil, oeil);
    // La boîte : de trois quarts, elle descend quand les slabs sont sortis
    const ang = -.5, fuite = entre(o, .38, .95), By = -74 - fuite * 330 , B = chaine(dep(0, By, 0), ry(ang)), haute = mul(B, rx(-Math.PI / 2)); // l'axe des profils devient la verticale
    const C = [];
    if (o < .995) {
      const noir = [.15, .16, .215], or = [1, .8, .2], acier = [.86, .88, .92], larg = (P + 10) / 2; peindre(G.sol, chaine(B, dep(0, .2, 0), rx(-Math.PI / 2), ech(190, P + 110)), { genre: 4 }); gl.clear(gl.DEPTH_BUFFER_BIT);
      peindre(G.corps, haute, { c: noir }); peindre(G.mousse, haute, { c: [.27, .27, .31] }); peindre(G.lisere, haute, { genre: 3, c: or });
      const a = entre(o, 0, .45) * 1.95, couv = chaine(B, dep(0, BH, -larg), rx(-a), dep(0, 0, larg), rx(-Math.PI / 2)); peindre(G.couv, couv, { c: noir }); peindre(G.poignee, chaine(B, dep(0, BH, -larg), rx(-a), dep(0, CH - 1, larg), rx(-Math.PI / 2)), { genre: 3, c: acier });
      const leve = entre(o, 0, .1); for (const s of [-1, 1]) { peindre(G.loquet, chaine(B, dep(s * 33, BH + 2 - 6 * leve, larg + 1), rx(leve * .5)), { genre: 3, c: acier }); peindre(G.charn, chaine(B, dep(s * 30, BH, -larg - 1), ry(Math.PI)), { genre: 3, c: acier }); }
      peindre(G.plaque, chaine(B, dep(0, 42, larg)), { genre: 1, av: plaqueT, ar: plaqueT, cadre: [0, 0, 62, 26] });
    }
    // Les slabs : rangés debout dans la boîte, puis en éventail devant toi
    const demi = dist * tan * asp, i0 = Math.max(0, Math.round(q) - 3), i1 = Math.min(L.length - 1, i0 + 6), rangee = Math.min(L.length, 7);
    if (o > .02) for (let i = i0; i <= i1; i++) {
      const s = slab(i), k = i - q, a = Math.min(1, Math.abs(k)), sg = Math.sign(k), loin = Math.max(0, Math.abs(k) - 1), r = i - i0, zb = (rangee - 1) / 2 * 12 - r * 12, ret = Math.min(.12, Math.abs(k) * .03), m1 = entre(o, .3 + ret, .62 + ret), m2 = entre(o, .44 + ret, .84 + ret), cx = sg * (a * Math.min(demi * .86, 92) + loin * 34) * (1 + z * .8), cz = -a * 62 - loin * 40;
      if (loin > 1.6) continue; const bx = Math.sin(ang) * zb, bz = Math.cos(ang) * zb, by = -74 + 7 + s.f.H / 2, cy = 0, seul = 1 - a, X = mel(bx, cx, m2), Yy = mel(by + m1 * 104 - fuite * 60, cy, m2), Z = mel(bz, cz, m2), RY = mel(ang, -sg * a * .72 + yaw * seul, m2), RX = pit * seul * m2;
      const M = chaine(dep(X, Yy, Z), rx(RX), ry(RY)); C.push([Math.hypot(X - oeil[0], Yy - oeil[1], Z - oeil[2]), s, M, s.f]);
    }
    C.sort((a, b) => b[0] - a[0]); for (const [, s, M] of C) dessinerSlab(s, M); if (gl.isContextLost()) perdu = true;
  }
  const demander = () => { if (!image0) { avant = performance.now(); image0 = requestAnimationFrame(pas); } };
  function pas(t) {
    image0 = 0; if (!d.isConnected) return; const dt = Math.min(.05, Math.max(.001, (t - avant) / 1000)); avant = t; let bouge = false; const vers = (v, c, k, eps) => { if (Math.abs(c - v) < eps) return c; bouge = true; return calme ? c : v + (c - v) * (1 - Math.exp(-k * dt)); };
    if (o !== oC) { bouge = true; o = calme ? oC : oC > o ? Math.min(1, o + dt / 1.75) : Math.max(0, o - dt / 1.3); if (o === oC) etat(); }
    if (!g?.nav) q = vers(q, p, 9, .002); z = vers(z, pres ? 1 : 0, 7, .003); if (!g?.tour) { if (Math.abs(vit) > .05) { yCible += vit * dt; vit *= Math.exp(-3 * dt); bouge = true; } } yaw = vers(yaw, yCible, 14, .002); pit = vers(pit, pCible, 12, .002);
    try { rendre(); } catch (e) { console.error(e); return; } if (bouge) image0 = requestAnimationFrame(pas);
  }

  // --- Commandes ---
  const seuls = () => L.length < 2, ouverte = () => oC === 1 && o === 1;
  function etat() {
    const f = oC === 0; scene.classList.toggle('boite', f); bOuv.hidden = !f; for (const b of [bRet, bLib, bFic, bRan]) b.hidden = f; if (nue) bRan.hidden = bLib.hidden = bFic.hidden = true; for (const b of [bOuv, bRet, bLib, bFic, bRan]) b.style.display = b.hidden ? 'none' : ''; rang.style.display = seuls() ? 'none' : ''; rang.style.visibility = f ? 'hidden' : ''; bLib.setAttribute('aria-pressed', pres); if (!L.length) return;
    nom.textContent = f ? `${L.length} ${L.length > 1 ? 'slabs' : 'slab'}` : L[p].nom; dit.textContent = f ? 'Touche la boîte pour l\'ouvrir' : nue ? 'Fais-la tourner au doigt. Touche-la pour la retourner.' : pres ? 'Fais-le tourner au doigt. Touche-le pour revenir.' : `${L[p].dit} · ${p + 1} sur ${L.length}`; ou.max = L.length - 1; ou.value = p; prec.disabled = !p; suiv.disabled = p === L.length - 1; cv.setAttribute('aria-label', f ? 'Boîte de slabs fermée' : `Slab de ${L[p].nom}, ${L[p].dit}`);
  }
  function basculer(v) { if (oC === +v) return; oC = +v; pres = false; poser0(); etat(); demander(); }
  const poser0 = () => { vit = 0; yCible = Y0 + Math.round((yaw - Y0) / (2 * Math.PI)) * 2 * Math.PI; pCible = .06; }, loupe = v => { if (!ouverte()) return; pres = v; if (!v) poser0(); etat(); demander(); };
  function aller(n) { n = Math.max(0, Math.min(L.length - 1, n)); if (n !== p) { p = n; pres = false; poser0(); for (const [k, s] of S) if (!L.some((x, i) => x.k === k && Math.abs(i - p) < 6)) { jeter(s); S.delete(k); } } etat(); demander(); }
  let g = null; cv.onpointerdown = e => { if (e.button || g) return; g = { x: e.clientX, y: e.clientY, X: e.clientX, Y: e.clientY, t: performance.now(), id: e.pointerId, q0: q, t1: performance.now(), v: 0 }; vit = 0; try { cv.setPointerCapture(e.pointerId); } catch {} };
  cv.onpointermove = e => { if (!g || e.pointerId !== g.id || !ouverte()) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; if (!g.b) { if (Math.hypot(dx, dy) < 8) return; g.b = 1; g.tour = pres || seuls(); g.nav = !g.tour; } const t = performance.now();
    if (g.tour) { const px = (e.clientX - g.X) * .0095; yCible += px; yaw = yCible; pCible = borne(pCible + (e.clientY - g.Y) * .006, -.75, .75); pit = pCible; g.v = .6 * g.v + .4 * px / Math.max(.004, (t - g.t1) / 1000); g.t1 = t; } else q = place(dx); g.X = e.clientX; g.Y = e.clientY; demander(); };
  const place = dx => { let k = g.q0 - dx / (Math.min(W, 900) * .46); return k < 0 ? k * .25 : k > L.length - 1 ? L.length - 1 + (k - L.length + 1) * .25 : k; };
  const lacher = e => { if (!g || e.pointerId !== g.id) return; const a = g; g = null; if (a.tour) { if (performance.now() - a.t1 < 80) vit = borne(a.v, -14, 14); return demander(); } if (a.nav) { const dx = e.clientX - a.x, vif = performance.now() - a.t < 300 && Math.abs(dx) > 24; return aller(Math.round(q) !== p ? Math.round(q) : vif ? p - Math.sign(dx) : p); }
    if (e.type !== 'pointerup') return; if (oC === 0) return basculer(true); if (o < 1) { o = 1; etat(); return demander(); } const r = cv.getBoundingClientRect(), c = (e.clientX - r.left) / r.width, bord = Math.max(.14, .5 - 46 / (cam.dist * cam.tan * W / H * 2)); nue ? bRet.click() : pres ? loupe(false) : c < bord ? aller(p - 1) : c > 1 - bord ? aller(p + 1) : loupe(true); }; cv.onpointerup = cv.onpointercancel = lacher;
  ou.oninput = () => aller(+ou.value); d.onkeydown = e => { if (e.target === ou) return; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const s = e.key === 'ArrowRight' ? 1 : -1; if (pres) { yCible += s * .35; demander(); } else if (oC) aller(p + s); } };
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); perdu = true; }); cv.addEventListener('webglcontextrestored', () => { G = {}; preparer(); demander(); });
  const taille = new ResizeObserver(() => { W = scene.clientWidth || 1; H = scene.clientHeight || 1; demander(); });
  try { preparer(); } catch (e) { d.remove(); throw e; }
  d.onclose = () => { taille.disconnect(); cancelAnimationFrame(image0); d.remove(); document.documentElement.classList.remove('mcouvert'); gl.getExtension('WEBGL_lose_context')?.loseContext(); apres?.(); };
  document.body.append(d); document.documentElement.classList.add('mcouvert'); d.showModal(); W = scene.clientWidth; H = scene.clientHeight; { const i = debut ? L.findIndex(y => y.x.k === debut) : -1; if (i >= 0 || nue) { p = q = Math.max(0, i); oC = 1; if (nue) { o = 1; z = 1; pres = true; } } } etat(); taille.observe(scene); bOuv.focus({ preventScroll: true }); demander(); setTimeout(() => { if (d.isConnected && !perdu) { for (let i = 0; i < Math.min(4, L.length); i++) slab(i); } }, 60);
  return { maj() { const k = L[p]?.x.k; L = objets(); if (!L.length) return d.close(); const i = L.findIndex(y => y.x.k === k); p = i >= 0 ? i : Math.min(p, L.length - 1); q = p; for (const [k2, s] of S) if (!L.some(x => x.k === k2)) { jeter(s); S.delete(k2); } if (!perdu && !nue) boite(); etat(); demander(); }, _: () => ({ o, p, q, yaw, z, S }) };
}
