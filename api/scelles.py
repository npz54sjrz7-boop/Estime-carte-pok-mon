"""Produits scellés : prix des ventes françaises de CollectValue, complétés par le catalogue public et les prix du jour de Cardmarket."""
import gzip, json, os, re, unicodedata, urllib.error, urllib.request
from urllib.parse import urlencode
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler

AGENT = 'estimateur-pokemon/1.0'
CM = 'https://downloads.s3.cardmarket.com/productCatalog/'
DEX = 'https://api.tcgdex.net/v2/'
# Catégories Cardmarket gardées, avec notre type
TYPES = {52: 'booster', 53: 'display', 54: 'deck', 1013: 'deck', 1014: 'pokebox', 1015: 'coffret', 1016: 'etb', 1083: 'blister'}
GENRES = {*TYPES.values(), 'bundle'}
TYPES_CV = {'tin': 'pokebox', 'elite_trainer_box': 'etb', 'box': 'display', 'theme_deck': 'deck', 'tripack': 'blister', 'duopack': 'blister'}
# Sans série française reconnue, ces catégories sont surtout japonaises ou chinoises
SERIE_EXIGEE = {52, 53, 1016}
EXCLU = re.compile(r'\b(Case|Costco|Sam.s Club|Walmart|Target|Empty|Sheet|File Set|Sleeves|S-Ch|T-Ch|JP|US Version|Korean|Set [AB])\b|^C[SBS]|^S\d|^SV\d')
MOTS = [(r'Pok[eé]mon Center Elite Trainer Box', "Coffret Dresseur d'Élite Pokémon Center"), (r'Elite Trainer Box', "Coffret Dresseur d'Élite"),
        (r'Booster Bundle Display', 'Display de bundles'), (r'Booster Bundle', 'Bundle de 6 boosters'), (r'Booster Box \((\d+) Boosters\)', r'Display \1 boosters'), (r'Booster Box', 'Display'),
        (r'Sleeved Booster', 'Booster sous blister carton'), (r'Booster \((\d+) Cards\)', r'Booster \1 cartes'), (r'Build & Battle Stadium Box', 'Coffret Stade de combat'), (r'Build & Battle Box', "Kit d'avant-première"),
        (r'3-Pack Blister', 'Tripack'), (r'2-Pack Blister', 'Duopack'), (r'1-Pack Blister', 'Blister 1 booster'), (r'(\d+)-Pack Blister', r'Blister \1 boosters'), (r'Checklane Blister', 'Blister 1 booster'),
        (r'Ultra-Premium Collection', 'Coffret Collection Ultra-Premium'), (r'Super-Premium Collection', 'Coffret Collection Super-Premium'), (r'Premium Collection', 'Coffret Collection Premium'), (r'Poster Collection', 'Coffret Poster'), (r'Binder Collection', 'Coffret Classeur'),
        (r'Tech Sticker Collection', 'Coffret Stickers'), (r'Special Collection', 'Coffret Collection Spéciale'), (r'Pin Collection', "Coffret Pin's"), (r'Figure Collection', 'Coffret Figurine'), (r'Trainer Kit', 'Kit du dresseur'), (r'Theme Deck', 'Deck à thème'), (r'Battle Deck', 'Deck de combat'),
        (r'Mini Tin', 'Mini Tin'), (r'\bTins?\b', 'Pokébox'), (r'Collection Box|\bCollection\b', 'Coffret'), (r'Gift Box', 'Coffret cadeau')]

def lire(u):
    with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': AGENT, 'Accept-Encoding': 'gzip'}), timeout=45) as r: d = r.read()
    return json.loads(gzip.decompress(d) if d[:2] == b'\x1f\x8b' else d)

# --- CollectValue : objets scellés vendus en France. La clé reste ici, sur le serveur. ---
CLE = max(re.findall(r'[A-Za-z0-9_.~+/=-]{16,}', (os.environ.get('COLLECTVALUE_KEY') or '').strip()), key=len, default='')
dit = {}
def cv(**q):
    if not CLE: return None
    try:
        with urllib.request.urlopen(urllib.request.Request('https://collectvalue.fr/api/v1/public/search?' + urlencode({'game': 'pokemon', 'item_type': 'sealed', **q}), headers={'X-API-Key': CLE, 'User-Agent': AGENT, 'Accept': 'application/json'}), timeout=15) as r: return json.load(r)
    except urllib.error.HTTPError as e:
        dit['cv'] = f'{e.code} {e.read(300).decode(errors="replace")}'; return None
    except Exception as e: dit['cv'] = type(e).__name__; return None
def francais():
    """identifiant Cardmarket → [nom, série, type, prix, ventes, adresse]. Vide si le service ne répond pas : Cardmarket suffit alors."""
    F, vus = {}, [0]
    def pages(q):
        base = {**q, 'priced': 'true', 'limit': 50}; d = cv(**base, page=1)
        if d is None: base.pop('limit'); d = cv(**base, page=1)
        if d is None: return None
        n = min((d.get('pagination') or {}).get('total_pages') or 1, 30); vus[0] += n
        with ThreadPoolExecutor(2) as p: return [x for y in [d, *p.map(lambda i: cv(**base, page=i) or {}, range(2, n + 1))] for x in y.get('results') or []]
    L = pages({})
    if L is None: L = [x for m in ('display', 'coffret', 'booster', 'bundle', 'pokebox', 'tripack', 'deck') for x in pages({'q': m}) or []]
    for x in L:
        m = re.search(r'-(\d{5,})$', x.get('slug') or '')
        if x.get('is_sealed') and x.get('raw_price'): F[int(m[1]) if m else -x['item_id']] = [x['name'], x.get('set_name') or '', x.get('sealed_type') or '', x['raw_price'], x.get('nb_sales') or 0, x.get('url') or '']
    dit['pages'] = vus[0]; return F

