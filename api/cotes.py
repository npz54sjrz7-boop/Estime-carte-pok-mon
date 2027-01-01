"""Fonction Vercel : cote française (TCG Crew) et catalogue public de Cardmarket.

/cote?nom=&numero=  -> cotes TCG Crew
/serie?ids=1,2      -> fiches et prix Cardmarket de la série de ces cartes
/ventes?carte=&num=&ext=&sid=[&detail=1] -> ventes réussies d'une carte (CollectValue)
/ventes?id=&version=reverse[&detail=1]   -> même chose quand la carte est déjà reconnue
/ventes?tout=Pikachu                     -> tous les prix d'un Pokémon ou d'une série en une fois
"""
import gzip, json, os, re, tempfile, threading, time, unicodedata, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlencode, urlparse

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
    return {'date': d['date'], 'serie': e, 'cartes': [{'id': c[0], 'nom': c[2], 'prix': dict(zip(CHAMPS, c[3] or []))} for c in d['cartes'] if c[1] == e]}

# --- Ventes réussies : CollectValue, cartes françaises. La clé reste ici, sur le serveur. ---
CV = 'https://collectvalue.fr/api/v1/public/'
BRUT = (os.environ.get('COLLECTVALUE_KEY') or '').strip()
# La clé peut avoir été collée avec du texte autour : on garde le plus long morceau qui y ressemble
CLE = max(re.findall(r'[A-Za-z0-9_.~+/=-]{16,}', BRUT), key=len, default='')
# Forme de ce qui a été collé, jamais son contenu
FORME = {'longueur': len(BRUT), 'lignes': BRUT.count('\n') + 1 if BRUT else 0, 'espaces': BRUT.count(' '), 'inhabituels': sum(not c.isascii() for c in BRUT), 'retenu': len(CLE)}
quota, motif, forme = {}, {}, [0]  # forme : première demande de ventes acceptée par le service

class Pause(Exception):
    """Clé absente, limite atteinte ou service indisponible : à ne pas garder en mémoire."""

