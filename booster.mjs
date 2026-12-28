// Ouverture d'un booster en 3D : le paquet se déchire, les cartes jaillissent, puis tournent en spirale jusqu'à la plus belle.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
const PW = 2.2, PH = 3.5, YT = PH / 2 - .44, CW = 1.84, CH = CW * 1.395, OR = '#ffd42a', NOIR = '#17171c';
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, doux = t => { t = borne(t); return t * t * (3 - 2 * t); };
const sort = t => 1 - (1 - borne(t)) ** 3, rebond = t => { t = borne(t) - 1; return 1 + 2.4 * t * t * t + 1.4 * t * t; }, hasard = (a, b) => a + Math.random() * (b - a);
const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const texture = c => { const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const POLICE = 'Poppins,"SF Pro Rounded",system-ui,sans-serif';
function embleme(g, x, y, s) { for (const [dx, a, col] of [[-.17, -.24, '#fff'], [.17, .2, OR]]) { g.save(); g.translate(x + dx * s, y); g.rotate(a); rr(g, -s * .3, -s * .42, s * .6, s * .84, s * .08); g.fillStyle = col; g.fill(); g.lineWidth = s * .035; g.strokeStyle = NOIR; g.stroke(); g.restore(); } }
const espace = (g, t, x, y, e) => { g.letterSpacing = e + 'px'; g.fillText(t, x + e / 2, y); g.letterSpacing = '0px'; };

const pochette = (n, dos) => toile(1024, 1630, (g, w, h) => {
  const d = g.createLinearGradient(0, 0, w, h); d.addColorStop(0, '#26262e'); d.addColorStop(.5, '#121216'); d.addColorStop(1, '#2b2611'); g.fillStyle = d; g.fillRect(0, 0, w, h);
  g.save(); g.translate(w / 2, h * .46); for (let i = 0; i < 36; i++) { g.rotate(Math.PI / 18); g.fillStyle = i % 2 ? '#ffd42a24' : '#ffd42a0a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-90, 1300); g.lineTo(90, 1300); g.fill(); } g.restore();
  const o = g.createRadialGradient(w / 2, h * .46, 40, w / 2, h * .46, 560); o.addColorStop(0, '#ffe57acc'); o.addColorStop(.45, '#ffd42a55'); o.addColorStop(1, '#ffd42a00'); g.fillStyle = o; g.fillRect(0, 0, w, h);
  g.textAlign = 'center'; g.fillStyle = '#fff';
  if (dos) { embleme(g, w / 2, h * .34, 260); g.font = `600 58px ${POLICE}`; g.fillText('Scannées par toi.', w / 2, h * .56); g.fillText('Estimées pour de vrai.', w / 2, h * .61); }
  else {
    g.beginPath(); g.arc(w / 2, h * .46, 300, 0, 7); g.fillStyle = NOIR; g.fill(); g.lineWidth = 14; g.strokeStyle = OR; g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(w / 2, h * .46, 330, 0, 7); g.stroke(); embleme(g, w / 2, h * .46, 380);
    g.fillStyle = '#fff'; g.font = `700 104px ${POLICE}`; espace(g, 'COLLECTION', w / 2, h * .215, 14);
    g.fillStyle = OR; rr(g, w / 2 - 270, h * .715, 540, 132, 66); g.fill(); g.fillStyle = NOIR; g.font = `700 74px ${POLICE}`; g.fillText(`${n} carte${n > 1 ? 's' : ''}`, w / 2, h * .715 + 92);
  }
  for (const y of [0, h - 96]) { const c = g.createLinearGradient(0, y, w, y); for (let i = 0; i <= 12; i++) c.addColorStop(i / 12, i % 2 ? '#fff0a8' : '#d9a90e'); g.fillStyle = c; g.fillRect(0, y, w, 96); }
});
const dosCarte = () => toile(512, 714, (g, w, h) => { g.fillStyle = NOIR; g.fillRect(0, 0, w, h); const o = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, 360); o.addColorStop(0, '#6a5a12'); o.addColorStop(1, '#17171c'); g.fillStyle = o; g.fillRect(0, 0, w, h); g.lineWidth = 26; g.strokeStyle = OR; rr(g, 13, 13, w - 26, h - 26, 26); g.stroke(); embleme(g, w / 2, h / 2, 230); });
const faceNom = nom => toile(512, 714, (g, w, h) => { g.fillStyle = '#26262d'; g.fillRect(0, 0, w, h); g.lineWidth = 18; g.strokeStyle = OR; rr(g, 9, 9, w - 18, h - 18, 24); g.stroke(); g.fillStyle = OR; g.textAlign = 'center'; g.font = `700 50px ${POLICE}`; const l = []; for (const m of nom.split(' ')) { const z = l.length ? l.at(-1) + ' ' + m : m; if (l.length && g.measureText(z).width < 420) l[l.length - 1] = z; else l.push(m); } l.slice(0, 5).forEach((t, i, a) => g.fillText(t, w / 2, h / 2 + (i - (a.length - 1) / 2) * 62 + 16, 440)); });
const halo = () => toile(128, 128, g => { const o = g.createRadialGradient(64, 64, 0, 64, 64, 64); o.addColorStop(0, '#fff'); o.addColorStop(.25, '#ffffff90'); o.addColorStop(1, '#ffffff00'); g.fillStyle = o; g.fillRect(0, 0, 128, 128); });

// Forme du sachet : bombé au milieu, plis près des soudures, bords gaufrés
function relief(x, y) {
  const u = Math.abs(2 * x / PW), v = Math.abs(y) / (PH / 2), bord = PH / 2 - Math.abs(y);
  if (bord < .2) return .014 * Math.sin(x * 62) + .004;
  const f = doux((bord - .2) / .55), b = 1 - u ** 3.4;
  return f * b * (.27 - .05 * v) + (1 - f) * b * .05 * (1 + Math.sin(x * 15 + Math.sign(y) * 2)) + b * f * (.013 * Math.sin(x * 6 + y * 4.4) + .009 * Math.sin(x * 13 - y * 6.5)) + .004;
}
const dent = x => .03 * Math.sin(x * 23) + .022 * Math.sin(x * 51 + 1) + .012 * Math.sin(x * 97);
function panneau(y0, y1, sens, dechire) {
  const nx = 110, ny = Math.max(8, Math.round((y1 - y0) * 26)), p = [], uv = [], id = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = (i / nx - .5) * PW; let y = mix(y0, y1, j / ny); if (dechire === 1 && j === ny || dechire === -1 && !j) y += dent(x); p.push(x, y, sens * relief(x, y)); uv.push(sens > 0 ? i / nx : 1 - i / nx, y / PH + .5); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; sens > 0 ? id.push(a, b, d, a, d, c) : id.push(a, d, b, a, c, d); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); return g;
}
const VS = 'varying vec2 vUv;varying vec3 vN,vV;void main(){vUv=uv;vN=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);vV=-m.xyz;gl_Position=projectionMatrix*m;}';
// Effet holographique : l'arc-en-ciel, les reflets et les paillettes bougent avec l'inclinaison
const FS = `uniform sampler2D map;uniform float t,foil,jour,eclair;varying vec2 vUv;varying vec3 vN,vV;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
void main(){vec3 c=texture2D(map,vUv).rgb,n=normalize(vN),v=normalize(vV);vec2 i=n.xy*.9+v.xy*.35;
float d=vUv.x*.75+vUv.y*.5+i.x*1.7+i.y*1.3+t*.02;vec3 r=.5+.5*cos(6.2832*(d*1.4+vec3(0.,.33,.67)));
float b=pow(.5+.5*sin(d*8.),7.);vec2 q=vUv*vec2(70.,98.);float k=h(floor(q)),s=step(.972,k)*smoothstep(.5,.0,length(fract(q)-.5))*pow(.5+.5*sin(k*90.+i.x*46.+i.y*38.+t*1.6),10.);
vec3 f=foil*(r*b*.34+(r*.4+.6)*s*.9);float l=exp(-7.*pow(length(vUv-.5-i*1.3),2.))*.13;
c=1.-(1.-c)*(1.-clamp(f+l,0.,1.));c*=jour;c+=eclair*vec3(1.,.88,.5);gl_FragColor=vec4(c,1.);}`;
const RAYONS = `uniform float t,force;varying vec2 vUv;void main(){vec2 p=vUv-.5;float r=length(p)*2.,a=atan(p.y,p.x);
float k=pow(.5+.5*sin(a*9.+t*.5),3.)*.6+pow(.5+.5*sin(a*14.-t*.8+1.),5.)*.55+.22;float f=pow(max(0.,1.-r),1.8);gl_FragColor=vec4(vec3(1.,.8,.24)*k*f*force+vec3(1.,.93,.7)*pow(max(0.,1.-r*1.7),3.)*force*.55,1.);}`;

