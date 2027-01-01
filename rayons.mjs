// La vitrine du scellé : un meuble éclairé qui s'ouvre, chaque produit modélisé à sa vraie taille (en millimètres), sans bibliothèque.
// On touche la vitrine, les portes s'ouvrent. On zoome, on prend un produit en main, et on l'ouvre pour voir ses boosters.
import { mul, dep, rx, ry, ech, persp, chaine, borne, doux, entre, mel, balayer, reunir, arc, image, toile, possible } from './boite.mjs';
export { possible };

const rz = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }, gros = s => new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1]);
// Largeur, hauteur, épaisseur, rayon des angles, et façon de s'ouvrir : par le haut, par l'avant, ou bulle qu'on décolle
export const TAILLES = { display: [136, 78, 124, 1.2, 'haut'], etb: [190, 166, 92, 1.2, 'haut'], coffret: [214, 300, 42, 1.2, 'face'], bundle: [70, 124, 48, 1.2, 'haut'], booster: [65, 121, 7, 0, ''], blister: [205, 262, 15, 7, 'bulle'], pokebox: [128, 176, 56, 15, 'face'], deck: [74, 108, 42, 1.2, 'haut'], autre: [150, 150, 60, 1.2, 'haut'] };
// Un profil balayé vers le haut, remis dans le repère de la boîte
const debout = m => { for (const T of [m.V, m.N]) for (let i = 0; i < T.length; i += 3) { const y = T[i + 1]; T[i + 1] = T[i + 2]; T[i + 2] = -y; } return m; };
function taille(x) {
  const T = [...(TAILLES[x.t] || TAILLES.autre)], n = (x.n || '').toLowerCase();
  if (x.t === 'blister' && /blister 1 |1 booster|checklane/.test(n)) { T[0] = 128; T[1] = 232; } else if (x.t === 'blister' && /duopack|2 boosters/.test(n)) T[0] = 172;
  if (x.t === 'coffret' && /premium|upc/.test(n)) { T[0] = 330; T[1] = 250; T[2] = 84; } else if (x.t === 'coffret' && /classeur|poster/.test(n)) { T[0] = 250; T[1] = 320; T[2] = 52; }
  if (x.t === 'pokebox' && /mini ?tin/.test(n)) { T[0] = 76; T[1] = 104; T[2] = 30; T[3] = 9; } else if (x.t === 'pokebox' && /cube/.test(n)) { T[0] = 110; T[1] = 110; T[2] = 110; }
  if (x.t === 'display' && /18/.test(n)) T[2] = 66; return T;
}

// --- Formes ---
// Un booster : un coussin souple, bouts pincés et dentelés, plis près des soudures, soudure au dos
function booster(l = 65, h = 121, e = 7) {
  const V = [], N = [], nx = 40, ny = 46, s = 9, z = (u, v) => { const y = (v - .5) * h, b = h / 2 - s, k = borne((b - Math.abs(y)) / 20), c = Math.sqrt(borne(1 - Math.pow(Math.abs(u * 2 - 1), 3.2))), p = Math.sin(u * 37 + Math.sin(u * 11) * 2) * .55 * Math.exp(-Math.pow((b - Math.abs(y)) / 13, 2)) * (Math.abs(y) < b ? 1 : 0); return e / 2 * Math.pow(Math.sin(k * Math.PI / 2), .8) * (.25 + .75 * c) + p * c + .22 * (Math.abs(y) > b ? 1 + .5 * Math.sin(y * 4.2) : 1); };
  const P = (i, j, d) => { const u = i / nx, v = j / ny, dent = j === 0 || j === ny ? (i % 2 ? 1.5 : 0) * (j ? -1 : 1) : 0, tr = 1 - .018 * Math.sin(v * Math.PI); return [(u - .5) * l * tr, (v - .5) * h + dent, d * z(u, v)]; }, n = (i, j, d) => { const q = .004, u = i / nx, v = j / ny, a = (z(Math.min(1, u + q), v) - z(Math.max(0, u - q), v)) / (2 * q * l), b = (z(u, Math.min(1, v + q)) - z(u, Math.max(0, v - q))) / (2 * q * h), m = Math.hypot(a, b, 1); return [-a / m, -b / m, d / m]; };
  for (const d of [1, -1]) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (const [a, b] of d > 0 ? [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] : [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]) { V.push(...P(i + a, j + b, d)); N.push(...n(i + a, j + b, d)); }
  const f = balayer(7, h - 2, .2, [[0, -e / 2 - .9], [0, -e / 2 - .5]], { bouts: 1 }); return { V: V.concat(f.V), N: N.concat(f.N) };
}
// Une boîte aux arêtes adoucies. z0 et z1 : avant et arrière ; h0 et h1 : tranche gardée, pour la couper en corps et couvercle
function pave(L, H, E, R, [y0, y1] = [-H / 2, H / 2], [z0, z1] = [-E / 2, E / 2]) { const b = Math.min(1.1, E / 4), P = [[b, z0], [b * .3, z0 + b * .3], [0, z0 + b], [0, z1 - b], [b * .3, z1 - b * .3], [b, z1]]; return balayer(L, y1 - y0, Math.max(R, .6), P, { cy: (y0 + y1) / 2 }); }
// La coque transparente d'un blister : une bulle par booster, une pour la carte promo
const bulle = (l, h, e, cx, cy) => balayer(l, h, 7, [[0, 0], [.3, .6], [3.4, .6], [4, 1.4], [4.6, e - 3], [6, e - .8], [8, e]], { bouts: 2, cx, cy });

