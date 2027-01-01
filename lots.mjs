// Lots scannés, partagés entre le téléphone et le Mac. Ils ont leur propre petit fichier, à part de la collection.
// Les photos partent par paquets : une seule écriture pour une vingtaine de cartes.
import { lien, sig } from './memoire.mjs';
import { neuf } from './scans.mjs';

const CLES = ['u', 'g', 't', 'id', 'lang', 'image', 'localId', 'nom', 'sous', 'carte', 'etat', 'prix', 'conf', 'base', 'k', 'sur', 'ven', 'rep', 'num', 'cm', 'ce', 'ed', 'variant', 'stamp', 'extra', 'nb', 'main', 'rp', 'attente', 'ph', 'pq'];
const ETATS = ['MT', 'NM', 'EX', 'GD', 'LP', 'PL', 'PO'], MINE = 'pk-lot-paquets', PLEIN = 3e6;
// Une ligne de lot, réduite aux champs connus et toujours dans le même ordre
export function net(x) {
  if (!x || typeof x !== 'object' || ![x.u, x.g, x.carte].every(v => v && typeof v === 'string') || !(x.t > 0)) return null;
  const o = {}; for (const k of CLES) { const v = x[k]; if (typeof v === 'string' ? v.length <= 600 : typeof v === 'number' ? Number.isFinite(v) : v === true) o[k] = v; }
  if (!(o.nb >= 1)) o.nb = 1; if (!(o.prix > 0)) o.prix = 0; if (!ETATS.includes(o.etat)) o.etat = 'NM'; if (typeof o.localId !== 'string') o.localId = ''; return o;
}
const propre = c => ({ x: c.x.map(net).filter(Boolean) });
function nettoyer(c) { if (!Array.isArray(c?.x)) throw Error('lot'); return propre(c); }
export const aplat = c => Object.fromEntries(c.x.map(x => [x.u, sig(JSON.stringify(x))]));
// Une carte supprimée d'un côté l'est partout. Une carte modifiée des deux côtés garde la version de cet appareil.
export function reunir(base, moi, eux, A, B) {
  const z = base || {}, M = new Map(moi.x.map(x => [x.u, x])), E = new Map(eux.x.map(x => [x.u, x])), R = [];
  for (const u of new Set([...E.keys(), ...M.keys()])) {
    const a = A[u], b = B[u];
    if (a === undefined || b === undefined) { if (z[u] === undefined) R.push(E.get(u) || M.get(u)); }
    else R.push(a === z[u] ? E.get(u) : M.get(u));
  }
  return { x: R.sort((a, b) => a.t - b.t) };
}

const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const octets = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));

// o.code(), o.tous(), o.etat() : code, toutes les lignes et dernier échange ; o.poser(x, etat) ; o.garder() ; o.photos : lire, ecrire, cles ; o.occupe() : scan en cours
export function partager(o) {
  const vides = new Set(); let recoit = null;
  const mine = l => { try { if (l) localStorage.setItem(MINE, JSON.stringify(l)); return l || JSON.parse(localStorage.getItem(MINE)) || []; } catch { return l || []; } };
  const paquet = async (id, corps) => { const r = await fetch('/memoire', { method: corps ? 'POST' : 'GET', body: corps, cache: 'no-store', signal: AbortSignal.timeout(55000), headers: { 'X-Estimateur': '1', 'X-Format': '8', 'X-Code': o.code(), 'X-Scan': id } }); if (!r.ok) throw Error(r.status); return r.json(); };
  async function avant() {
    if (o.occupe()) return;
    try {
      let L = [], P = {}, n = 0;
      const partir = async () => { if (!L.length) return; const id = neuf(); await paquet(id, JSON.stringify({ photos: P })); mine([...mine(), id]); for (const x of L) x.pq = id; L = []; P = {}; n = 0; o.garder(); };
      for (const x of o.tous()) {
        if (!x.ph || x.pq) continue; const p = await o.photos.lire(x.ph).catch(() => null); if (!p?.data) continue;
        const d = b64(p.data); if (n && n + d.length > PLEIN) await partir();
        P[x.ph] = { d, w: p.w, h: p.h }; n += d.length; L.push(x);
      }
      await partir();
    } catch {} // les prix partent quand même, les photos suivront
  }
  async function recevoir() {
    const K = new Set(await o.photos.cles()), Q = new Map();
    for (const x of o.tous()) if (x.pq && x.ph && !K.has(x.ph) && !vides.has(x.pq)) Q.set(x.pq, 1);
    for (const id of Q.keys()) { const r = await paquet(id), E = Object.entries(r.photos || {}); vides.add(id); for (const [ph, p] of E) await o.photos.ecrire(ph, { data: octets(p.d), w: p.w, h: p.h }); }
    // Les photos des lots supprimés sont vidées en ligne aussi
    for (const id of mine()) if (!o.tous().some(x => x.pq === id)) { await paquet(id, JSON.stringify({ photos: {} })); mine(mine().filter(i => i !== id)); }
  }
  const M = lien({
    doc: 'lot', aplat, reunir, propre, nettoyer, avant, visible: o.visible, retour: () => !o.occupe(), repos: 60000, delai: () => o.occupe() ? 30000 : 4000,
    lire: () => { const code = o.code(), e = o.etat(); return { x: o.tous(), s: code ? { code, ...(e?.c === sig(code) ? { v: e.v, base: e.base } : {}) } : null }; },
    poser: (R, s) => o.poser(R?.x, { c: sig(s.code), v: s.v, base: s.base }),
    dire: () => { o.dire(M); if (M.etat === 'ok') recoit ??= recevoir().catch(() => {}).finally(() => { recoit = null; }); }
  });
  return M;
}