export function ouvrir({ cartes, total, eur, ui, audio, calme }) {
  return new Promise(fin => {
    const n = cartes.length, L = [...cartes].sort((a, b) => b.valeur() - a.valeur()), nb = cartes.reduce((s, x) => s + x.nb, 0), boucle = n >= 7;
    const R = new T.WebGLRenderer({ canvas: ui.toile, antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
    const S = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, .1, 80), jeter = [], garde = x => (jeter.push(x), x); S.background = new T.Color('#0c0c10');
    // Décor lumineux qui se reflète sur le sachet
    const env = texture(toile(512, 256, g => { g.fillStyle = '#16161c'; g.fillRect(0, 0, 512, 256); for (const [x, y, w, h, c] of [[70, 30, 60, 150, '#fff'], [190, 10, 140, 34, '#fff'], [330, 50, 36, 160, '#ffd986'], [420, 70, 50, 90, '#b9c8ff'], [240, 190, 120, 16, '#ffe9ad']]) { g.shadowColor = c; g.shadowBlur = 22; g.fillStyle = c; g.fillRect(x, y, w, h); } })); env.mapping = T.EquirectangularReflectionMapping; env.colorSpace = T.SRGBColorSpace;
    const pm = new T.PMREMGenerator(R), cible = pm.fromEquirectangular(env); S.environment = cible.texture; S.environmentIntensity = 1.7; env.dispose(); pm.dispose();
    const cle = new T.DirectionalLight('#fff', 1.6); cle.position.set(-2, 3, 5); const feu = new T.PointLight(OR, 0, 9, 1.4); feu.position.set(0, 1.6, .7); S.add(cle, feu);
    const lueur = garde(texture(halo())), points = (N, taille, col, op) => { const g = garde(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3).fill(999), 3)); const p = new T.Points(g, garde(new T.PointsMaterial({ map: lueur, size: taille, color: col, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }))); p.frustumCulled = false; S.add(p); return p; };
    const ciel = points(260, .09, '#fff', .55); for (let i = 0; i < 260; i++) ciel.geometry.attributes.position.setXYZ(i, hasard(-9, 9), hasard(-9, 9), hasard(-13, -5));
    const ray = new T.Mesh(garde(new T.PlaneGeometry(13, 13)), garde(new T.ShaderMaterial({ uniforms: { t: { value: 0 }, force: { value: 0 } }, vertexShader: VS, fragmentShader: RAYONS, transparent: true, blending: T.AdditiveBlending, depthWrite: false }))); ray.position.z = -4.4; S.add(ray);
    // Sachet
    const sachet = new T.Group(), haut = new T.Group(), peau = dos => { const m = garde(texture(pochette(nb, dos))); m.colorSpace = T.SRGBColorSpace; return garde(new T.MeshPhysicalMaterial({ map: m, metalness: .45, roughness: .3, clearcoat: 1, clearcoatRoughness: .16, iridescence: .7, iridescenceIOR: 1.6, side: T.DoubleSide })); }, mf = peau(false), md = peau(true);
    for (const [s, m] of [[1, mf], [-1, md]]) { sachet.add(new T.Mesh(garde(panneau(-PH / 2, YT, s, 1)), m)); const b = new T.Mesh(garde(panneau(YT, PH / 2, s, -1)), m); b.userData.p0 = b.geometry.attributes.position.array.slice(); haut.add(b); }
    sachet.add(haut); S.add(sachet);
    // Cartes
    const forme = new T.Shape(), w = CW / 2, h = CH / 2, r = CW * .045; forme.moveTo(-w + r, -h); forme.lineTo(w - r, -h); forme.quadraticCurveTo(w, -h, w, -h + r); forme.lineTo(w, h - r); forme.quadraticCurveTo(w, h, w - r, h); forme.lineTo(-w + r, h); forme.quadraticCurveTo(-w, h, -w, h - r); forme.lineTo(-w, -h + r); forme.quadraticCurveTo(-w, -h, -w + r, -h);
    const gc = garde(new T.ShapeGeometry(forme, 6)), uv = gc.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / CW + .5, uv.getY(i) / CH + .5);
    const encre = (map, foil) => garde(new T.ShaderMaterial({ uniforms: { map: { value: map }, t: { value: 0 }, foil: { value: foil }, jour: { value: 1 }, eclair: { value: 0 } }, vertexShader: VS, fragmentShader: FS })), dos = encre(garde(texture(dosCarte())), .5);
    const C = L.map((x, i) => { const m = encre(garde(texture(faceNom(x.nom))), x.valeur() >= 20 ? 1 : .55), o = new T.Group(), a = new T.Mesh(gc, m), b = new T.Mesh(gc, dos); a.position.z = .006; b.position.z = -.006; b.rotation.y = Math.PI; o.add(a, b); o.visible = false; S.add(o); return { x, o, m, i, tour: 0, grand: 0, alea: hasard(-1, 1) }; });
    let vivant = true; const poser = async (c, grand) => { const im = await c.x.image(grand).catch(() => null); if (!im || !vivant || !grand && c.grand > 1) return; const t = garde(texture(im)), v = c.m.uniforms.map.value; c.m.uniforms.map.value = t; v.dispose(); };
    let suivant = 0; for (let k = 0; k < 5; k++) (async () => { while (vivant && suivant < n) await poser(C[suivant++], false); })();
    // Étincelles et confettis
    const NE = 420, etin = points(NE, .13, '#ffd860', 1), ev = new Float32Array(NE * 3), ez = new Float32Array(NE); let ei = 0;
    const NC = 150, conf = new T.InstancedMesh(garde(new T.PlaneGeometry(.085, .13)), garde(new T.MeshStandardMaterial({ metalness: .7, roughness: .3, side: T.DoubleSide })), NC), cf = Array.from({ length: NC }, () => ({ p: new T.Vector3(0, 99, 0), v: new T.Vector3(), r: new T.Euler(), w: new T.Vector3() })), M4 = new T.Object3D(); let ci = 0;
    for (let i = 0; i < NC; i++) conf.setColorAt(i, new T.Color([OR, '#fff', '#ffb300', '#ffe98a', '#3a3a44'][i % 5])); conf.frustumCulled = false; S.add(conf);
    const gerbe = (x, y, z, N, v) => { const a = etin.geometry.attributes.position; for (let k = 0; k < N; k++) { const i = ei++ % NE, t = hasard(0, 6.283), u = hasard(-.4, 1), q = Math.sqrt(1 - Math.min(1, u * u)), s = hasard(.35, 1) * v; a.setXYZ(i, x, y, z); ev.set([Math.cos(t) * q * s, u * s, Math.sin(t) * q * s * .7], i * 3); ez[i] = hasard(.6, 1.5); } };
    const pluie = (x, y, z, N, v) => { for (let k = 0; k < N; k++) { const c = cf[ci++ % NC]; c.p.set(x, y, z); c.v.set(hasard(-1, 1) * v, hasard(.5, 1.5) * v, hasard(-.5, .7) * v); c.w.set(hasard(-9, 9), hasard(-9, 9), hasard(-9, 9)); } };
    // Sons fabriqués à la volée
    const souffle = (d, f0, f1, vol) => { if (!audio) return; try { const b = audio.createBuffer(1, audio.sampleRate * d, audio.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(), t = audio.currentTime; s.buffer = b; f.type = 'bandpass'; f.Q.value = .9; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f).connect(g).connect(audio.destination); s.start(); } catch {} };
    const note = (f, d, vol, q = 0) => { if (!audio) return; try { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + q; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + d); } catch {} };
    const vibre = p => navigator.vibrate?.(p);

    // Déroulé
    const pas = borne(2.6 / n, .03, .24), VOL = 1.45, T1 = .95, T2 = 1.6, T3 = T2 + .12 + (n - 1) * pas + VOL, TR = n > 1 ? borne(1.4 + n * .09, 1.6, 3) : .15, T4 = T3 + TR;
    // La plus belle part à l'opposé, de dos : on ne la découvre qu'à la fin du tour
    const f0 = boucle ? (n >> 1) - n * Math.ceil(14 / n) : n - 1; let phase = 'attente', t0 = performance.now(), f = f0, vf = 0, but = null, secousse = 0, sorties = 0, dechire = false, boum = false, dernier = t0, tir = null, px = 0, py = 0, cx = 0, cy = 0, affiche = -1, compte = 0, tf = 0, anim = 0, loin = 1;
    const ecart = i => { let d = i - f; if (boucle) d = ((d + n / 2) % n + n) % n - n / 2; return d; };
    // Place d'une carte sur la spirale : 0 est devant, face à toi
    const place = d => { const a = d * .66, k = Math.exp(-d * d * 2.2), s = mix(.7, 1, k) * (1 - doux((Math.abs(d) - 5.5) / 2)); return { x: Math.sin(a) * 2.7, y: d * .3, z: (Math.cos(a) - 1) * 2.5 + k * .55, ry: a, s: Math.max(.0001, s) }; };
    const taille = () => { const W = ui.boite.clientWidth || 390, H = ui.boite.clientHeight || 800, tg = Math.tan(17 * Math.PI / 180); R.setSize(W, H, false); cam.aspect = W / H; cam.userData.z = Math.max(4.9 / 2 / tg * 1.12, 2.75 / 2 / tg / cam.aspect); cam.userData.dy = Math.min(70, H * .07); cam.setViewOffset(W, H, 0, 0, W, H); };
    const finir = () => { if (phase === 'final') return; phase = 'final'; tf = performance.now(); f = loin = 0; vf = 0; sachet.visible = false; ui.boite.classList.add('fini'); ui.tape.hidden = true; for (const c of C) c.o.visible = true;
      if (!calme) { boum = true; secousse = .5; gerbe(0, 0, 1, 220, 6); pluie(0, .4, 1, 110, 3.2); C[0].tour = 1; C[0].m.uniforms.eclair.value = .9; vibre([30, 40, 90]); [523, 659, 784, 1047].forEach((x, i) => note(x, .7, .11, i * .07)); souffle(.7, 2400, 300, .12); } };
    const lancer = () => { if (phase !== 'attente') return; if (calme) return finir(); phase = 'ouvre'; t0 = performance.now(); ui.tape.hidden = true; souffle(.9, 160, 900, .1); vibre([20, 60, 20, 50, 30, 40, 40]); };

    function image(now) {
      anim = requestAnimationFrame(image); const dt = Math.min(.05, (now - dernier) / 1000); dernier = now; const g = now / 1000, t = (now - t0) / 1000; let force = .28 + .05 * Math.sin(g * 1.4), recul = 0;
      cx += (px - cx) * Math.min(1, dt * 7); cy += (py - cy) * Math.min(1, dt * 7);
      if (phase === 'attente') { const k = calme ? 1 : rebond(t / 1.1), s = calme ? 0 : 1 - sort(t / 1.5); sachet.position.set(0, mix(6.5, 0, k) + Math.sin(g * 1.6) * .05, 0); sachet.rotation.set(-cy * .5 + Math.sin(g * 1.1) * .05, cx * .9 + Math.sin(g * .8) * .22 + s * 9, Math.sin(g * .9) * .03); }
      if (phase === 'ouvre') {
        const c = borne(t / T1), d = borne((t - T1) / (T2 - T1)); force = .3 + c * c * .9 + (t > T2 ? Math.max(.15, 1.3 - (t - T2) * .7) : 0);
        const a = t < T2 ? c * c * .045 : .012, chute = Math.max(0, t - (T3 - VOL + .15)), bas = doux((t - T2 + .1) / .5);
        sachet.rotation.x += (.12 - sachet.rotation.x) * dt * 6; sachet.rotation.y += (0 - sachet.rotation.y) * dt * 7; sachet.rotation.z = hasard(-a, a) + chute * chute * .5; sachet.position.set(hasard(-a, a), -bas * 1.15 - chute * chute * 7, 0); sachet.scale.setScalar(1 + .06 * c * (1 - bas)); sachet.visible = chute < 1.3; recul = bas * .6 * (1 - doux((t - T3) / .8));
        feu.intensity = c * c * 26 * (1 - doux((t - T2 - 1) / 1.5)); mf.emissive.set(OR); mf.emissiveIntensity = c * c * .05;
        // La bande du haut se décolle de gauche à droite, puis s'envole
        if (d > 0) { if (!dechire) { dechire = true; souffle(.65, 1300, 5200, .3); vibre(260); } const e = Math.max(0, t - T2);
          for (const b of haut.children) { const p = b.geometry.attributes.position, q = b.userData.p0; for (let i = 0; i < p.count; i++) { const x = q[i * 3], k = borne((d * 1.45 - (x / PW + .5)) / .45), z = k * k; p.setXYZ(i, x + z * .22, q[i * 3 + 1] + z * .5, q[i * 3 + 2] + z * .8 + k * .12 * Math.sin(x * 5 + t * 14)); } p.needsUpdate = true; b.geometry.computeVertexNormals(); }
          haut.position.set(e * 2.6, e * 3.4 - e * e * 4.5, e * 2.2); haut.rotation.set(-e * 5, e * 3, -e * 4); haut.visible = e < 1.4; if (d < 1) { const x = (d * 1.1 - .5) * PW; gerbe(x, YT, .2, 5, 2.4); if (Math.random() < .5) pluie(x, YT, .2, 1, 1.5); } }
        if (t > T2 && !boum) { boum = true; secousse = 1; gerbe(0, .9, .3, 200, 6.5); pluie(0, .9, .3, 90, 3.4); souffle(1, 500, 90, .4); vibre(120); }
        // Pendant la sortie, la spirale tourne derrière le sachet ; elle s'avance quand il tombe
        loin = 1 - doux((t - T3 + .55) / .95); if (boucle && t <= T3) f = f0 - (T3 - t) * .7;
        for (const c of C) { const k = (t - T2 - .12 - (n - 1 - c.i) * pas) / VOL; if (k <= 0) { c.o.visible = false; continue; } if (!c.o.visible) { c.o.visible = true; c.m.uniforms.eclair.value = .8; if (sorties++ % Math.ceil(n / 16) === 0) { note(420 + 700 * (1 - c.i / n), .22, .07); souffle(.16, 900, 3000, .06); vibre(12); } gerbe(0, .6, .2, 7, 3); }
          // Sort du sachet tout droit, puis file vers sa place en vrille
          const y0 = -bas * 1.15 - .05, cache = c.i || n < 2 ? 0 : Math.PI, p = place(ecart(c.i)), q = borne(k / .3), m = doux((k - .24) / .76), u = 1 - m, tx = c.alea * 1.6, B = (a, b, e, z) => u * u * u * a + 3 * u * u * m * b + 3 * u * m * m * e + m * m * m * z;
          if (k < .24) { c.o.position.set(0, mix(y0, 1.62, q * q * .2 + q * .8), 0); c.o.rotation.set(0, cache, 0); c.o.scale.setScalar(mix(.78, .97, borne(k / .2))); continue; }
          c.o.position.set(B(0, 0, tx, p.x), B(mix(y0, 1.62, .768), 3.6, 3, p.y + loin * 1.15), B(0, .5, 2.6, p.z - loin * 3.4)); c.o.rotation.set(-Math.sin(m * Math.PI) * .9, p.ry * m + (1 - u * u) * (c.i % 2 ? 1 : -1) * 12.566 + u * cache, u * m * c.alea * 5); c.o.scale.setScalar(mix(.97, p.s, m)); }
        if (t > T3) { const k = borne((t - T3) / TR), e = 1 - (1 - k) ** 3.2, av = Math.round(f); f = mix(f0, 0, e); if (Math.round(f) !== av) { note(900, .05, .035); vibre(6); } ui.boite.classList.add('presque'); if (t > T4) finir(); }
      }
      if (phase === 'final') {
        const e = (now - tf) / 1000; force = .42 + 1.1 * Math.exp(-e * 1.6) + .05 * Math.sin(g * 2);
        if (!tir) { if (but === null) { f += vf * dt; vf *= Math.exp(-dt * 3.4); if (Math.abs(vf) < 1.1) but = Math.round(f); } else { f += (but - f) * Math.min(1, dt * 9); if (Math.abs(but - f) < .002) { f = but; vf = 0; } } } if (!boucle) { f = borne(f, -.35, n - .65); if (but !== null) but = borne(but, 0, n - 1); }
        const v = total(), k = calme ? 1 : sort((e - .25) / 1.3); if (Math.abs(compte - v * k) > .004 || !ui.total.textContent) { compte = v * k; ui.total.textContent = eur(compte); }
        const i = ((Math.round(f) % n) + n) % n, c = C[i]; if (c) { const s = c.x.prix(); if (affiche !== i || ui.prix.textContent !== s) { if (affiche !== i && affiche >= 0) { note(760, .06, .04); vibre(6); } affiche = i; ui.nom.textContent = c.x.nom + (c.x.nb > 1 ? ` × ${c.x.nb}` : ''); ui.sous.textContent = c.x.sous; ui.prix.textContent = s; ui.rang.textContent = `${i + 1} sur ${n}`; } if (!c.grand) { c.grand = 2; poser(c, true); } }
      }
      if (phase === 'final' || phase === 'ouvre' && t > T3) for (const c of C) { const d = ecart(c.i), p = place(d), k = Math.exp(-d * d * 3); c.tour = Math.max(0, c.tour - dt * .9); const v = doux(1 - c.tour) * 12.566; c.o.visible = p.s > .01; c.o.position.set(p.x, p.y + loin * 1.15 + k * Math.sin(g * 1.5) * .035, p.z - loin * 3.4 + Math.sin(c.tour * Math.PI) * .5); c.o.rotation.set(k * (-cy * .5 + Math.sin(g * 1.2) * .06), p.ry + k * (cx * .7 + Math.sin(g * .9) * .16) + (c.tour ? v : 0), 0); c.o.scale.setScalar(p.s * (c.x.nb > 1 ? 1 : 1)); c.m.uniforms.jour.value = mix(.42, 1, Math.max(k, doux(1 - Math.abs(d) / 3))); }
      for (const c of C) { const q = c.m.uniforms; q.t.value = g; q.eclair.value *= Math.exp(-dt * 4.5); } dos.uniforms.t.value = g; dos.uniforms.jour.value = phase === 'final' && !C.some(c => c.tour) ? .4 : .85;
      const a = etin.geometry.attributes.position; for (let i = 0; i < NE; i++) if (ez[i] > 0) { ez[i] -= dt; const j = i * 3, q = Math.exp(-dt * 1.5); ev[j] *= q; ev[j + 1] = ev[j + 1] * q - dt * 1.7; ev[j + 2] *= q; if (ez[i] <= 0) a.setXYZ(i, 999, 999, 999); else a.setXYZ(i, a.getX(i) + ev[j] * dt, a.getY(i) + ev[j + 1] * dt, a.getZ(i) + ev[j + 2] * dt); } a.needsUpdate = true;
      for (let i = 0; i < NC; i++) { const c = cf[i]; if (c.p.y < 50 && c.p.y > -7) { c.v.multiplyScalar(Math.exp(-dt * 1.3)); c.v.y -= dt * 2.6; c.p.addScaledVector(c.v, dt); c.r.x += c.w.x * dt; c.r.y += c.w.y * dt; c.r.z += c.w.z * dt; } M4.position.copy(c.p); M4.rotation.copy(c.r); M4.updateMatrix(); conf.setMatrixAt(i, M4.matrix); } conf.instanceMatrix.needsUpdate = true;
      ray.material.uniforms.t.value = g; ray.material.uniforms.force.value += (force - ray.material.uniforms.force.value) * Math.min(1, dt * 8); ciel.rotation.z = g * .012;
      secousse *= Math.exp(-dt * 5); cam.position.set(cx * .25 + hasard(-1, 1) * secousse * .09, .05 - cy * .15 + hasard(-1, 1) * secousse * .09, cam.userData.z + recul); cam.lookAt(0, 0, 0);
      const vy = phase === 'final' ? doux((now - tf) / 500) * cam.userData.dy : 0; if (cam.view.offsetY !== vy) { cam.view.offsetY = vy; cam.updateProjectionMatrix(); } R.render(S, cam);
    }
    // Gestes : glisser fait tourner, toucher ouvre ou retourne la carte
    const B = ui.toile, ecoute = [], sur = (o, e, k) => { o.addEventListener(e, k); ecoute.push([o, e, k]); }, pos = e => { px = e.clientX / innerWidth * 2 - 1; py = 1 - e.clientY / innerHeight * 2; };
    sur(B, 'pointerdown', e => { B.setPointerCapture?.(e.pointerId); tir = { x: e.clientX, y: e.clientY, d: 0, t: performance.now(), lx: e.clientX }; pos(e); if (phase === 'final') { but = null; vf = 0; } });
    sur(B, 'pointermove', e => { pos(e); if (!tir) return; const dx = e.clientX - tir.lx; tir.lx = e.clientX; tir.d += Math.abs(dx); if (phase === 'final' && n > 1) { const k = -dx / Math.min(520, innerWidth) * 2.6, m = performance.now(); f += k; vf = mix(vf, k / Math.max(.008, (m - tir.t) / 1000), .5); tir.t = m; } });
    const lacher = e => { if (!tir) return; const court = tir.d < 8 && Math.abs(e.clientY - tir.y) < 14; if (performance.now() - tir.t > 90) vf = 0; tir = null; if (e.type === 'pointercancel') { but = Math.round(f); return; } if (!court) return; if (phase === 'attente') return lancer(); if (phase === 'final') { const x = e.clientX / innerWidth; if (n > 1 && x < .22) aller(-1); else if (n > 1 && x > .78) aller(1); else { but = Math.round(f); const c = C[((but % n) + n) % n]; if (!c.tour) { c.tour = 1; c.m.uniforms.eclair.value = .5; gerbe(0, 0, 1, 60, 4); note(988, .3, .08); note(1319, .4, .07, .08); vibre(15); } } } };
    const aller = s => { but = (but ?? Math.round(f)) + s; vf = 0; }; sur(B, 'pointerup', lacher); sur(B, 'pointercancel', lacher);
    sur(addEventListener ? window : B, 'keydown', e => { if (phase === 'final' && e.key === 'ArrowRight') aller(1); if (phase === 'final' && e.key === 'ArrowLeft') aller(-1); }); sur(window, 'resize', taille);
    ui.tape.onclick = lancer; ui.passer.onclick = finir; ui.avant.onclick = () => aller(-1); ui.apres.onclick = () => aller(1); ui.avant.hidden = ui.apres.hidden = n < 2;
    ui.boite.classList.remove('fini', 'presque'); ui.tape.hidden = false; ui.total.textContent = ui.nom.textContent = ui.sous.textContent = ui.prix.textContent = '';
    const fermer = () => { if (!vivant) return; vivant = false; cancelAnimationFrame(anim); for (const [o, e, k] of ecoute) o.removeEventListener(e, k); for (const x of jeter) x.dispose(); for (const c of C) c.m.uniforms.map.value.dispose(); conf.dispose(); cible.dispose(); R.dispose(); R.forceContextLoss(); fin(); };
    ui.boite.addEventListener('close', fermer, { once: true });
    taille(); if (calme) finir(); anim = requestAnimationFrame(image);
    ouvrir.essai = { finir, lancer, etat: () => ({ phase, f, vivant, t: (performance.now() - t0) / 1000, T2, T3, T4 }) };
  });
}