const VS = `#version 300 es
in vec3 p;in vec3 n;uniform mat4 M,VP;out vec3 w,no,lo,ln;void main(){vec4 q=M*vec4(p,1.);w=q.xyz;no=mat3(M)*n;lo=p;ln=n;gl_Position=VP*q;}`;
const FS = `#version 300 es
precision highp float;in vec3 w,no,lo,ln;uniform vec3 oeil,teinte,dim;uniform int genre;uniform float voile,jour,clair;uniform sampler2D av,ar,co;out vec4 s;
float pan(vec3 r,vec3 L,vec2 t,float f){vec3 U=normalize(cross(L,vec3(0,1,.01))),W=cross(U,L);float d=dot(r,L);if(d<=0.)return 0.;vec2 q=abs(vec2(dot(r,U),dot(r,W))/d);return smoothstep(t.x+f,t.x-f,q.x)*smoothstep(t.y+f,t.y-f,q.y);}
vec3 studio(vec3 r,float f){vec3 c=mix(vec3(.04,.04,.05),vec3(.2,.2,.23),smoothstep(-.6,1.,r.y));c+=vec3(1.,.97,.92)*1.1*pan(r,normalize(vec3(-.5,.62,.6)),vec2(.5,.22),f);c+=vec3(.82,.9,1.)*.8*pan(r,normalize(vec3(.92,.12,.38)),vec2(.1,.9),f);c+=vec3(1.,.95,.86)*.9*pan(r,normalize(vec3(0.,1.,.25)),vec2(1.3,.16),f);return c;}
float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
void main(){
 vec3 V=normalize(oeil-w),N=normalize(no),L=normalize(ln);if(!gl_FrontFacing)N=-N;float a=1.;vec3 c;
 if(genre==0||genre==6){ // 0 : bulle de plastique ; 6 : film tendu, avec ses plis
  if(genre==6){vec2 q=abs(L.z)>.5?lo.xy:abs(L.x)>.5?lo.zy:lo.xz;float k=.11;vec2 g=vec2(br(q*k+vec2(.6,0.))-br(q*k),br(q*k*vec2(1.,.35)+vec2(0.,.6))-br(q*k*vec2(1.,.35)));N=normalize(N+.17*(g.x*vec3(1,0,0)+g.y*vec3(0,1,0)));}
  float nv=max(dot(N,V),0.),F=.04+.96*pow(1.-nv,5.);vec3 R=reflect(-V,N);float bis=1.-smoothstep(.75,.99,abs(L.z));c=studio(R,.05)*(F*1.2+.02+(genre==0?bis*.14:.035));a=clamp(F*.6+(genre==0?.03+bis*.16:.015),0.,1.);s=vec4(c*jour,a)*voile;return;}
 float nv=max(dot(N,V),0.),F=.04+.96*pow(1.-nv,5.);vec3 R=reflect(-V,N);float l=.58+.5*max(dot(N,normalize(vec3(-.3,.7,.65))),0.);
 if(genre==1){ // emballage imprimé : avant, arrière, et côtés
  vec2 q=lo.xy/dim.xy+.5;vec3 A=abs(L);if(A.z>.55)c=L.z>0.?texture(av,vec2(q.x,1.-q.y)).rgb:texture(ar,vec2(1.-q.x,1.-q.y)).rgb;else if(A.x>A.y)c=texture(co,vec2((L.x>0.?.5-lo.z/dim.z:.5+lo.z/dim.z)*.5,1.-q.y)).rgb;else c=texture(co,vec2(.5+.5*q.x,.5-L.y*lo.z/dim.z*.98)).rgb*(L.y>0.?1.:.6);
  if(all(lessThan(abs(lo),dim*.5-1.2)))c=vec3(.62,.58,.52)*(.55+.45*smoothstep(-.5,.5,lo.y/dim.y)); // l'intérieur du carton
  c=c*(l+clair)+studio(R,.25)*(F*.55+.02);}
 else if(genre==2){c=teinte*l+studio(R,.3)*(F*.6+.02);}
 else if(genre==3){c=teinte*(studio(R,.14)*1.1+.2);}
 else if(genre==5){ // film métallisé d'un booster
  vec2 q=lo.xy/dim.xy+.5;c=L.z>=0.?texture(av,vec2(q.x,1.-q.y)).rgb:texture(ar,vec2(1.-q.x,1.-q.y)).rgb;float m=dot(c,vec3(.33));vec3 e=studio(R,.16);c=c*(l*.84+clair*.5)+e*(mix(vec3(.5),c,.55)*.34+F*.5);c+=.05*(.5+.5*cos(6.28*(R.x*1.4+R.y*1.1+vec3(0.,.33,.67))))*smoothstep(.1,.9,e.r);}
 else if(genre==7){ // métal peint
  vec2 q=lo.xy/dim.xy+.5;vec3 A=abs(L);c=A.z>.55?(L.z>0.?texture(av,vec2(q.x,1.-q.y)).rgb:texture(ar,vec2(1.-q.x,1.-q.y)).rgb):teinte;if(all(lessThan(abs(lo),dim*.5-1.2)))c=vec3(.42,.43,.46);c=c*(l*.8+clair)+studio(R,.1)*(c*.45+F*.6+.03);}
 else if(genre==8){c=texture(av,vec2(lo.x/dim.x+.5,.5-lo.y/dim.y)).rgb*(l+clair);} 
 else if(genre==9){vec2 q=lo.xy/dim.xy*2.;a=smoothstep(1.,.15,length(q))*.55;s=vec4(0.,0.,0.,a*voile);return;}
 else if(genre==10){ // bois sombre du meuble, éclairé par la rampe de chaque étagère
  float g=br(vec2(lo.x*.012,lo.y*.16+br(lo.xy*.02)*3.));c=teinte*(.72+.4*g)*l;float d=clamp((dim.y-w.y+dim.z*floor((w.y-dim.y)/dim.z+1.))/dim.z,0.,1.);c+=vec3(1.,.86,.64)*teinte*(1.9*exp(-d*3.2))*dim.x;s=vec4(c*jour,1.)*voile;return;}
 else if(genre==11){c=vec3(1.,.9,.72)*(.25+1.5*dim.x);s=vec4(c*max(jour,.5),1.)*voile;return;}
 else {c=texture(av,vec2(lo.x/dim.x+.5,.5-lo.y/dim.y)).rgb;}
 s=vec4(c*jour,a)*voile;}`;

