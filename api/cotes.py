"""Fonction Vercel : cote française (TCG Crew) et catalogue public de Cardmarket.

/cote?nom=&numero=  -> cotes TCG Crew
/serie?ids=1,2      -> fiches et prix Cardmarket de la série de ces cartes
"""
import gzip, json, os, tempfile, threading, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlparse

AGENT = 'estimateur-pokemon/1.0'
CM = 'https://downloads.s3.cardmarket.com/productCatalog/'
CACHE = os.path.join(tempfile.gettempdir(), 'cardmarket.json')
CHAMPS = [p + x for x in ('', '-holo') for p in ('low', 'trend', 'avg7', 'avg30')]
verrou = threading.Lock()
catalogue = {}

def cote(nom, numero):
    corps = {'jsonrpc': '2.0', 'id': 1, 'method': 'tools/call', 'params': {
        'name': 'chercher_carte_pokemon', 'arguments': {'nom': nom[:60], 'numero': numero[:16]}}}
    req = urllib.request.Request('https://tcgcrew.com/mcp-public', json.dumps(corps).encode(), {
        'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream', 'User-Agent': AGENT})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r)['result']['structuredContent']['cartes']

def lire(chemin):
    req = urllib.request.Request(CM + chemin, headers={'User-Agent': AGENT, 'Accept-Encoding': 'gzip'})
    with urllib.request.urlopen(req, timeout=50) as r:
        d = r.read()
    return json.loads(gzip.decompress(d) if d[:2] == b'\x1f\x8b' else d)

def charger():
    with verrou:
        if catalogue and time.time() - catalogue['lu'] < 86400:
            return catalogue
        try:
            with open(CACHE) as f: d = json.load(f)
        except (OSError, ValueError):
            d = None
        if not d or time.time() - d['lu'] > 86400:
            try:
                with ThreadPoolExecutor(2) as p:
                    noms, prix = p.map(lire, ['productList/products_singles_6.json', 'priceGuide/price_guide_6.json'])
                g = {x['idProduct']: [x.get(c) for c in CHAMPS] for x in prix['priceGuides']}
                d = {'lu': time.time(), 'date': prix['createdAt'],
                     'cartes': [[x['idProduct'], x['idExpansion'], x['name'], g.get(x['idProduct'])] for x in noms['products']]}
                with open(CACHE + '.tmp', 'w') as f: json.dump(d, f)
                os.replace(CACHE + '.tmp', CACHE)
            except Exception:
                if not d: raise  # sinon on garde les données de la veille
        d['serie'] = {c[0]: c[1] for c in d['cartes']}
        catalogue.clear(); catalogue.update(d)
        return catalogue

def serie(ids):
    d = charger()
    exps = [d['serie'][i] for i in ids if i in d['serie']]
    if not exps: return {'date': d['date'], 'cartes': []}
    e = max(set(exps), key=exps.count)
    return {'date': d['date'], 'cartes': [{'id': c[0], 'nom': c[2], 'prix': dict(zip(CHAMPS, c[3] or []))} for c in d['cartes'] if c[1] == e]}

class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        q = parse_qs(urlparse(self.path).query)
        try:
            if 'ids' in q:
                r, garde = serie([int(x) for x in q['ids'][0].split(',')[:400]]), 21600
            elif 'nom' in q and 'numero' in q:
                r, garde = cote(q['nom'][0], q['numero'][0]), 3600
            else:
                return self.repondre(400, {'erreur': 'demande incomplète'}, 0)
        except ValueError as e:
            return self.repondre(400, {'erreur': 'demande incorrecte'}, 0)
        except Exception as e:
            print('erreur', type(e).__name__, e)
            return self.repondre(502, {'erreur': 'source indisponible'}, 0)
        self.repondre(200, r, garde)
    def repondre(self, code, r, garde):
        corps = json.dumps(r, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(corps)))
        self.send_header('Cache-Control', f'public, max-age=0, s-maxage={garde}' if garde else 'no-store')
        self.end_headers()
        self.wfile.write(corps)
    def log_message(self, *a):
        pass
