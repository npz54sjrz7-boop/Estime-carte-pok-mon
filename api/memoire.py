"""Mémoire commune de la collection : le Mac et le téléphone lisent et écrivent le même fichier privé (Vercel Blob)."""
import hashlib, hmac, json, os, urllib.error, urllib.request
from http.server import BaseHTTPRequestHandler

# Empreinte du code de partage : le code lui-même n'est que sur les appareils. Sans lui, rien n'est lu ni écrit.
EMPREINTE = '9d7ca266cb146c93a77d50e8f886a7f2d7301f157e3ed200f7583e5facfd1a4b'
CHEMIN = 'collection.json'
API = os.environ.get('MEMOIRE_API', 'https://vercel.com/api/blob')
MAX = 4_200_000

class Refus(Exception): pass

def acces(entetes):
    """Jeton court fourni par Vercel, ou jeton fixe s'il a été choisi à la création."""
    jeton, base = entetes.get('x-vercel-oidc-token') or os.environ.get('VERCEL_OIDC_TOKEN'), os.environ.get('BLOB_STORE_ID', '')
    if not (jeton and base):
        jeton = os.environ.get('BLOB_READ_WRITE_TOKEN', ''); base = (jeton.split('_') + [''] * 4)[3]
    if not (jeton and base): raise Refus('memoire')
    return jeton, base.removeprefix('store_')

def lire(entetes, version):
    jeton, base = acces(entetes)
    hote = os.environ.get('MEMOIRE_LECTURE') or f'https://{base.lower()}.private.blob.vercel-storage.com'
    q = urllib.request.Request(f'{hote}/{CHEMIN}?cache=0', headers={'Authorization': 'Bearer ' + jeton, **({'If-None-Match': version} if version else {})})
    try:
        with urllib.request.urlopen(q, timeout=20) as r: return 200, r.headers.get('ETag', ''), json.loads(r.read())
    except urllib.error.HTTPError as e:
        if e.code in (304, 404): return e.code, version, None
        raise

def ecrire(entetes, version, corps):
    jeton, base = acces(entetes)
    q = urllib.request.Request(f'{API}/?pathname={CHEMIN}', corps, {
        'Authorization': 'Bearer ' + jeton, 'x-vercel-blob-store-id': base, 'x-api-version': '13', 'x-vercel-blob-access': 'private',
        'x-content-type': 'application/json', 'Content-Type': 'application/json', 'x-add-random-suffix': '0', 'x-cache-control-max-age': '60',
        # On n'écrase que la version qu'on a lue : sinon l'autre appareil perdrait ses changements
        'x-allow-overwrite': '1' if version else '0', **({'x-if-match': version} if version else {})}, method='PUT')
    try:
        with urllib.request.urlopen(q, timeout=25) as r: return 200, json.loads(r.read()).get('etag', '')
    except urllib.error.HTTPError as e:
        t = e.read(600).decode('utf-8', 'replace')
        if e.code in (409, 412) or 'precondition' in t or 'already exists' in t: return 412, ''
        print('ecriture', e.code, t[:300]); raise

class handler(BaseHTTPRequestHandler):
    def permis(self):
        c = self.headers.get('X-Code', '')[:64]
        return self.headers.get('X-Estimateur') == '1' and hmac.compare_digest(hashlib.sha256(c.encode()).hexdigest(), EMPREINTE)
    def faire(self, f):
        if not self.permis(): return self.rendre(403, {'erreur': 'code'})
        # Une page restée ouverte sur l'ancienne version ne connaît pas les cartes gradées ni les objets scellés et les effacerait
        if self.headers.get('X-Format') != '5': return self.rendre(503, {'erreur': 'version'})
        try: return f()
        except Refus as e: return self.rendre(503, {'erreur': str(e)})
        except ValueError: return self.rendre(400, {'erreur': 'illisible'})
        except Exception as e:
            print('erreur', type(e).__name__, e)
            return self.rendre(502, {'erreur': 'indisponible'})
    def do_GET(self):
        def f():
            code, v, col = lire(self.headers, self.headers.get('X-Version', '')[:200])
            # 304 et 404 deviennent des réponses normales, plus simples à relayer par le Mac
            self.rendre(200, {'v': v, 'col': col} if code == 200 else {'v': v, 'pareil': 1} if code == 304 else {'vide': 1})
        self.faire(f)
    def do_POST(self):
        def f():
            n = int(self.headers.get('Content-Length') or 0)
            if not 0 < n <= MAX: return self.rendre(413, {'erreur': 'taille'})
            d = json.loads(self.rfile.read(n))
            if not (isinstance(d, dict) and isinstance(d.get('e'), dict) and isinstance(d.get('p'), list)): raise ValueError
            code, v = ecrire(self.headers, self.headers.get('X-Version', '')[:200], json.dumps(d, ensure_ascii=False, separators=(',', ':')).encode())
            self.rendre(code, {'v': v} if code == 200 else {'erreur': 'version'})
        self.faire(f)
    def rendre(self, code, r):
        corps = json.dumps(r, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(corps)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(corps)
    def log_message(self, *a):
        pass
