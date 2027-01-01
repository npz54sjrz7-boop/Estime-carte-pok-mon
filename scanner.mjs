// Scanner vidéo guidé : dit quoi montrer, garde les meilleures images, puis coupe la caméra. Rien n'est envoyé.
import { qualite, chercher, reperer } from '/analyse.mjs';
const attendre = ms => new Promise(r => setTimeout(r, ms)), toile = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
export const possible = () => !!(isSecureContext && navigator.mediaDevices?.getUserMedia);

export async function scanner(etapes, { el, lireQR, dos }) {
  const d = el('dialog', null, { className: 'vsc' }), haut = el('div', null, { className: 'vschaut' }), pas = el('strong'), non = el('button', 'Arrêter', { type: 'button' }), vue = el('div', null, { className: 'vscvue' }), v = el('video', null, { playsInline: true, muted: true }), cadre = el('div', null, { className: 'vsccadre' }), bas = el('div', null, { className: 'vscbas' }), dit = el('p', null, { className: 'vscdit' }), aide = el('p', null, { className: 'vscaide' }), barre = el('div', null, { className: 'vscbarre' }), plein = el('i'), rang = el('div', null, { className: 'vscrang' }), flash = el('button', 'Flash', { type: 'button' }), passer = el('button', 'Passer', { type: 'button' });
  v.setAttribute('playsinline', ''); dit.setAttribute('role', 'status'); barre.append(plein); haut.append(pas, non); vue.append(v, cadre); rang.append(flash, passer); bas.append(dit, aide, barre, rang); d.append(haut, vue, bas); document.body.append(d); d.setAttribute('aria-label', 'Scanner de vérification'); d.showModal();
  let fini = false, saute = false, flux, verrou, lum = false; const fin = () => { fini = true; }; non.onclick = () => d.close(); d.onclose = fin; passer.onclick = () => saute = true;
  const torche = async on => { const t = flux?.getVideoTracks()[0]; try { await t.applyConstraints({ advanced: [{ torch: on }] }); lum = on; } catch { lum = false; } flash.setAttribute('aria-pressed', lum); };
  let choisi = null; flash.onclick = () => { choisi = !lum; torche(!lum); };
  // Le verso se reconnaît à son dessin, toujours le même : on sait donc si la bonne face est montrée
  const estDos = c => { if (!dos) return null; const a = chercher(c, dos, { l: .8 }), b = chercher(c, dos, { l: .62 }); const r = Math.max(a.e, b.e); return r > .42 ? 'dos' : r < .36 ? 'recto' : null; };
  const ouvrir = async () => { flux?.getTracks().forEach(t => t.stop()); flux = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } } }); if (fini) return flux.getTracks().forEach(t => t.stop()); v.srcObject = flux; await v.play(); const t = flux.getVideoTracks()[0], c = t.getCapabilities?.() || {}; flash.hidden = !c.torch && !matchMedia('(pointer:coarse)').matches; if (c.focusMode?.includes?.('continuous')) t.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {}); };
  // Image du cadre, avec 12 % de marge autour
  const prendre = max => { const r = v.getBoundingClientRect(), f = cadre.getBoundingClientRect(), k = Math.max(r.width / v.videoWidth, r.height / v.videoHeight), ox = r.left + (r.width - v.videoWidth * k) / 2, oy = r.top + (r.height - v.videoHeight * k) / 2, m = f.width * .12, x = Math.max(0, (f.left - m - ox) / k), y = Math.max(0, (f.top - m - oy) / k), w = Math.min(v.videoWidth - x, (f.width + 2 * m) / k), h = Math.min(v.videoHeight - y, (f.height + 2 * m) / k), z = Math.min(1, max / Math.max(w, h)), c = toile(w * z, h * z), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(v, x, y, w, h, 0, 0, c.width, c.height); return c; };
  const mini = c => { const t = toile(24, 32), g = t.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0, 24, 32); const p = g.getImageData(0, 0, 24, 32).data, o = new Float32Array(768); for (let i = 0; i < 768; i++) o[i] = p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2]; return o; }, ecart = (a, b) => { if (!a || !b) return 99; let s = 0; for (let i = 0; i < 768; i++) s += Math.abs(a[i] - b[i]); return s / 2304; };
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), bords = document.createElementNS(NS, 'polygon'); svg.setAttribute('class', 'vscbords'); svg.append(bords); cadre.append(svg);
  // Le contour du slab, redessiné à chaque image comme dans une appli de scan
  const suivre = (p, r) => { const z = reperer(p, 1)[0]; let ok = false; if (z) { const [a, b, , e] = z.q, l = Math.hypot(b[0] - a[0], b[1] - a[1]), h = Math.hypot(e[0] - a[0], e[1] - a[1]); ok = Math.abs(h / l / r - 1) < .12 && l > p.width * .45; } svg.setAttribute('viewBox', `0 0 ${p.width} ${p.height}`); bords.setAttribute('points', ok ? z.q.map(c => c.join()).join(' ') : ''); return ok; };
  const prises = {}; let essais = 0;
  try {
    dit.textContent = 'Ouverture de la caméra…'; await ouvrir(); navigator.wakeLock?.request('screen').then(w => fini ? w.release() : verrou = w).catch(() => {});
    for (const [n, e] of etapes.entries()) {
      if (fini) break; saute = false; cadre.className = 'vsccadre' + (e.moitie ? ' bande moitie' : e.bande ? ' bande' : e.large ? ' large' : e.slab ? ' slab' : ''); pas.textContent = `${n + 1} sur ${etapes.length} · ${e.t}`; dit.textContent = e.dit; aide.textContent = ''; bords.setAttribute('points', ''); plein.style.width = '0%'; const veut = choisi ?? !e.sombre; if (lum !== veut) await torche(veut);
      await attendre(n ? 1300 : 600); let prec = null, face = null, tf = 0, fait = 0, t0 = performance.now(), debut = t0; const garde = [];
      while (!fini && !saute && fait < e.s * 1000) {
        await attendre(document.hidden ? 400 : e.bouge ? 200 : 140); if (document.hidden) { t0 = performance.now(); continue; } if (!lum && (choisi ?? !e.sombre) && !flash.hidden && ++essais < 4) await torche(true);
        if (flux.getVideoTracks()[0]?.readyState !== 'live') { await ouvrir(); lum = false; continue; }
        const t = performance.now(), dt = Math.min(400, t - t0); t0 = t; const p = prendre(420), m = mini(p), q = qualite(p, true), mv = ecart(m, prec); prec = m;
        // Bonne face ? Vérifié au début, puis à nouveau tant que ce n'est pas la bonne
        if (e.face && q.net >= 25 && (face == null || face !== e.face) && t - tf > 450) { tf = t; face = estDos(p) || e.face; }
        if (e.slab && e.bords) suivre(p, e.bords);
        const pb = e.slab && e.bords && q.blanc > .05 && t - debut < 9000 ? 'Un reflet cache une partie. Penche un peu le téléphone.' : q.moy < 30 ? 'Il fait trop sombre. Allume une lampe ou le flash.' : q.net < 25 ? 'Je ne vois pas net. Recule un peu ou attends la mise au point.' : e.face && face && face !== e.face ? (e.face === 'recto' ? 'Là, c\'est le verso. Retourne la carte pour montrer l\'illustration.' : 'Je ne vois pas le dos bleu. Retourne la carte.') : lum && !e.sombre && !e.bouge && q.blanc > .1 && t - debut < 9000 ? 'Le flash fait un gros reflet. Penche un peu le téléphone.' : !e.bouge && mv > 12 ? 'Ne bouge plus.' : e.bouge && garde.length > 2 && mv < .4 ? 'Continue de bouger doucement, dans tous les sens.' : '';
        cadre.classList.toggle('ok', !pb); if (pb) { aide.textContent = pb; if (t - debut > 20000 && !e.bouge) aide.textContent = pb + ' Sinon, touche « Passer ».'; continue; }
        fait += dt; plein.style.width = Math.min(100, fait / e.s / 10) + '%'; aide.textContent = e.bouge ? ['Penche à gauche…', 'Penche à droite…', 'Penche vers toi…', 'Penche vers l\'arrière…'][Math.floor(fait / 1500) % 4] : 'Parfait, ne bouge plus…';
        if (e.bouge) { const nb = e.s > 9 ? 24 : 16; if (garde.length < nb && (!garde.length || t - garde.at(-1).t > e.s * 1000 / (nb + 1))) garde.push({ t, c: prendre(900) }); }
        else if (garde.length < 3 || q.net * (1 - 4 * q.blanc) > garde.at(-1).net * 1.03) { garde.push({ net: q.net * (1 - 4 * q.blanc), c: prendre(e.bords ? 3000 : e.large ? 2600 : 2000), t }); garde.sort((a, b) => b.net - a.net); garde.length = Math.min(3, garde.length); }
        if (e.qr && garde.length && !e.lu && fait > 500) { e.lu = await lireQR(prendre(1400)).catch(() => null); if (e.lu) { prises.qrtexte = e.lu; break; } }
      }
      if (fini) break; if (!saute && garde.length) { prises[e.id] = garde.map(g => g.c); navigator.vibrate?.(60); dit.textContent = 'C\'est bon !'; plein.style.width = '100%'; await attendre(500); }
    }
    return fini ? null : prises;
  } catch (x) { if (fini) return null; throw Error(x.name === 'NotAllowedError' ? 'La caméra est refusée. Autorise-la pour ce site dans les réglages de ton navigateur.' : x.name === 'NotFoundError' ? 'Aucune caméra trouvée sur cet appareil.' : 'La caméra ne démarre pas. Ferme les autres applis qui l\'utilisent, puis réessaie.'); }
  finally { fini = true; flux?.getTracks().forEach(t => t.stop()); verrou?.release().catch(() => {}); d.onclose = null; if (d.open) d.close(); d.remove(); }
}