def cv(chemin, **q):
    if not CLE: raise Pause('cle')
    req = urllib.request.Request(CV + chemin + ('?' + urlencode(q) if q else ''), headers={'X-API-Key': CLE, 'User-Agent': AGENT, 'Accept': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            quota.update({k: r.headers.get('X-' + k) for k in ('RateLimit-Limit', 'RateLimit-Remaining', 'Quota-Limit', 'Quota-Remaining')})
            return json.load(r)
    except urllib.error.HTTPError as e:
        if e.code in (404, 422):
            # Le motif donné par le service, sans rien de la demande : il dit quel réglage n'est plus accepté
            try: x = json.loads(e.read(4000)); x = x.get('error') or x; motif['r'] = f"{e.code} {json.dumps(x, ensure_ascii=False)[:300]}"
            except Exception: motif['r'] = str(e.code)
            return None
        raise Pause({401: 'cle', 403: 'cle', 402: 'mois', 429: 'minute'}.get(e.code, 'service'))

def plat(t):
    t = unicodedata.normalize('NFD', (t or '').replace('δ', 'delta').replace('☆', 'star').replace('★', 'star'))
    return re.sub(r'[^a-z0-9]', '', ''.join(c for c in t if not unicodedata.combining(c)).lower())

def numero(n):
    """« 004/102 » -> ('4', '102') ; « SVP 053 » -> ('53', '')"""
    a, _, b = (n or '').upper().replace(' ', '').partition('/')
    f = lambda x: re.sub(r'(?<![0-9])0+(?=[0-9])', '', x)
    # Galeries (TG16, RC24…) : le total n'est pas écrit partout de la même façon
    a = f(re.sub(r'^(SVP|MEP)', '', a)); return a, '' if re.match('[A-Z]', a) else f(b)

def ventes(nom, num, ext, sid, detail, version, mot='', tcg=''):
    d = cv('search', q=(nom + ' ' + num.split('/')[0]).strip(), game='pokemon', item_type='card')
    L = (d or {}).get('results') or []
    a, b = numero(num); n, e = plat(nom), plat(ext); sid = re.sub('(tg|gg)$', '', plat(sid))
    def bon(x):
        c, t = numero(x.get('number_display') or x.get('number')); m = plat(x.get('name'))
        return c == a and (not b or not t or b == t) and bool(m) and (n in m or m in n)
    # La série doit être la bonne : l'adresse CollectValue d'une série finit par son identifiant TCGdex
    def meme(x): return bool(sid) and plat(x.get('set')).endswith(sid) or bool(e) and plat(x.get('set_name')) == e
    T = [x for x in L if bon(x) and meme(x)]
    if len(T) > 1: T = [x for x in T if plat(x['name']) == n] or T
    vus = [[x.get(k) for k in ('item_id', 'name', 'number_display', 'set_name', 'set')] for x in L[:8]]
    if len({x['item_id'] for x in T}) != 1: return {'trouve': False, 'proches': vus}
    x = T[0]
    r = {'trouve': True, 'id': x['item_id'], 'nom': x['name'], 'serie': x.get('set_name'), 'page': x.get('url'), 'version': x.get('variant'), 'prix': x.get('raw_price'), 'nb': x.get('nb_sales') or 0}
    return {**r, **fiche(x['item_id'], version, detail, mot, tcg)} if detail or version else r

# L'état se lit dans le titre de l'annonce, du plus abîmé au plus beau. « EX » seul est souvent le nom d'une série.
ETATS = [('', r'\b(psa|pca|ccc|cgc|bgs|pcg|gradee?|proxy|custom|fausse|replica|jumbo|lot|japonaise?|jap|japan|anglaise?|english|eng|allemande?|italienne?|coreenne?)\b'),
         ('PO', r'\b(poor|po|hs|tres (abimee?|usee?)|mauvais etat|dechiree?|damaged|dmg)\b'),
         ('LP', r'\b(light(ly)? ?played|lp|etat (moyen|correct|passable)|moyen etat)\b'),
         ('PL', r'\b(played|pl|abimee?|usee?|jouee?|pliee?|pliure|heavily)\b'),
         ('EX', r'\b(excellente?|exc|etat ex|(tres|tb) bon(ne)? etat|tbe|ex nm|nm ex)\b'),
         ('GD', r'\b(good|gd|bon(ne)? etat|be)\b'),
         ('NM', r'\b(near ?mint|nm|mint|mt|neuf|neuve|(parfait|superbe|impeccable) etat|etat (parfait|impeccable))\b')]

def etat(titre):
    """'' : pas une carte française seule, None : état non précisé."""
    t = unicodedata.normalize('NFD', titre.lower())
    t = re.sub('[^a-z0-9]+', ' ', ''.join(c for c in t if not unicodedata.combining(c)))
    return next((e for e, m in ETATS if re.search(m, t)), None)

# Versions que CollectValue ne sépare pas : on les reconnaît au titre de la vente
MOTS = {'winner': r'\b(winner|gagnant|vainqueur)\b', 'toys': r'\btoys', '20ans': r'\b20 ?(ans|e|eme|th)\b', 'adc': r'\bacademie\b', 'jumbo': r'\b(jumbo|geante?|xxl|oversize)\b'}
# Réimpressions : même numéro que l'ancienne carte, autre prix. Seul le titre de la vente les sépare.
R25, R30 = r'\b(cel[ei]brations?|25 ?(ans|e|eme|th|anniv\w*)|eb ?0?7 5|classic collection)\b', r'\b(30 ?(ans|e|eme|th|c|anniv\w*)|ma6|m6a)\b'
MOTS['reimp'] = R25
# Ce que les vendeurs écrivent pour la vraie carte, quand ils précisent sa série
VRAIES = {'bw1': r'\b(noir (et )?blanc|nb ?0?1)\b', 'bw4': r'\b(destinees|nb ?0?4)\b', 'xy1': r'\bxy( ?0?1)?\b', 'xy6': r'\b(ciel rugissant|xy ?0?6)\b', 'sm2': r'\b(gardiens|sl ?0?2)\b', 'hgss1': r'\b(heart ?gold|hgss|hs ?0?1)\b',
          'pl2': r'\brivaux\b', 'pl3': r'\bvainqueurs\b', 'dp4': r'\b(duels|dp ?0?4)\b', 'ex12': r'\bcreateurs\b'}
def autre(tcg, t):
    """Vrai si cette vente est une réimpression d'une autre série que celle demandée."""
    t = ' '.join(re.findall('[a-z0-9]+', simple(t))); v30, v25 = bool(re.search(R30, t)), bool(re.search(R25, t))
    if re.match('cel25', tcg): return v30
    if re.match('30th', tcg): return v25 and not v30
    return v30 and not re.match(r'me|20\d\d', tcg) or v25 and bool(re.match(r'(base|gym|neo|ecard|ex|dp|pl|hgss|col|bw|xy|g1|sm|np|pop)', tcg))

def dit(mot, titre): return bool(re.search(MOTS[mot], ' '.join(re.findall('[a-z0-9]+', simple(titre)))))
def simple(t): return ''.join(c for c in unicodedata.normalize('NFD', t.lower()) if not unicodedata.combining(c))

def fiche(i, version, detail, mot='', tcg=''):
    r, q = {'trouve': True, 'id': i, 'prix': None, 'nb': 0, 'dernieres': [], 'gradees': []}, {}
    f = cv(f'cards/{i}')
    if not f: return {'trouve': False}
    r['page'] = f.get('url')
    r['versions'] = [[v['value'], v['label'], v['price']] for v in f.get('variant_list') or []]
    if version:
        v = next((v for v in r['versions'] if v[0] == version), None)
        if not v: return {**r, 'absente': True}
        if v[0] != f.get('variant'): f = cv(f'cards/{i}', variant=version) or {}
        q = {'variant': version}
    r['version'] = f.get('variant')
    G = f.get('grades') or []; g = next((g for g in G if g.get('grade') == 'raw'), {})
    r.update(prix=g.get('price'), bas=g.get('price_min'), haut=g.get('price_max'), nb=g.get('nb_sales') or 0, jours=g.get('window_days'), base=g.get('sample_size'), vieux=bool(g.get('is_stale')), dernier=g.get('last_sale_date'),
             gradees=[[y.get('grade_label'), y['price'], y.get('nb_sales')] for y in G if y.get('grade') != 'raw' and y.get('price') and (y.get('nb_sales') or 0) > 2][:6])
    # Toutes les notes, pour la rubrique des cartes gradées : note, prix, nombre de ventes, dernière vente
    r['notes'] = [[y.get('grade_label'), y['price'], y.get('nb_sales') or 0, y.get('last_sale_date')] for y in G if y.get('grade') != 'raw' and y.get('grade_label') and y.get('price')][:60]
    try:
        s = None
        # Demande complète d'abord, puis plus simple si le service la refuse
        F = ({'grade': 'raw', 'limit': 20}, {'grade': 'raw'}, {})  # 50 est refusé depuis le 29/12/2026
        for n in range(forme[0], len(F)) if r['nb'] and detail else ():
            s = cv(f'cards/{i}/sales', **F[n], **q)
            if s is not None: forme[0] = n; r['forme'] = n; break
    except Pause as e: s, r['partiel'], r['cause'] = None, True, [str(e), *quota.values()]  # quota des ventes détaillées atteint : le prix, lui, reste valable
    else:
        # Des ventes annoncées mais aucun détail reçu : on le dit, et on redemande plus tôt
        if r['nb'] and detail and not (s or {}).get('sales'): r['partiel'] = True; r['vide'] = motif.get('r', 'refus') if s is None else sorted(s)[:12]
    vues, ecart = set(), 0
    for y in (s or {}).get('sales') or []:
        t = y.get('listing_title') or ''; c = (plat(t), y['price'])
        if y.get('grade') not in (None, '', 'raw'): continue  # une carte gradée ne compte pas ici
        if c in vues: continue  # même annonce remise en vente : une seule fois
        vues.add(c)
        if tcg and mot != 'reimp' and autre(tcg, t): ecart += 1; continue
        # Une version à part ne se mélange pas à la carte normale, et l'inverse non plus
        if mot and not (dit(mot, t) and not (mot == '20ans' and dit('toys', t))) or not mot and not version and any(dit(z, t) for z in ('winner', 'toys', 'adc')): continue
        r['dernieres'].append([y['price'], y['sale_date'], t, y.get('listing_url'), y.get('source'), etat(re.sub('(?i)jumbo', '', t) if mot == 'jumbo' else t)])
    if ecart and not mot and not version:
        # Le prix du service mélange les deux cartes : on le refait avec les ventes de la bonne
        L, m = [y for y in r['dernieres'] if y[5] != ''], VRAIES.get(tcg.split('-')[0]); S = [y for y in L if m and re.search(m, ' '.join(re.findall('[a-z0-9]+', simple(y[2]))))]
        if len(S) >= 3: L = S
        P = sorted(y[0] for y in L); n = len(P); r['dernieres'] = L; r['reimp'] = ecart
        r.update(prix=round((P[(n - 1) // 2] + P[n // 2]) / 2, 2) if n else None, nb=n, bas=P[0] if n else None, haut=P[-1] if n else None)
    if mot:
        P = sorted(y[0] for y in r['dernieres'] if y[5] != ''); n = len(P)
        r.update(prix=round((P[(n - 1) // 2] + P[n // 2]) / 2, 2) if n else None, nb=n, gradees=[], bas=None, haut=None)
    return r

def tout(nom):
    """Une ligne par carte : [identifiant, nom, numéro, série, prix, nombre de ventes, page]."""
    lire = lambda p: cv('search', q=nom, game='pokemon', item_type='card', priced='true', sort='number', page=p) or {}
    d = lire(1); n = min(d.get('pagination', {}).get('total_pages', 1), 12)
    with ThreadPoolExecutor(2) as x: P = [d, *x.map(lire, range(2, n + 1))]
    return {'cartes': [[c['item_id'], c['name'], c.get('number_display') or c.get('number'), c.get('set'), c.get('raw_price'), c.get('nb_sales') or 0, c.get('url')] for p in P for c in p.get('results', []) if c.get('raw_price')], 'pages': n}

class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        q = parse_qs(urlparse(self.path).query)
        m = q.get('mots', [''])[0]; m = m if m in MOTS else ''
        tcg = q.get('tcg', [''])[0]; tcg = tcg if re.fullmatch(r'[\w.%-]{3,40}', tcg) else ''
        try:
            if 'ids' in q:
                r, garde = serie([int(x) for x in q['ids'][0].split(',')[:400]]), 21600
            elif 'nom' in q and 'numero' in q:
                r, garde = cote(q['nom'][0], q['numero'][0]), 3600
            elif 'tout' in q:
                nom = q['tout'][0][:60].strip()
                if not re.fullmatch(r"[A-Za-zÀ-ÿ0-9][A-Za-zÀ-ÿ0-9'’&:,!. -]{2,}", nom): raise ValueError
                r, garde = tout(nom), 82800
            elif 'id' in q:
                r, garde = fiche(int(q['id'][0][:9]), q.get('version', [''])[0][:40], 'detail' in q, m, tcg), 82800
            elif 'carte' in q and 'num' in q:
                v = {k: q.get(k, [''])[0][:80] for k in ('carte', 'num', 'ext', 'sid', 'detail', 'version')}
                r, garde = ventes(v['carte'], v['num'], v['ext'], v['sid'], bool(v['detail']), v['version'], m, tcg), 82800
            else:
                return self.repondre(400, {'erreur': 'demande incomplète'}, 0)
        except Pause as e:
            print('pause', e)
            return self.repondre(503, {'erreur': 'pause', 'cause': str(e), **({'forme': FORME} if str(e) == 'cle' else {})}, 0)
        except ValueError as e:
            print('valeur', type(e).__name__)
            return self.repondre(400, {'erreur': 'demande incorrecte'}, 0)
        except Exception as e:
            print('erreur', type(e).__name__, e)
            return self.repondre(502, {'erreur': 'source indisponible'}, 0)
        self.repondre(200, r, 120 if isinstance(r, dict) and r.get('partiel') else garde)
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