// --- Habillages, dessinés ici : le nom de la série et l'illustration choisie. Aucun logo ni visuel officiel d'emballage ---
const POL = '"Helvetica Neue",Arial,sans-serif', teinteDe = t => { let h = 0; for (const c of t || 'x') h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
function ecrire(g, t, x, y, l, px, o = {}) { const M = String(t).split(/\s+/); let L, T = px; g.textAlign = 'center'; for (;;) { g.font = `${o.gras || 800} ${T}px ${POL}`; L = ['']; for (const m of M) { const a = (L.at(-1) + ' ' + m).trim(); if (g.measureText(a).width > l && L.at(-1)) L.push(m); else L[L.length - 1] = a; } if (T < 12 || L.length <= (o.lignes || 2) && L.every(a => g.measureText(a).width <= l)) break; T *= .93; } g.fillStyle = o.c || '#fff'; if (o.bord) { g.lineJoin = 'round'; g.lineWidth = T * .16; g.strokeStyle = o.bord; } L.forEach((a, i) => { const Y = y + (i - (L.length - 1) / 2) * T * 1.08 + T * .35; if (o.bord) g.strokeText(a, x, Y); g.fillText(a, x, Y); }); return L.length * T * 1.08; }
function fond(g, l, h, t, k = 1) {
  const d = g.createLinearGradient(0, 0, l * .6, h); d.addColorStop(0, `hsl(${t} 62% ${46 * k}%)`); d.addColorStop(.55, `hsl(${t + 18} 64% ${29 * k}%)`); d.addColorStop(1, `hsl(${t + 42} 66% ${17 * k}%)`); g.fillStyle = d; g.fillRect(0, 0, l, h);
  g.save(); g.globalCompositeOperation = 'lighter'; const c = g.createRadialGradient(l / 2, h * .42, 0, l / 2, h * .42, Math.max(l, h) * .62); c.addColorStop(0, `hsla(${t + 30} 90% 70% / .5)`); c.addColorStop(1, 'transparent'); g.fillStyle = c; g.fillRect(0, 0, l, h);
  let s = t * 7 + 1; const r = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647; g.translate(l / 2, h * .42); for (let i = 0; i < 26; i++) { g.rotate(r() * .5 + .12); g.fillStyle = `hsla(${t + 40} 95% 78% / ${.03 + r() * .06})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(l + h, -18 - r() * 50); g.lineTo(l + h, 18 + r() * 50); g.fill(); } g.restore();
}
// L'illustration d'une carte occupe le haut de la carte, sous le nom
function dessiner(g, i, x, y, l, h, plein) { if (!i) return; const W = i.width, H = i.height, sx = plein ? W * .03 : W * .085, sy = plein ? H * .115 : H * .135, sl = W - 2 * sx, sh = plein ? H * .45 : H * .35, k = Math.max(l / sl, h / sh), a = l / k, b = h / k; g.drawImage(i, sx + (sl - a) / 2, sy + (sh - b) / 2, a, b, x, y, l, h); }
function cadreArt(g, i, x, y, l, h, r, or) { g.save(); g.shadowColor = '#0009'; g.shadowBlur = r * 1.4; g.beginPath(); g.roundRect(x, y, l, h, r); g.fillStyle = '#111'; g.fill(); g.restore(); g.save(); g.beginPath(); g.roundRect(x, y, l, h, r); g.clip(); dessiner(g, i, x, y, l, h); g.restore(); g.lineWidth = Math.max(3, r * .35); g.strokeStyle = or || '#ffffffd0'; g.beginPath(); g.roundRect(x, y, l, h, r); g.stroke(); }
const OR = '#f4d27a', code = (g, x, y, l, h) => { g.fillStyle = '#fff'; g.fillRect(x, y, l, h); g.fillStyle = '#111'; for (let a = x + 6, i = 0; a < x + l - 8; i++) { const e = 1 + (i * 7 % 5) * .9; g.fillRect(a, y + 5, e, h - 10); a += e + 2 + i * 5 % 4; } };
const TYPE = { display: 'Display', etb: "Coffret Dresseur d'Élite", coffret: 'Coffret', bundle: 'Bundle', booster: 'Booster', blister: 'Blister', pokebox: 'Pokébox', deck: 'Deck', autre: '' };
function avant(x, T, i, k = 1, coupe) {
  const r = T[0] / T[1], h = Math.round((r > 1 ? 760 / r : 1000) * k), l = Math.round(h * r), t = teinteDe(x.s || x.n), nom = x.s || x.n; return toile(l, h, g => {
    fond(g, l, h, t); const m = l * .06;
    if (x.t === 'booster') { if (i) { g.save(); dessiner(g, i, 0, h * .24, l, h * .6, 1); const d = g.createLinearGradient(0, h * .2, 0, h * .9); d.addColorStop(0, `hsl(${t + 12} 62% 34%)`); d.addColorStop(.2, `hsla(${t + 12} 62% 34% / 0)`); d.addColorStop(.8, `hsla(${t + 40} 66% 18% / 0)`); d.addColorStop(1, `hsl(${t + 40} 66% 18%)`); g.fillStyle = d; g.fillRect(0, h * .2, l, h * .7); g.restore(); }
      g.fillStyle = `hsl(${t + 42} 30% 82%)`; g.fillRect(0, 0, l, h * .072); g.fillRect(0, h * .928, l, h * .072); g.fillStyle = '#0002'; for (let y = 0; y < h * .07; y += h * .009) { g.fillRect(0, y, l, 1.5); g.fillRect(0, h - y, l, 1.5); }
      ecrire(g, nom, l / 2, h * .165, l * .86, h * .075, { bord: '#0b0b14' }); ecrire(g, 'Cartes à collectionner', l / 2, h * .885, l * .8, h * .026, { gras: 600, lignes: 1 }); return; }
    if (x.t === 'etb') { g.fillStyle = '#0d0d12d8'; g.fillRect(0, h * .74, l, h * .26); g.fillStyle = OR; g.fillRect(0, h * .74, l, h * .008); if (i) cadreArt(g, i, l * .17, h * .055, l * .66, h * .64, h * .02, OR); ecrire(g, nom, l / 2, h * .825, l * .9, h * .095, { lignes: 1, c: OR }); ecrire(g, "Coffret Dresseur d'Élite", l / 2, h * .925, l * .9, h * .05, { gras: 500, lignes: 1 }); return; }
    if (x.t === 'display') { if (i) { g.save(); g.globalAlpha = .95; dessiner(g, i, l * .5, 0, l * .5, h, 1); const d = g.createLinearGradient(l * .48, 0, l * .75, 0); d.addColorStop(0, `hsl(${t + 18} 64% 31%)`); d.addColorStop(1, 'transparent'); g.globalAlpha = 1; g.fillStyle = d; g.fillRect(l * .48, 0, l * .3, h); g.restore(); } ecrire(g, nom, l * .32, h * .42, l * .54, h * .2, { bord: '#0b0b14' }); ecrire(g, /(\d+) boosters/.test(x.n) ? x.n.match(/(\d+) boosters/)[0] : '36 boosters', l * .32, h * .78, l * .5, h * .09, { gras: 600, lignes: 1, c: OR }); return; }
    if (x.t === 'coffret' && T[1] > T[0]) { // une fenêtre montre les boosters, la carte promo est au-dessus
      ecrire(g, x.n, l / 2, h * .075, l * .9, h * .055, { bord: '#0b0b14' }); if (i) { const H = h * .4, L = H * 63 / 88; g.save(); g.shadowColor = '#000a'; g.shadowBlur = 24; g.translate(l / 2, h * .345); g.drawImage(i, -L / 2, -H / 2, L, H); g.restore(); } g.fillStyle = '#0b0b10'; g.beginPath(); g.roundRect(l * .05, h * .575, l * .9, h * .375, l * .03); g.fill(); return; }
    if (x.t === 'blister') { ecrire(g, nom, l / 2, h * .115, l * .86, h * .07, { bord: '#0b0b14' }); g.fillStyle = '#0b0b14'; g.beginPath(); g.roundRect(l * .4, h * .018, l * .2, h * .026, h * .013); g.fill(); return; }
    if (i) cadreArt(g, i, m, h * .06, l - 2 * m, h * (x.t === 'pokebox' ? .64 : .6), l * .05, x.t === 'pokebox' ? OR : null); ecrire(g, x.t === 'pokebox' ? x.n : nom, l / 2, h * (i ? .8 : .45), l * .88, h * .1, { bord: '#0b0b14' }); ecrire(g, TYPE[x.t] || x.n, l / 2, h * .925, l * .86, h * .045, { gras: 600, lignes: 1 });
  });
}
function arriere(x, T, L, k = 1) {
  const r = T[0] / T[1], h = Math.round((r > 1 ? 640 / r : 860) * k), l = Math.round(h * r), t = teinteDe(x.s || x.n); return toile(l, h, g => { fond(g, l, h, t, .62); const m = l * .07, b = x.t === 'booster' ? h * .1 : h * .06; g.fillStyle = '#ffffffec'; g.beginPath(); g.roundRect(m, b, l - 2 * m, h - 2 * b, l * .03); g.fill(); let y = b + h * .09; L.forEach((s, j) => { y += ecrire(g, s, l / 2, y, l - 3.4 * m, (j ? .05 : .07) * h * Math.min(1, 4 / L.length), { c: '#17171c', gras: j ? 500 : 800, lignes: j ? 1 : 2 }) + h * .035 * Math.min(1, 4 / L.length); }); code(g, l * .34, h - b - h * .15, l * .32, h * .11); });
}
// À gauche la tranche, à droite le dessus
function cotes(x, T, i) { const t = teinteDe(x.s || x.n); return toile(1024, 512, g => { g.save(); g.beginPath(); g.rect(0, 0, 512, 512); g.clip(); fond(g, 512, 512, t, .8); g.translate(256, 256); g.scale(1, T[2] / T[1]); ecrire(g, x.s || x.n, 0, 0, 440, 92, { lignes: 3, bord: '#0b0b14' }); g.restore(); g.save(); g.translate(512, 0); g.beginPath(); g.rect(0, 0, 512, 512); g.clip(); fond(g, 512, 512, t, 1); if (i && x.t !== 'coffret') { g.globalAlpha = .5; dessiner(g, i, 0, 0, 512, 512, 1); g.globalAlpha = 1; } g.translate(256, 256); g.scale(1, T[0] / T[2]); ecrire(g, x.s || x.n, 0, 0, 460, Math.min(92, 190 * T[2] / T[0]), { lignes: 1, bord: '#0b0b14' }); g.restore(); }); }

const CSS = `.ray{touch-action:none;position:relative;background:radial-gradient(90% 62% at 50% 40%,#3b3a42,#1e1e24 55%,#0f0f12)}.ray canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab}.ray.ferme canvas{cursor:pointer}.rayact{display:flex;justify-content:center;gap:6px;margin:0 0 8px}.rayact button{min-height:44px;white-space:nowrap;font-size:.88rem;background:#ffffff1f;border-color:#ffffff33;color:#fff;padding-inline:13px}.rayact button.fort{background:#f4c430;color:#17171c;border-color:#f4c430}.raynom{display:block;font-size:1.05rem}.raycon{list-style:none;margin:2px auto 10px;padding:0;max-width:420px;display:grid;gap:4px;text-align:left;font-size:.92rem;max-height:22vh;overflow:auto}.raycon li{display:flex;gap:10px;padding:5px 12px;background:#ffffff14;border-radius:10px}.raycon b{min-width:34px;color:#f4c430}.raycon p{margin:2px 4px;font-size:.8rem;color:#c9c9d2;text-align:center}`;
export function ouvrir({ el, titre, objets, ouvrir: fiche, apres, urls, contenu, artDe, nomDe = x => x.n }) {
  if (!document.getElementById('raycss')) document.head.append(el('style', CSS, { id: 'raycss' }));
  const bt = (t, n, f, c) => { const b = el('button', t, { type: 'button', className: c || '' }); if (n) b.setAttribute('aria-label', n); b.onclick = f; return b; }, d = el('dialog', null, { className: 'mc' }), haut = el('div', null, { className: 'mchaut' }), scene = el('div', null, { className: 'mcscene ray ferme' }), cv = el('canvas'), bas = el('div', null, { className: 'mcbas' }), nom = el('strong', '', { className: 'raynom' }), dit = el('span', '', { className: 'mcdit' }), act = el('div', null, { className: 'rayact' }), liste = el('ul', null, { className: 'raycon' });
  const bOuv = bt('Ouvrir la vitrine', '', () => portes(1), 'fort'), bDeb = bt('Ouvrir', 'Ouvrir ce produit pour voir ce qu\'il contient', () => deballer(!deb), 'fort'), bRet = bt('Retourner', '', () => { yC += Math.PI; demander(); }), bFic = bt('Fiche', '', () => choix && fiche(choix.x)), bPos = bt('Reposer', 'Reposer le produit sur son étagère', () => prendre(null)), bFer = bt('Fermer la vitrine', '', () => portes(0)), bMoins = bt('−', 'Voir de plus loin', () => zoomer(1.35)), bPlus = bt('+', 'Voir de plus près', () => zoomer(1 / 1.35));
  d.setAttribute('aria-label', 'Vue 3D : ' + titre); dit.setAttribute('role', 'status'); cv.setAttribute('role', 'img'); haut.append(el('strong', titre), bt('Fermer', '', () => d.close())); scene.append(cv); act.append(bOuv, bDeb, bRet, bFic, bPos, bMoins, bPlus, bFer); bas.append(nom, dit, liste, act); d.append(haut, scene, bas);
  const calme = matchMedia('(prefers-reduced-motion:reduce)').matches, FOV = .5, TAN = Math.tan(FOV / 2), HE = 338, PRO = 190; // hauteur d'une étagère, profondeur du meuble
  let O = objets(), W = 1, H = 1, gl, prog, u = {}, G = {}, tex = new Map(), anis, perdu = false, vide, Lm = 420, rangs = [], blocs = [], Hm = HE;
  let o = 0, oC = 0, choix = null, f = 0, fC = 0, deb = false, b = 0, yaw = 0, yC = -.45, pit = .1, pC = .1, vit = 0, tx = 0, ty = 0, D = 900, txC = 0, tyC = 0, DC = 900, img = 0, avantT = 0, g = null, doigts = new Map(), pince = 0;

  // --- Rangement : on remplit chaque étagère à la largeur du meuble ---
  const parT = ['etb', 'display', 'coffret', 'pokebox', 'bundle', 'deck', 'blister', 'booster', 'autre'];
  function ranger() {
    Lm = innerWidth > 1000 ? 1080 : innerWidth > 640 ? 760 : 470; rangs = []; blocs = []; const B = O.map(y => ({ ...y, T: taille(y.x), q: y.x.q || 1 })).sort((a, c) => parT.indexOf(a.x.t) - parT.indexOf(c.x.t) || (a.x.s || '').localeCompare(c.x.s || '', 'fr')); let L = [], l = 0;
    for (const y of B) { const w = Math.min(y.T[0], Lm - 40); if (l + w + 20 > Lm - 20 && L.length) { rangs.push([L, l]); L = []; l = 0; } L.push(y); l += w + 20; } if (L.length) rangs.push([L, l]);
    const mini = innerWidth > 1000 ? 2 : 3; while (rangs.length < mini) rangs.push([[], 0]); Hm = rangs.length * HE;
    rangs.forEach(([L, l], r) => { let X = -(l - 20) / 2; const sol = Hm / 2 - (r + 1) * HE + 9; for (const y of L) { const [a, h, e] = y.T; blocs.push({ ...y, X: X + a / 2, Y: sol + h / 2, Z: Math.min(PRO / 2 - 14 - e / 2, 26), n: Math.min(y.q, Math.max(1, Math.floor((PRO - 24) / (e + 3)))) }); X += a + 20; } });
    G.meuble = null;
  }
  // --- Préparation ---
  const tampon = m => { const v = gl.createVertexArray(); gl.bindVertexArray(v); for (const [a, t] of [['p', m.V], ['n', m.N]]) { const i = gl.getAttribLocation(prog, a), c = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, c); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(t), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0); } return { v, n: m.V.length / 3 }; };
  const texture = i => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (anis) gl.texParameterf(gl.TEXTURE_2D, anis.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
  const forme = (c, f) => G[c] ??= tampon(f());
  function preparer() {
    gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' }); prog = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(prog, x); }
    gl.linkProgram(prog); gl.useProgram(prog); for (const k of ['M', 'VP', 'oeil', 'teinte', 'dim', 'genre', 'voile', 'jour', 'clair', 'av', 'ar', 'co']) u[k] = gl.getUniformLocation(prog, k); gl.uniform1i(u.av, 0); gl.uniform1i(u.ar, 1); gl.uniform1i(u.co, 2); anis = gl.getExtension('EXT_texture_filter_anisotropic'); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    G = {}; tex = new Map(); vide = texture(toile(4, 4, g => { g.fillStyle = '#8a8a92'; g.fillRect(0, 0, 4, 4); })); perdu = false;
  }
  const arts = new Map(); // une illustration n'est lue qu'une fois
  const art = x => { const c = x.img ? 'p' + x.k : x.ref?.id || (urls(x)[0] || ''); if (!c) return Promise.resolve(null); if (!arts.has(c)) arts.set(c, (async () => { if (x.img) return image(x.img); for (const h of urls(x)) { try { return await image(h); } catch {} } return null; })().catch(() => null)); return arts.get(c); };
  // Textures d'un objet : nettes pour celui qu'on tient, légères sur l'étagère
  function peau(x, T, c, net) {
    const k = c + (net ? '+' : ''), y = tex.get(k); if (y) { y.vu = performance.now(); return y; } if (net && tex.get(c) && !tex.get(c).pret) net = false; const s = { vu: performance.now(), pret: 0 }, q = net ? 1.25 : .5, N = nomDe(x), C = x.t !== 'booster' && contenu(x), dos = [N, !x.s || N.toLowerCase().includes(x.s.toLowerCase()) ? '' : x.s, ...(C?.l || []).slice(0, 6).map(([s, n]) => `${n} × ${s || 'série non précisée'}`), x.nt ? 'À noter : ' + x.nt : ''].filter(Boolean); tex.set(k, s);
    const poser = (i, photo) => { for (const n of ['av', 'ar', 'co']) if (s[n]) gl.deleteTexture(s[n]); s.av = texture(photo ? toile(Math.round(900 * q * Math.min(1, T[0] / T[1])), Math.round(900 * q * Math.min(1, T[1] / T[0])), (g, l, h) => { const e = Math.max(l / i.width, h / i.height); g.drawImage(i, (l - i.width * e) / 2, (h - i.height * e) / 2, i.width * e, i.height * e); }) : avant({ ...x, n: N }, T, i, q)); s.ar = texture(arriere(x, T, dos, q * .8)); if (x.t !== 'booster' && x.t !== 'blister') s.co = texture(cotes({ ...x, n: N }, T, photo ? null : i)); };
    poser(null); art(x).then(i => { s.pret = 1; if (!i || perdu || !d.isConnected || tex.get(k) !== s) return; poser(i, !!x.img); demander(); }); return s;
  }
  function promo(x, c) { const k = 'c:' + c; if (!tex.get(k)) { const s = { vu: 0 }; tex.set(k, s); art(x.img ? { ...x, img: null } : x).then(i => { if (i && !perdu && d.isConnected && tex.get(k) === s) { s.av = texture(toile(315, 440, (g, l, h) => g.drawImage(i, 0, 0, l, h))); demander(); } }); } const s = tex.get(k); s.vu = performance.now(); return s; }
  function menage() { if (tex.size < 70) return; const L = [...tex].sort((a, c) => a[1].vu - c[1].vu).slice(0, tex.size - 50); for (const [k, s] of L) { for (const n of ['av', 'ar', 'co']) if (s[n]) gl.deleteTexture(s[n]); tex.delete(k); } }

  // --- Dessin ---
  let JOUR = 1, CLAIR = .1;
  function peindre(t, M, { genre = 2, c = [1, 1, 1], av, ar, co, dim = [1, 1, 1], voile = 1, jour = JOUR, clair = CLAIR } = {}) { gl.uniformMatrix4fv(u.M, false, M); gl.uniform1i(u.genre, genre); gl.uniform3fv(u.teinte, c); gl.uniform3fv(u.dim, dim); gl.uniform1f(u.voile, voile); gl.uniform1f(u.jour, jour); gl.uniform1f(u.clair, clair); [av, ar, co].forEach((x, i) => { if (x) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); } }); gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(t.v); gl.drawArrays(gl.TRIANGLES, 0, t.n); }
  const verre = f => { gl.depthMask(false); gl.enable(gl.CULL_FACE); for (const x of [gl.FRONT, gl.BACK]) { gl.cullFace(x); f(); } gl.disable(gl.CULL_FACE); gl.depthMask(true); };
  const sac = () => forme('booster', () => booster());
  const unBooster = (M, s, o = {}) => peindre(sac(), M, { genre: 5, av: s.av, ar: s.ar, dim: [65, 121, 7], ...o });
  // Les boosters visibles à travers une fenêtre ou une bulle
  const montres = (x, n) => { const C = contenu(x), R = []; for (const [s, k] of C?.l || []) for (let i = 0; i < k && R.length < n; i++) R.push(s); while (R.length < n) R.push(C?.l?.length ? R[R.length % C.l.length] : x.s || ''); return R.slice(0, n).map(s => peau(artDe(x, s), TAILLES.booster, 'b:' + s + '|' + (artDe(x, s).ref?.id || ''), false)); };
  function produit(y, M, k, net) { // k : ouverture, de 0 (scellé) à 1 (ouvert)
    const x = y.x, T = y.T, [l, h, e, r, mode] = T, s = peau(x, T, y.k, net), c = `${x.t}${l}x${h}x${e}`, O = { genre: x.t === 'pokebox' ? 7 : 1, av: s.av, ar: s.ar, co: s.co, dim: [l, h, e], c: hsl(teinteDe(x.s || nomDe(x))) }, v = 1 - entre(k, .5, .95), desc = mul(dep(0, -entre(k, .45, 1) * (H / W > 1.2 ? 210 : 170), -entre(k, .45, 1) * 60), M);
    if (x.t === 'booster') return unBooster(M, s);
    if (v <= 0) return; O.voile = v;
    if (x.t === 'blister') {
      const nB = l < 150 ? 1 : l < 190 ? 2 : 3, N = montres(x, nB), P = nB > 1 ? N.map((_, i) => [(i - (nB - 1) / 2) * 62, 8 + (nB === 3 && i === 1 ? 7 : 0)]) : [[0, 2]], coul = entre(k, 0, .4);
      peindre(forme(c + 'dos', () => balayer(l, h, r, [[0, -e / 2], [0, -e / 2 + 1.2]])), desc, { ...O, genre: 1, co: s.av, dim: [l, h, e] }); N.forEach((a, i) => unBooster(chaine(desc, dep(P[i][0], P[i][1], -e / 2 + 6 + i * .6), gros(nB === 3 ? .92 : 1)), a, { voile: v * (1 - coul) }));
      if (h > 240) { const a = promo(x, y.k); if (a.av) peindre(forme('promo', () => balayer(l < 190 ? 48 : 55, l < 190 ? 67 : 77, 2.4, [[0, 0], [0, .5]])), chaine(desc, dep(0, -h / 2 + 48, -e / 2 + 2)), { genre: 8, av: a.av, dim: [l < 190 ? 48 : 55, l < 190 ? 67 : 77, 1], voile: v }); }
      return verre(() => peindre(forme(c + 'bul', () => reunir(...P.map(p => bulle(nB === 3 ? 62 : 70, 126, e - 1, ...p)), ...(h > 240 ? [bulle(66, 86, 6, 0, -h / 2 + 48)] : []))), chaine(desc, dep(0, coul * 30, -e / 2 + 1 + coul * 90), rx(-coul * .5)), { genre: 0, c: [.9, .95, 1], voile: v * (1 - entre(k, .25, .5)) }));
    }
    const fen = x.t === 'coffret' && h > l && !x.img;
    if (k <= 0) { peindre(forme(c, () => pave(l, h, e, r)), M, O); if (fen) fenetre(M, 1); }
    else if (mode === 'haut') {
      const p = h * .1, a = entre(k, .12, .5); peindre(forme(c + 'bas', () => debout(balayer(l, e, r + .6, [[1, -h / 2], [0, -h / 2 + 1], [0, p], [1.6, p], [1.8, -h / 2 + 3]], { bouts: 1 }))), desc, O);
      peindre(forme(c + 'cou', () => debout(balayer(l + .6, e + .6, r + .6, [[2, p + 2], [0, p], [0, h / 2 - 1], [1, h / 2]], { bouts: 2 }))), chaine(desc, dep(0, a * 40, -a * 20), dep(0, p, -e / 2), rx(-a * 1.9), dep(0, -p, e / 2)), O);
    } else { const a = entre(k, .12, .5), z = e * .1; peindre(forme(c + 'fond', () => balayer(l, h, r, [[1, -e / 2], [0, -e / 2 + 1], [0, z], [1.8, z], [2, -e / 2 + 3]], { bouts: 1 })), desc, O); peindre(forme(c + 'dedans', () => balayer(l - 4, h - 4, r, [[0, -e / 2 + 3], [0, -e / 2 + 3.4]])), desc, { genre: 2, c: [.13, .13, .16], voile: v });
      const P = chaine(desc, dep(-l / 2, 0, z), ry(-a * 2.1), dep(l / 2, 0, -z)); peindre(forme(c + 'face', () => balayer(l + .4, h + .4, r, [[2, z + 1], [0, z], [0, e / 2 - 1], [1, e / 2]], { bouts: 2 })), P, O); if (fen) fenetre(P, 1 - a); }
    function fenetre(Q, v2) { const n = l > 205 ? 3 : 2, y0 = -h * .2625; if (v2 > .05) montres(x, n).forEach((a, i) => unBooster(chaine(Q, dep((i - (n - 1) / 2) * l * .285, y0, e / 2 - .4), gros(h * .36 / 121 * .96)), a, { voile: v * v2 })); verre(() => peindre(forme(c + 'vit', () => bulle(l * .92, h * .385, 6, 0, y0)), chaine(Q, dep(0, 0, e / 2)), { genre: 0, voile: v * v2 })); }
    // Le film du scellé s'efface le premier
    const fv = 1 - entre(k, 0, .14); if (fv > 0 && x.t !== 'pokebox' || fv > 0 && !k) verre(() => peindre(forme(c + 'film', () => pave(l + 1, h + 1, e + (fen ? 15 : 1), r + .5)), M, { genre: 6, voile: fv }));
  }
  const hsl = t => { const f = n => { const k = (n + t / 30) % 12, a = .62 * Math.min(.36, .64); return .36 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
  function meuble(ouv) {
    const e = 14, bois = [.2, .145, .11], lum = .5 + .5 * entre(ouv, .15, .6), K = { genre: 10, c: bois, dim: [lum, Hm / 2 - HE, HE] };
    if (!G.meuble) { const P = (l, h, p, x, y, z) => { const m = pave(l, h, p, .6); for (let i = 0; i < m.V.length; i += 3) { m.V[i] += x; m.V[i + 1] += y; m.V[i + 2] += z; } return m; }, A = [P(Lm + 2 * e, Hm + 2 * e, 8, 0, 0, -PRO / 2 - 4), P(e, Hm + 2 * e, PRO, -Lm / 2 - e / 2, 0, 0), P(e, Hm + 2 * e, PRO, Lm / 2 + e / 2, 0, 0), P(Lm + 2 * e + 16, 20, PRO + 20, 0, Hm / 2 + 10, 4), P(Lm + 2 * e + 16, 34, PRO + 12, 0, -Hm / 2 - 17, 2)]; for (let i = 1; i < rangs.length; i++) A.push(P(Lm, 9, PRO - 8, 0, Hm / 2 - i * HE + 4.5, -2)); A.push(P(Lm, 9, PRO - 8, 0, -Hm / 2 + 4.5, -2)); G.meuble = tampon(reunir(...A)); G.led = tampon(reunir(...rangs.map((_, i) => P(Lm - 20, 3, 5, 0, Hm / 2 - i * HE - 3, PRO / 2 - 16))));
      const q = (Lm + 2 * e) / 2, m = Hm + 2 * e - 4; G.porte = tampon(reunir(balayer(q - 1, m, 3, [[0, 0], [0, 9], [1, 10], [17, 10], [18, 9], [18, 0]], { bouts: 0 }))); G.carreau = tampon(balayer(q - 30, m - 30, 2, [[0, 3], [0, 5]])); G.bouton = tampon(balayer(6, 120, 3, [[0, 10], ...arc(20, 3).map(([a, z]) => [a, z])])); G.plaque = tampon(balayer(190, 58, 5, [[0, 0], ...arc(3, 1.4)]));
      if (G.plaqueT) gl.deleteTexture(G.plaqueT); const N = O.reduce((a, y) => a + (y.x.q || 1), 0); G.plaqueT = texture(toile(950, 290, (g, w, h) => { const d = g.createLinearGradient(0, 0, w, h); d.addColorStop(0, '#e9c24a'); d.addColorStop(.5, '#ffe9a0'); d.addColorStop(1, '#d9ab2c'); g.fillStyle = d; g.fillRect(0, 0, w, h); ecrire(g, 'Mon scellé', w / 2, h * .38, w * .9, 120, { c: '#17171c', lignes: 1 }); ecrire(g, `${N} ${N > 1 ? 'produits' : 'produit'}`, w / 2, h * .76, w * .9, 70, { c: '#17171c', gras: 600, lignes: 1 }); })); }
    peindre(G.meuble, dep(0, 0, 0), K); peindre(G.led, dep(0, 0, 0), { genre: 11, dim: [lum, 1, 1] }); return { e, K };
  }
  function portesDessin(ouv, e) {
    const q = (Lm + 2 * e) / 2, a = entre(ouv, 0, .6) * 2.05; for (const s of [-1, 1]) { const M = chaine(dep(s * (Lm / 2 + e), 0, PRO / 2 + 1), ry(s * a), dep(-s * q / 2, 0, 0)); peindre(G.porte, M, { genre: 3, c: [.34, .31, .29] }); peindre(G.bouton, mul(M, dep(-s * (q / 2 - 10), cadreY(), 0)), { genre: 3, c: [1, .82, .4] }); gl.depthMask(false); peindre(G.carreau, M, { genre: 2, c: [.02, .02, .028], voile: .22 - .14 * entre(ouv, 0, .5) }); peindre(G.carreau, M, { genre: 0, voile: 1 }); gl.depthMask(true); }
    const v = 1 - entre(ouv, .1, .35); if (v > 0) peindre(G.plaque, dep(0, cadreY() + 118, PRO / 2 + 24 + entre(ouv, 0, .3) * 60), { genre: 8, av: G.plaqueT, dim: [190, 58, 1], voile: v, clair: .25 });
  }
  // Vue d'ensemble : la largeur du meuble, et le plus d'étagères possible
  const asp = () => W / H, loinMax = () => Math.max((Lm + 70) / 2 / (TAN * asp()), Math.min(Hm + 90, HE * 3 + 90) / 2 / TAN) + PRO / 2, large = () => (Lm + 34) / 2 / (TAN * asp()) + PRO / 2, cadreY = () => { const v = Math.min(Hm + 90, 2 * TAN * (loinMax() - PRO / 2)); return Math.max(0, Hm / 2 - v / 2 + 45); };
  const limites = () => { const k = DC - PRO / 2, a = Math.max(0, Lm / 2 - TAN * asp() * k * .8), c = Math.max(0, Hm / 2 + 20 - TAN * k * .86); txC = borne(txC, -a, a); tyC = borne(tyC, -c, c); };
  function rendre() {
    if (perdu) return; const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(W * dpr), h = Math.round(H * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const vers = entre(o, .2, 1), lac = 1 - vers, dist = mel(loinMax(), D, vers), X = mel(0, tx, vers), Y = mel(cadreY(), ty, vers), rot = -.34 * lac * (1 - .5 * entre(o, 0, .3)), vue = chaine(dep(0, 0, -dist), rx(.05 * lac + .03), ry(rot), dep(-X, -Y, 0)); gl.uniformMatrix4fv(u.VP, false, mul(persp(FOV, asp(), 30, 9000), vue));
    const inv = chaine(dep(X, Y, 0), ry(-rot), rx(-(.05 * lac + .03)), dep(0, 0, dist)), oeil = [inv[12], inv[13], inv[14]]; gl.uniform3fv(u.oeil, oeil); cam = { dist, X, Y };
    CLAIR = .12; JOUR = (.72 + .28 * entre(o, .1, .55)) * (1 - .78 * f); const { e } = meuble(o), demi = TAN * dist + 220;
    for (const y of blocs) { if (Math.abs(y.Y - Y) > demi || o < .01 && Math.abs(y.Y - Y) > demi) continue; const pris = choix === y; for (let i = y.n - 1; i >= 0; i--) { if (pris && !i && f > 0) continue; const M = dep(y.X + i * 1.5, y.Y, y.Z - i * (y.T[2] + 3)); produit(y, M, 0); } if (!pris || f < .5) { gl.depthMask(false); peindre(forme('ombre', () => balayer(1, 1, .1, [[0, 0], [0, .01]])), chaine(dep(y.X, y.Y - y.T[1] / 2 + .6, y.Z + 6), rx(-Math.PI / 2), ech(y.T[0] + 34, y.T[2] + 44)), { genre: 9, dim: [1, 1, 1] }); gl.depthMask(true); } }
    portesDessin(o, e);
    if (choix && f > 0) { // le produit en main vient devant, tout le reste s'assombrit
      gl.clear(gl.DEPTH_BUFFER_BIT); JOUR = 1; CLAIR = .34; const T = choix.T, p = Math.hypot(T[0], T[2]) , dz = Math.max(T[1] / 2 / (TAN * .76), p / 2 / (TAN * asp() * .84)) + T[2] / 2, k = doux(f), Mz = mel(0, dist - dz, k), M = chaine(dep(mel(choix.X, X, k), mel(choix.Y, Y + .03 * Mz, k) + Math.sin(k * Math.PI) * 10, mel(choix.Z, 0, k) + Mz), rx(pit * k), ry(yaw * k)); produit(choix, M, b, f > .6); if (b > .3) sortis(dist, X, Y);
    }
    menage(); if (gl.isContextLost()) perdu = true;
  }
  // Ce que le produit contient : un booster par série, avec le nombre écrit dessous
  function sortis(dist, X, Y) {
    const C = contenu(choix.x), L = (C?.l?.length ? C.l : C?.n ? [['', C.n]] : []).slice(0, 9); if (!L.length) return; const col = Math.min(L.length, asp() > 1 ? 6 : L.length === 4 ? 2 : 3), lig = Math.ceil(L.length / col), lw = 84, lh = 172, dz = Math.max(lig * lh / 2 / (TAN * .94), (Math.max(2, col) * lw + 10) / 2 / (TAN * asp() * .94)) + 10;
    L.forEach(([s, n], i) => { const r = Math.floor(i / col), nb = Math.min(col, L.length - r * col), pente = .03 * (dist - dz), cx = (i % col - (nb - 1) / 2) * lw, cy = ((lig - 1) / 2 - r) * lh + 11 + pente, m = entre(b, .34 + i * .04, .74 + i * .04), x2 = artDe(choix.x, s), a = peau(x2, TAILLES.booster, 'b:' + s + '|' + (x2.ref?.id || ''), true), z = dist - dz;
      if (m <= 0) return; for (let j = Math.min(n, 3) - 1; j >= 0; j--) unBooster(chaine(dep(X + cx * m + j * 3 * m, Y + mel(-60, cy, m) + j * 1.6, mel(z - 120, z, m) - j * 9), rz(Math.sin(i * 7) * .03 * m), ry(mel(2.6, -.16 + Math.sin(yaw) * .3, m))), a, { voile: entre(m, 0, .25) });
      const t = etiquetteDe(s, n); peindre(forme('carton', () => balayer(80, 20, 4, [[0, 0], [0, .6]])), dep(X + cx, Y + cy - 74, z + 6), { genre: 8, av: t, dim: [80, 20, 1], voile: entre(b, .8, 1), clair: .2 }); });
  }
  const plaques = new Map(), etiquetteDe = (s, n) => { const k = s + n; if (!plaques.has(k)) plaques.set(k, texture(toile(480, 120, (g, l, h) => { g.fillStyle = '#17171c'; g.fillRect(0, 0, l, h); g.textAlign = 'left'; g.fillStyle = '#f4c430'; g.font = `800 58px ${POL}`; const a = `×${n}`; g.fillText(a, 22, 80); const q = g.measureText(a).width + 40; ecrire(g, s || 'boosters', q + (l - q - 14) / 2, h / 2, l - q - 14, 44, { gras: 700 }); }))); return plaques.get(k); };
  let cam = { dist: 900, X: 0, Y: 0 };

  // --- Mouvement ---
  const demander = () => { if (!img) { avantT = performance.now(); img = requestAnimationFrame(pas); } };
  function pas(t) {
    img = 0; if (!d.isConnected) return; const dt = Math.min(.05, Math.max(.001, (t - avantT) / 1000)); avantT = t; let bouge = false; const v = (a, c, k, e) => { if (Math.abs(c - a) < e) return c; bouge = true; return calme ? c : a + (c - a) * (1 - Math.exp(-k * dt)); }, droit = (a, c, s) => { if (a === c) return a; bouge = true; if (calme) return c; return c > a ? Math.min(c, a + dt / s) : Math.max(c, a - dt / s); };
    o = droit(o, oC, 1.9); f = droit(f, fC, .55); b = droit(b, deb ? 1 : 0, 1.8); if (!f && !fC && choix) { choix = null; etat(); } if (Math.abs(vit) > .05 && !g) { yC += vit * dt; vit *= Math.exp(-3 * dt); bouge = true; } yaw = v(yaw, yC, 14, .002); pit = v(pit, pC, 12, .002); D = v(D, DC, 9, .3); tx = v(tx, txC, 11, .1); ty = v(ty, tyC, 11, .1);
    try { rendre(); } catch (e) { console.error(e); return; } if (bouge) img = requestAnimationFrame(pas);
  }
  function etat() {
    const ferme = !oC, main = !!choix && fC; scene.classList.toggle('ferme', ferme); for (const [c, m] of [[bOuv, ferme], [bDeb, main && dedans()], [bRet, main && !deb], [bFic, main], [bPos, main], [bMoins, !ferme && !main], [bPlus, !ferme && !main], [bFer, !ferme && !main]]) { c.hidden = !m; c.style.display = m ? '' : 'none'; } bDeb.textContent = deb ? 'Refermer' : 'Ouvrir'; liste.replaceChildren(); liste.hidden = true;
    const N = O.reduce((a, y) => a + (y.x.q || 1), 0); if (ferme) { nom.textContent = 'Ma vitrine'; dit.textContent = 'Touche la vitrine pour l\'ouvrir'; } else if (!main) { nom.textContent = `${N} ${N > 1 ? 'produits scellés' : 'produit scellé'}`; dit.textContent = 'Touche un produit pour le prendre. Pince pour zoomer.'; }
    else { nom.textContent = choix.nom + (choix.q > 1 ? ` ×${choix.q}` : ''); dit.textContent = choix.dit; if (deb) { const C = contenu(choix.x); liste.hidden = false; liste.append(...(C.l?.length ? C.l : [['Boosters, séries non connues', C.n]]).map(([s, n]) => { const l = el('li'); l.append(el('b', '×' + n), el('span', s || 'Série non précisée')); return l; }), el('p', [C.promo?.length ? `Carte promo : ${C.promo.join(', ')}.` : '', C.dit].filter(Boolean).join(' '))); } } cv.setAttribute('aria-label', ferme ? 'Vitrine fermée' : main ? choix.nom : 'Vitrine ouverte');
  }
  const dedans = () => { const C = choix && choix.x.t !== 'booster' && contenu(choix.x); return !!(C && (C.l?.length || C.n)); };
  function portes(v) { if (oC === v) return; oC = v; if (v) { DC = Math.min(large(), loinMax()); D = loinMax(); tyC = Hm / 2; txC = 0; limites(); ty = tyC; } choix = choix && v ? choix : null; fC = 0; deb = false; etat(); demander(); }
  function prendre(y) { if (y) { choix = y; f = 0; fC = 1; yaw = 0; yC = -.42; pC = .1; vit = 0; b = 0; deb = false; } else { fC = 0; deb = false; yC = Math.round(yC / (2 * Math.PI)) * 2 * Math.PI; } etat(); demander(); }
  function deballer(v) { if (v && !dedans()) return; deb = v; yC = Math.round((yC + .42) / (2 * Math.PI)) * 2 * Math.PI - .42; pC = .1; etat(); demander(); }
  function zoomer(k, px, py) { const a = DC; DC = borne(DC * k, 330, Math.max(loinMax(), large())); const q = a - DC; if (px !== undefined) { txC += (px / W - .5) * 2 * TAN * asp() * q; tyC -= (py / H - .5) * 2 * TAN * q; } limites(); demander(); }
  const toucher = e => { const r = cv.getBoundingClientRect(), X = (e.clientX - r.left) / r.width * 2 - 1, Y = 1 - (e.clientY - r.top) / r.height * 2; return blocs.map(y => { const z = cam.dist - y.Z - y.T[2] / 2, x = cam.X + X * TAN * asp() * z, v = cam.Y + Y * TAN * z; return { y, k: Math.max(Math.abs(x - y.X) - y.T[0] / 2, Math.abs(v - y.Y) - y.T[1] / 2) }; }).filter(q => q.k < 22).sort((a, c) => a.k - c.k)[0]?.y; };
  cv.onpointerdown = e => { if (e.button) return; try { cv.setPointerCapture(e.pointerId); } catch {} doigts.set(e.pointerId, e); if (doigts.size === 2) { const [a, c] = [...doigts.values()]; pince = Math.hypot(a.clientX - c.clientX, a.clientY - c.clientY); if (g) g.b = 1; } else if (!g) g = { id: e.pointerId, x: e.clientX, y: e.clientY, X: e.clientX, Y: e.clientY, t: performance.now(), v: 0 }; vit = 0; };
  cv.onpointermove = e => { if (!doigts.has(e.pointerId)) return; doigts.set(e.pointerId, e); if (!oC || o < 1) return; const r = cv.getBoundingClientRect();
    if (doigts.size === 2) { const [a, c] = [...doigts.values()], k = Math.hypot(a.clientX - c.clientX, a.clientY - c.clientY); if (!choix && k > 10) { zoomer(pince / k, (a.clientX + c.clientX) / 2 - r.left, (a.clientY + c.clientY) / 2 - r.top); D = DC; tx = txC; ty = tyC; } pince = k; return; }
    if (!g || e.pointerId !== g.id) return; if (!g.b) { if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 8) return; g.b = 1; } const dx = e.clientX - g.X, dy = e.clientY - g.Y, t = performance.now(); if (choix) { const q = dx * .0095; yC += q; if (!deb) yaw = yC; pC = borne(pC + dy * .006, -.8, .8); g.v = .6 * g.v + .4 * q / Math.max(.004, (t - g.t) / 1000); } else { const q = 2 * TAN * (D - PRO / 2) / H; txC -= dx * q; tyC += dy * q; limites(); tx = txC; ty = tyC; } g.t = t; g.X = e.clientX; g.Y = e.clientY; demander(); };
  cv.onpointerup = cv.onpointercancel = e => { doigts.delete(e.pointerId); if (!g || e.pointerId !== g.id) return; const a = g; g = null; if (a.b) { if (choix && performance.now() - a.t < 80) vit = borne(a.v, -12, 12); return demander(); } if (e.type !== 'pointerup') return; if (!oC) return portes(1); if (o < 1) { o = 1; return demander(); } if (choix) return dedans() ? deballer(!deb) : prendre(null); const y = toucher(e); if (y) prendre(y); };
  cv.addEventListener('wheel', e => { e.preventDefault(); if (!oC || choix) return; const r = cv.getBoundingClientRect(); if (e.ctrlKey || e.metaKey) zoomer(Math.exp(e.deltaY * .01), e.clientX - r.left, e.clientY - r.top); else { const q = 2 * TAN * (D - PRO / 2) / H; txC += e.deltaX * q; tyC -= e.deltaY * q; limites(); demander(); } }, { passive: false });
  d.addEventListener('cancel', e => { if (choix) { e.preventDefault(); prendre(null); } });
  d.onkeydown = e => { const s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!s || !oC) return; e.preventDefault(); if (choix && !deb && s[0]) { const i = blocs.indexOf(choix) + s[0]; if (blocs[i]) prendre(blocs[i]); } else if (!choix) { txC += s[0] * 120; tyC += s[1] * 160; limites(); demander(); } };
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); perdu = true; }); cv.addEventListener('webglcontextrestored', () => { preparer(); plaques.clear(); demander(); });
  const mesure = new ResizeObserver(() => { const l = scene.clientWidth || 1, h = scene.clientHeight || 1; if (l === W && h === H) return; const a = Lm; W = l; H = h; const c = choix?.k; ranger(); if (c) choix = blocs.find(y => y.k === c) || null; if (oC) { if (a !== Lm) { DC = large(); tyC = Hm / 2; } limites(); } demander(); });
  try { preparer(); } catch (e) { d.remove(); throw e; }
  d.onclose = () => { mesure.disconnect(); cancelAnimationFrame(img); d.remove(); document.documentElement.classList.remove('mcouvert'); gl.getExtension('WEBGL_lose_context')?.loseContext(); apres?.(); };
  document.body.append(d); document.documentElement.classList.add('mcouvert'); d.showModal(); etat(); W = scene.clientWidth; H = scene.clientHeight; ranger(); mesure.observe(scene); bOuv.focus({ preventScroll: true }); demander();
  return { maj() { const k = choix?.x.k; O = objets(); if (!O.length) return d.close(); ranger(); choix = k ? blocs.find(y => y.x.k === k) || null : null; if (!choix) { fC = 0; f = 0; deb = false; b = 0; } limites(); etat(); demander(); } };
}
