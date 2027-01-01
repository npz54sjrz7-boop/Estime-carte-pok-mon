// Les scans haute définition des slabs : gardés sur l'appareil, et envoyés un par un dans la mémoire commune quand elle est reliée.
// La collection elle-même ne porte que deux images légères et l'identifiant des scans.
let base = null, code = () => '', enCours = null;
export const regler = f => { code = f; };
const ouvrir = () => base ??= new Promise((ok, ko) => { const r = indexedDB.open('pk-scans', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => { base = null; ko(r.error); }; });
const faire = async (mode, f) => { const b = await ouvrir(); return new Promise((ok, ko) => { const t = b.transaction('s', mode), r = f(t.objectStore('s')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => ko(t.error); }); };
const appel = (id, corps) => fetch('/memoire', { method: corps ? 'POST' : 'GET', body: corps, cache: 'no-store', signal: AbortSignal.timeout(55000), headers: { 'X-Estimateur': '1', 'X-Format': '8', 'X-Code': code(), 'X-Scan': id } }).then(async r => { if (!r.ok) throw Error(r.status); return r.json(); });
export const neuf = () => [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
// Garde un scan (image JPEG en texte), et l'envoie dès que possible
export async function garder(img) { const id = neuf(); await faire('readwrite', s => s.put({ img, du: 1 }, id)); envoyer(); return id; }
export async function lire(id) { const l = await faire('readonly', s => s.get(id)).catch(() => null); if (l?.img) return l.img; if (!code()) return null; const r = await appel(id).catch(() => null); if (!r?.img) return null; await faire('readwrite', s => s.put({ img: r.img }, id)).catch(() => {}); return r.img; }
// Ce qui attend part un par un ; un échec sera retenté à la prochaine occasion
export function envoyer() {
  return enCours ??= (async () => { if (!code()) return; const K = await faire('readonly', s => s.getAllKeys()); for (const k of K) { const l = await faire('readonly', s => s.get(k)); if (!l?.du) continue; await appel(k, JSON.stringify({ img: l.img })); await faire('readwrite', s => l.img ? s.put({ img: l.img }, k) : s.delete(k)); } })().catch(() => {}).finally(() => { enCours = null; });
}
// Un scan remplacé ou retiré est vidé partout
export async function oublier(L) { for (const id of (L || []).filter(Boolean)) await faire('readwrite', s => code() ? s.put({ img: '', du: 1 }, id) : s.delete(id)).catch(() => {}); envoyer(); }