def net(t):
    t = unicodedata.normalize('NFD', t.replace('’', "'").lower())
    return re.sub(r'\s+', ' ', ''.join(c for c in t if not unicodedata.combining(c))).strip()
def tronc(t): return re.sub(r'^(ex|platinum:?|sword & shield:|sun & moon:) ', '', net(t))

def milieu(g):
    L = sorted(x for x in (g.get('trend'), g.get('avg7'), g.get('avg30')) if x and x > 0)
    return round((L[(len(L) - 1) // 2] + L[len(L) // 2]) / 2, 2) if L else 0

def fabriquer():
    with ThreadPoolExecutor(6) as p:
        ns, pg, sf, se, cf, ce = p.map(lire, [CM + 'productList/products_nonsingles_6.json', CM + 'priceGuide/price_guide_6.json', DEX + 'fr/sets', DEX + 'en/sets', DEX + 'fr/cards', DEX + 'en/cards'])
    F = francais(); prix = {x['idProduct']: x for x in pg['priceGuides']}
    en = {x['id']: x['name'] for x in se}
    # Séries de cartes françaises : le jeu mobile (A1, B2…) n'a pas de produits
    S = sorted({(tronc(en[x['id']]), x['name']) for x in sf if x['id'] in en and not re.match(r'^([A-Z]\d|P-)', x['id'])}, key=lambda x: -len(x[0]))
    # Noms de Pokémon anglais → français, d'après les mêmes cartes dans les deux langues
    a, noms = {c['id']: c['name'] for c in ce}, {}
    for c in cf:
        e = a.get(c['id'], '')
        if re.fullmatch(r"[A-Z][a-zé'.-]{2,}", e) and re.fullmatch(r"[A-ZÀ-Ý][\w'.-]{2,}", c['name']): noms[e] = c['name']
    noms = {k: v for k, v in noms.items() if k != v and k not in ('Energy', 'Switch', 'Potion', 'Ball', 'Box', 'Collection', 'Premium', 'Battle')}
    R = []
    for x in ns['products']:
        n, cat = x['name'], x['idCategory']
        if cat not in TYPES or EXCLU.search(n): continue
        brut = re.sub(r'\s*\[[^]]*\]', '', n); b = net(brut); t = tronc(brut); serie = reste = ''
        for e, f in S:
            if t.startswith(e) and t[len(e):len(e) + 1] in ('', ' ', ':'):
                serie, k = f, len(b) - len(t) + len(e); reste = brut[k:].strip(' :'); break
        if not serie and cat in SERIE_EXIGEE: continue
        z = reste if serie else brut
        for r, v in MOTS:
            if re.search(r, z): z = re.sub(r, v, z, count=1); break
        z = re.sub(r"[A-Z][a-zé'.-]{2,}", lambda m: noms.get(m[0], m[0]), z)
        # « Nymphali Coffret Stickers » → « Coffret Stickers Nymphali »
        m = re.match(r"(.+?) (Coffret.*|Tripack|Duopack|Blister .*|Mini Tin|Pokébox|Deck .*)$", z)
        if m: z = f'{m[2]} {m[1]}'
        g = prix.get(x['idProduct']) or {}
        type_ = 'bundle' if 'Bundle' in brut else 'blister' if 'Blister' in brut else TYPES[cat]
        v = F.pop(x['idProduct'], None); nom = re.sub(r'\s+', ' ', z).strip(' :') or 'Produit'
        # Identifiant, nom, série, type, repère Cardmarket, nom Cardmarket, puis prix et nombre de ventes en France, page
        R.append([x['idProduct'], v[0] if v else nom, (v[1] if v else '') or serie, type_, milieu(g), n] + (v[3:] if v else []))
    if len(R) < 500: raise ValueError('catalogue incomplet')
    for i, v in F.items(): R.append([i, v[0], v[1], TYPES_CV.get(v[2], v[2] if v[2] in GENRES else 'coffret'), milieu(prix.get(i) or {}), ''] + v[3:])
    return {'cv': [sum(len(x) > 6 for x in R), len(F), dit.get('pages'), dit.get('cv')], 'types': sorted({v[2] for v in F.values()}), 'date': pg.get('createdAt', '')[:10], 'p': R}

class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        try: code, r, garde = 200, fabriquer(), 82800
        except Exception as e:
            print('erreur', type(e).__name__, e); code, r, garde = 502, {'erreur': 'source indisponible'}, 0
        corps = json.dumps(r, ensure_ascii=False, separators=(',', ':')).encode()
        zip_ = 'gzip' in self.headers.get('Accept-Encoding', '')
        if zip_: corps = gzip.compress(corps)
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        if zip_: self.send_header('Content-Encoding', 'gzip')
        self.send_header('Vary', 'Accept-Encoding'); self.send_header('Content-Length', str(len(corps)))
        self.send_header('Access-Control-Allow-Origin', '*')  # données publiques, lues aussi par l'appli du Mac
        self.send_header('Cache-Control', f's-maxage={garde}, stale-while-revalidate=604800' if garde else 'no-store')
        self.end_headers(); self.wfile.write(corps)
    def log_message(self, *a): pass
