#!/usr/bin/env python3
"""Relève chaque jour les prix des boutiques françaises pour les cartes du classeur Pikachu.

Usage : python3 robot/boutiques.py [--tout] [--seul=site1,site2]
Lit  robot/liste.json (les boutiques suivies) et classeur-pikachu.json.
Écrit boutiques.json, lu par l'application, et met la liste à jour.
- robots.txt est respecté, une seule requête à la fois par boutique.
- Une boutique muette ou sans mise à jour depuis 30 jours est retirée de la liste.
"""
import gzip, hashlib, html, json, os, re, statistics, sys, time, unicodedata, urllib.error, urllib.request, urllib.robotparser
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from urllib.parse import quote, unquote, urlsplit, urlunsplit

ICI = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.dirname(ICI)
AGENT = 'estimateur-pokemon/1.0'; JOUR = date.today().isoformat(); LIMITE = (date.today() - timedelta(30)).isoformat(); SURSIS = (date.today() - timedelta(90)).isoformat()
DUREE = 1200; PAUSE = .35

def lire(u, n=6_000_000):
    p = urlsplit(u); u = urlunsplit((p.scheme, p.netloc.encode('idna').decode(), quote(unquote(p.path), safe="/%:@!$&'()*+,;=~-._"), p.query, ''))
    for essai in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': AGENT}), timeout=20) as r: d, f = r.read(n), r.geturl()
            break
        except urllib.error.HTTPError: raise  # un refus du site n'est jamais retenté
        except OSError:
            if essai == 2: raise
            time.sleep(4 + 12 * essai)
    return (gzip.decompress(d) if d[:2] == b'\x1f\x8b' else d).decode('utf8', 'replace'), f

def texte(t): return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', re.sub(r'(?s)<(script|style|svg|noscript).*?</\1>', ' ', t)))).strip()
def plat(t): return ''.join(c for c in unicodedata.normalize('NFD', t.lower().replace('œ', 'oe')) if not unicodedata.combining(c)).replace('’', "'")

# ---------- Reconnaître la carte, la langue, l'état ----------
REJET = re.compile(r"\b(psa|pca|ccc|cgc|bgs|sfg|ace|aura|gradee?s?|grade|grading|graded|slab|lot|set complet|coffrets?|boosters?|display|blister|etb|tin|pokebox|deck|classeur|portfolio|sleeves?|toploader|peluche|figurine|puzzle|tapis|playmat|proxy|custom|metal|fan ?art|extended ?art|sticker|jeton|code online|mini-?boite|valisette|proteges?|ensemble|copie|3ds|wii|dvd|promo ligue|sv\d+a|sm\d+[a-z]|s\d+[a-z]|m\d+a|\d{3}-14[012])\b")
ETRANGER = re.compile(r"\b(jap|jp|jpn|japon\w*|japanese|en|eng|us|usa|uk|anglais\w*|english|kr|coreen\w*|korean|cn|chinois\w*|chinese|de|allemand\w*|german|ita?|italien\w*|es|espagnol\w*|pt|thai\w*|th|id|indonesi\w*)\b")
FRANCAIS = re.compile(r"\b(fr|vf|francais\w*|fra|french|anniversaire)\b|🇫🇷")
ETATS = [('NM', r"near ?mint|proche du neuf|quasi neuf|\bn\.? ?mint\b|\bnm\+?\b|\bmint\b|\bnmt\b|etat neuf|\bneuve?\b"), ('EX', r"\bexc(ellent)?e?\+?(?!\w)|\betat ex\b"), ('LP', r"light(ly)? ?played|\blp\b"),
         ('GD', r"\bgood\b|\bgd\b|tres bon etat|\btbe\b|bon etat|moderately|\bmp\b"), ('PO', r"\bpoor\b|mauvais|damaged|abimee?|\bdmg\b"), ('PL', r"\bplayed\b|\bpl\b|heavily|\bhp\b")]
def etat(*t):
    for x in t:
        x = plat(x or '')
        for e, r in ETATS:
            if re.search(r, x): return e
    return ''

def classeur():
    with open(os.path.join(SITE, 'classeur-pikachu.json'), encoding='utf8') as f: D = json.load(f)
    N = {}
    for s in D['sections']:
        for c in s['c']:
            q = c.get('q') or c.get('num') or ''
            if '~jumbo' in c['k'] or not q: continue
            N.setdefault(numero(q), []).append(c)
    return N

def numero(q):
    q = plat(q).strip()
    m = re.fullmatch(r'0*(\d+)/0*(\d+)', q)
    if m: return m[1] + '/' + m[2]
    m = re.fullmatch(r'([a-z]+) ?0*(\d+)', q)
    if m: return m[1] + m[2]
    return 'wiz' + q.lstrip('0')

PROMO = r"(swsh|smp?|xyp?|svp|mep|dp|hgss|tg|gg|rc)[ -]?0*(\d{1,3})\b"
def numeros(t):
    """Tous les numéros de carte lisibles dans un titre, sous la forme du classeur."""
    L = [a + '/' + b for a, b in re.findall(r'(?<![\d/])0*(\d{1,3}) ?(?:/|-) ?0*(\d{2,3})(?!\d|/)', t)]
    # SWSH020/307, XY95/211, 088/225 et 190/SV-P : les promos portent parfois un faux total
    L = [x for x in L if not re.search(r'/(225|211|307|236)$', x) or not re.search('promo', t)]
    for a, b in re.findall(r'\b' + PROMO, t):
        L.append({'sm': 'sm', 'smp': 'sm', 'xyp': 'xy'}.get(a, a) + b)
    if re.search(r'promo|black star', t) and re.search(r'ecarlate|\bsvp?\b|\bev\b', t):
        L += ['svp' + a for a in re.findall(r'(?<![\w/])0*(\d{1,3})(?: ?/ ?(?:sv-?p|225)\b| -|$|(?= promo))', t)] + ['svp' + a for a in re.findall(r'promo\w* (?:sv\w* )?0*(\d{2,3})\b', t)]
    if re.search(r'wizard|black star|wotc', t) and re.search('promo', t) and not re.search(r'\b(sv|swsh|sm|xy|bw|svp|mep|me)\b|ecarlate|epee|soleil', t):
        L += ['wiz' + a for a in re.findall(r'(?<![\w/])0*(\d{1,2})(?:/53)?(?![\w/])', t)]
    return list(dict.fromkeys(L))

MOTS = {w for w in 'ex et de la le les du des ecarlate violet promo serie bloc carte pokemon mega evolution'.split()}
PROMOS = {'Promo SM': 'soleil', 'Promo SWSH': 'epee', 'Promo SV': 'ecarlate', 'Promo ME': 'mega-evolution', 'Promo DP': 'diamant'}
CODES = {'30c': '30th', 'crz': 'swsh12.5', 'asc': 'me02.5', 'pre': 'sv08.5', 'ssp': 'sv08', 'tef': 'sv05', 'paf': 'sv04.5', 'mew': 'sv03.5', 'pal': 'sv02', 'sit': 'swsh12', 'lor': 'swsh11',
         'pgo': 'swsh10.5', 'brs': 'swsh9', 'fst': 'swsh8', 'cel': 'cel25', 'evs': 'swsh7', 'viv': 'swsh4'}
def par_nom(N, t):
    """Sans numéro complet : « 023 - 30C », « CRZ-160 », ou une série qui n'a qu'un seul Pikachu."""
    T = [c for l in N.values() for c in l]; seuls = {x.lstrip('0') for x in re.findall(r'(?<![\w/.])\d{2,3}(?![\w/])', t.replace('-', ' '))}
    cd = {CODES[x] for x in re.findall(r'\b[a-z0-9]{3}\b', t) if x in CODES}
    L = [c for c in T if c['num'].lstrip('0') in seuls and (c['k'].split('-')[0] in cd or meme_serie(c, t, True))]
    if L: return L
    if seuls - {'151'}: return []
    S = {}
    for c in T:
        if not c['s'].startswith(('Promo', 'McDo', 'POP', 'Kit', 'Détective')) and meme_serie(c, t, True): S.setdefault(c['s'], []).append(c)
    if len(S) != 1: return []
    L = next(iter(S.values())); return L if len({c['num'] for c in L}) == 1 else []
def meme_serie(c, t, stricte=False):
    if c['s'] in PROMOS: return bool(re.search(PROMOS[c['s']].replace('-', '.'), t))
    m = [w for w in re.findall(r'[a-z0-9]+', plat(c['s'])) if w not in MOTS and len(w) > 2]
    return bool(m) and sum(w in t for w in m) >= max(1, len(m) - (0 if stricte else 1))

def associer(N, titre, variante='', details='', langue_sure=False):
    """Clé de la carte du classeur, ou None dès qu'il y a un doute."""
    t = plat(titre.replace('-', ' - ') if ' ' not in titre else titre); t = re.sub(r' - ', ' - ', t); v = plat(variante); d = plat(details)[:500]; tv = t + ' ' + v
    slug = ' ' not in titre
    if slug: t = plat(titre).replace('-', ' '); tv = t + ' ' + v
    # « Pokémon Ensemble » est un tampon de la carte 25/165, pas un lot
    sans = tv.replace('ensemble', '') if '25/165' in numeros(t) else tv
    if 'pikachu' not in t or REJET.search(sans) or REJET.search(d[:160]): return None
    if re.search(r'jumbo|geante|\bxxl\b', tv): return None
    base = t if not slug else plat(titre)
    L = []
    for n in numeros(base) + (numeros(t) if slug else []) or numeros(d[:300]):
        L += [c for c in N.get(n, []) if c not in L]
    if not L: L = par_nom(N, t)
    # Les rééditions des 30 ans et des Célébrations gardent le numéro de l'ancienne carte
    tr = re.search(r"\b30 ?(e|eme|ᵉ|ans|th|c)\b|\b30(e|th)", t + ' ' + d[:200])
    if tr:
        R = {'33/181': '30th-c-008', '58/102': '30th-c-014'}; n = next((x for x in numeros(base) + numeros(t) if x in R), None)
        if n: L = [c for l in N.values() for c in l if c['k'] == R[n]]
        elif any(c['k'].startswith('30th') for c in L): L = [c for c in L if c['k'].startswith('30th')]
        elif not any(c['k'].startswith('mep') for c in L): return None
    elif re.search('celebration|25 ?ans|25e', t): L = [c for c in L if 'lebration' in c['s'] or c['s'].startswith('Promo')]
    if not L: return None
    S = {c['s'] for c in L}
    if len(S) > 1:
        L = [c for c in L if meme_serie(c, t + ' ' + d)]
        if len({c['s'] for c in L}) != 1: return None
    # Langue : il faut une preuve de français
    hors = ETRANGER.search(re.sub(r"\b(de|es|en|id) (?!/)", ' ', tv) if not slug else re.sub(r'\b(de|es|en|id|it|th|us)\b', ' ', tv))
    fr = FRANCAIS.search(tv) or FRANCAIS.search(d) or langue_sure
    if hors and not FRANCAIS.search(tv): return None
    if not fr and not meme_serie(L[0], t): return None
    # Nom : Pikachu simple, ex, V, VMAX, Zekrom…
    def genre(x):
        x = plat(x).replace('-', ' ')
        return 'zek' if 'zekrom' in x else 'union' if 'union' in x else 'vmax' if 'vmax' in x else 'v' if re.search(r'\bv\b', x) else 'gx' if re.search(r'\bgx\b', x) else 'ex' if re.search(r'pikachu ex\b', x) else ''
    gt = genre(t); L = [c for c in L if genre(c['n']) == gt or (not gt and genre(c['n']) == 'ex' and False)]
    if not L: return None
    # Version
    def cherche(*m): return [c for c in L if any(x in c['k'] for x in m)]
    rev = re.search(r'reverse|\brev\b', tv); R = None
    go = any(c['k'].endswith('~tampongo') for c in L)
    if re.search(r'\b(winner|gagnant)\b', tv): R = cherche('~gagnant')
    elif re.search(r'\b(ensemble|together)\b|poke ?post', tv) and cherche('~ensemble'): R = [] if re.search(r'evoli', tv) else cherche('~ensemble')
    elif cherche('~20ans') and re.search(r'tampon|stamp|promo', tv) and not re.search('toys', tv):
        if not re.search(r'\b20 ?(ans|e|eme|th)\b', tv): return None
        R = cherche('~20ans')
    elif go and re.search(r'tampon|stamp', tv): R = cherche('~tampongo')
    elif re.search(r'tampon|stamp|staff|play ?!|calendrier|flocon|snow|toys|academie|journee|championnat|world champ|error|erreur|misprint|crimp', tv):
        if re.search(r'calendrier|flocon|snow', tv): R = cherche('flocon')
        elif re.search(r'championnat|world champ', tv): R = cherche('championnats')
        elif 'journee' in tv: R = cherche('journee')
        elif re.search(r'toys', tv): R = cherche('toysrus')
        elif re.search(r'play', tv): R = cherche('tamponplay')
        elif 'detective' in t: R = cherche('~stamp')
        else: return None
    elif re.search(r'cosmo', tv): R = cherche('holocosmos')
    elif re.search(r'cracked|crackle', tv): R = cherche('crackedice')
    elif re.search(r'water', tv): R = cherche('waterweb')
    elif rev:
        R = cherche('copain') if re.search(r'copain|ball', tv) else [c for c in L if re.search(r'~(r|reverse\w*)$', c['k'])]
        if len(R) > 1: return None
    elif re.search(r'\bcode\b', t): return None
    elif re.search(r'(1(ere|re|er|st)? ?ed|edition ?1\b|ed\.? ?1\b|\bed1\b)', tv): R = cherche('~e1')
    else:
        R = [c for c in L if '~' not in c['k'] or re.search(r'~(n|h|il|ligue|cinema|offre|1erfilm|championnatsdu|tamponplaypoke)$', c['k'])]
        P = [c for c in R if c.get('pv') == 1 or re.search('~[nh]$', c['k'])]; R = P or R
        holo = re.search(r'\bholo', tv if any(c['k'].endswith('~h') for c in R) else t)
        if len(R) > 1:
            R = [c for c in R if c['k'].endswith('~h')] if holo else [c for c in R if c['k'].endswith('~n')]
        # « Holo » sur une carte qui n'existe qu'en normale ou en reverse : version incertaine
        elif holo and R and R[0]['k'].endswith('~n') and len(L) > 1: return None
    return R[0]['k'] if R and len(R) == 1 else None

# ---------- Lire une boutique ----------
CORRIGE = {}  # adresse → carte : versions vérifiées à l'œil sur la photo quand le titre ne les précise pas
class Boutique:
    def __init__(s, f, N): s.f, s.N, s.b, s.t0, s.o, s.d, s.brut, s.fr = f, N, 'https://' + f['d'], time.time(), {}, [], [], bool(f.get('fr'))
    def fini(s): return time.time() - s.t0 > DUREE
    def ok(s, u): return s.rb.can_fetch(AGENT, u)
    def lit(s, u):
        time.sleep(PAUSE); return lire(u)[0]
    def ajoute(s, k, prix, et, u, stock):
        k = CORRIGE.get(u, k)
        if not k or not prix or not .02 <= prix <= 20000: return
        x = [round(prix, 2), et, u, 1 if stock else 0]; L = s.o.setdefault(k, [])
        if x not in L: L.append(x)
    def date(s, j):
        if j and re.match(r'20\d\d-\d\d-\d\d', j) and j[:10] <= JOUR: s.d.append(j[:10])
    def lance(s):
        h, f = lire(s.b + '/'); s.b = '/'.join(f.split('/')[:3])
        s.rb = urllib.robotparser.RobotFileParser()
        try: r = lire(s.b + '/robots.txt')[0]
        except urllib.error.HTTPError as e:
            if e.code in (401, 403, 429): raise PermissionError('robots.txt refusé')
            r = ''
        s.robots = r; s.rb.parse(r.splitlines())
        if not s.ok(s.b + '/'): raise PermissionError('robots.txt')
        m = re.search(r'og:site_name"[^>]*content="([^"]+)', h)
        s.nom = s.f.get('n') or html.unescape(m[1]).strip()[:40] if m or s.f.get('n') else s.f['d'].replace('www.', '')
        if ('cdn.shopify' in h or '/cdn/shop' in h) and s.ok(s.b + '/products.json'):
            s.euros(h)
            try: s.shopify(); return s
            except (urllib.error.HTTPError, ValueError) as e:
                if getattr(e, 'code', 0) in (401, 403, 429): raise
        elif 'woocommerce' in h.lower() and s.ok(s.b + '/wp-json/wc/store/v1/products'):
            try: s.woo(); return s
            except (urllib.error.HTTPError, ValueError) as e:
                if getattr(e, 'code', 0) in (401, 403, 429): raise
        s.o = {}; s.plan(); return s
    def euros(s, h):
        m = re.search(r'Shopify\.currency\s*=\s*\{"active":"(\w+)|priceCurrency"\s*:\s*"(\w+)|currency_code"\s*:\s*"(\w+)', h)
        if m and (m[1] or m[2] or m[3]) != 'EUR': raise ValueError('prix hors euros')
    def shopify(s):
        for p in range(1, 41):
            P = json.loads(s.lit(f'{s.b}/products.json?limit=250&page={p}'))['products']
            for x in P:
                s.date(x.get('published_at')); s.date(x.get('created_at'))
                if not re.search('(?i)pikachu', x['title']): continue
                d = texte(x.get('body_html') or '')
                for w in x['variants']:
                    v = '' if w['title'] == 'Default Title' else w['title']; s.brut.append([x['id'], w['price'], w['available']])
                    s.ajoute(associer(s.N, x['title'], v, d, s.fr), float(w['price']), etat(v, x['title'], d[:400]), s.b + '/products/' + x['handle'], w['available'])
            if len(P) < 250 or s.fini(): return
    def woo(s):
        for p in range(1, 16):
            P = json.loads(s.lit(f'{s.b}/wp-json/wc/store/v1/products?search=pikachu&per_page=100&page={p}'))
            for x in P:
                if x['prices'].get('currency_code', 'EUR') != 'EUR': continue
                t = html.unescape(texte(x['name'])); A = {a['name']: [y['name'] for y in a.get('terms', [])] for a in x.get('attributes', [])}
                a = ', '.join(n + ' : ' + '/'.join(y) for n, y in A.items()); d = a + '. ' + texte(x.get('short_description') or '') + ' ' + texte(x.get('description') or '')[:400]
                pr = int(x['prices']['price'] or 0) / 10 ** x['prices']['currency_minor_unit']; s.brut.append([x['id'], pr, x['is_in_stock']])
                k = associer(s.N, t, '', d, s.fr); ka = k or ('~' if any(len(y) > 1 for y in A.values()) and associer(s.N, t, 'reverse', d, s.fr) else None)
                if not ka or s.fini(): continue
                if x.get('type') == 'variable' or not pr: s.fiche(x['permalink'], t, d)
                else: s.ajoute(k, pr, etat(a, t, d), x['permalink'], x['is_in_stock'])
            if len(P) < 100 or s.fini(): break
        try: s.date(json.loads(s.lit(f'{s.b}/wp-json/wp/v2/product?per_page=1&orderby=modified'))[0]['modified'])
        except Exception: pass
    def fiche(s, u, titre=None, d=''):
        if not s.ok(u): return
        try: h = s.lit(u)
        except Exception: return
        T = texte(h)
        if re.search(r"n'est (pas|plus) (commercialis|vendu)", T.replace('’', "'")): return
        titre = titre or html.unescape(texte((re.search(r'(?s)<h1[^>]*>(.*?)</h1>', h) or re.search(r'(?s)<title[^>]*>(.*?)</title>', h) or ['', ''])[1]))
        if re.search(r'priceCurrency"\s*:\s*"(?!EUR)', h): return
        if 'reverse' in u.lower() and 'reverse' not in titre.lower(): titre += ' reverse'
        s.date((re.search(r'"dateModified"\s*:\s*"([^"]+)', h) or ['', ''])[1])
        v = re.search(r'data-product_variations="([^"]+)"', h)
        if v and v[1] not in ('false', '[]'):
            for x in json.loads(html.unescape(v[1])):
                a = ' '.join(str(y).replace('-', ' ') for y in x['attributes'].values()); s.brut.append([u, a, x['display_price'], x['is_in_stock']])
                e = next((str(y).replace('-', ' ') for n, y in x['attributes'].items() if re.search('etat|condition', n)), '')
                e = {'ex': 'excellent', 'mt': 'mint', 'gd': 'good', 'po': 'poor'}.get(e, e)
                s.ajoute(associer(s.N, titre, a, d, s.fr), float(x['display_price'] or 0), etat(e, a), u, x['is_in_stock'])
            return
        # La zone du produit seulement : le reste de la page parle d'autres cartes
        i = T.find(titre[:40]) if titre else -1; i = T.find(titre[:40], i + 30) if i >= 0 and T.find(titre[:40], i + 30) > 0 else i
        z = T[max(i, 0):max(i, 0) + 900]
        p = re.search(r'"price"\s*:\s*"?([\d.]+)', h) or re.search(r'itemprop="price"[^>]*content="([\d.]+)', h) or re.search(r'product:price:amount"[^>]*content="([\d.,]+)', h)
        if not p: return
        prix = float(p[1].replace(',', '.')); dispo = re.search(r'schema\.org/(\w+)', ' '.join(re.findall(r'"availability"\s*:\s*"([^"]+)|itemprop="availability"[^>]*(?:href|content)="([^"]+)', h)[0]) if re.search('availability', h) and re.findall(r'"availability"\s*:\s*"([^"]+)|itemprop="availability"[^>]*(?:href|content)="([^"]+)', h) else '')
        stock = dispo[1] in ('InStock', 'LimitedAvailability', 'InStoreOnly') if dispo else not re.search(r'(?i)rupture|épuisé', z)
        s.brut.append([u, prix, stock]); m = re.search(r'(?i)langue[^.]{0,20}(fran[cç]ais|anglais|japonais)', z)
        s.ajoute(associer(s.N, titre, m[1] if m else '', z, s.fr), prix, etat((re.search(r'(?i)état\s*:?\s*([\w /+-]{2,30})', z) or ['', ''])[1], titre, z[:500]), u, stock)
    def plan(s):
        q = re.findall(r'(?im)^sitemap:\s*(\S+)', s.robots) or [s.b + '/sitemap.xml', s.b + '/wp-sitemap.xml', s.b + '/sitemap_index.xml']; vus = set(); U = {}; lus = 0
        while q and len(vus) < 40 and time.time() - s.t0 < 120:
            x = q.pop(0)
            if x in vus: continue
            vus.add(x)
            try: m = s.lit(x)
            except Exception: continue
            lus += 1
            for bloc in re.findall(r'(?s)<(?:url|sitemap)>(.*?)</(?:url|sitemap)>', m):
                l = re.search(r'<loc>\s*(?:<!\[CDATA\[)?([^<\]\s]+)', bloc); j = re.search(r'<lastmod>\s*([^<\s]+)', bloc)
                if not l: continue
                l = html.unescape(l[1]); s.date(j[1] if j else '')
                if '.xml' in l.split('?')[0]: q.append(l)
                elif re.search('(?i)pikachu', l) and not re.search(r'\.(jpg|jpeg|png|webp)$', l): U[l] = 1
        if not lus: raise OSError('plan du site illisible')
        for u in sorted(U):
            n = re.sub(r'\.html?$', '', unquote(u).rstrip('/').split('/')[-1]); n = re.sub(r'^\d{3,7}-(?=\D)', '', n)
            if s.fini(): break
            if any(associer(s.N, n, v, 'francais', True) for v in ('', 'reverse')) and not re.search(r'-(jp|en|us|kr|cn)(-|$)', n): s.fiche(u)

def relever(f, N):
    s = Boutique(f, N)
    try: s.lance(); s.sec = round(time.time() - s.t0)
    except Exception as e: return f, None, f'{type(e).__name__} {getattr(e, "code", "") or e}'[:80]
    return f, s, ''

# ---------- Choisir le prix d'une carte ----------
ORDRE = ['NM', 'EX', 'GD', 'LP', 'PL', 'PO']
def trier(L):
    """Une annonce par boutique et par état, sans prix factices ni prix absurdes."""
    G = {}; m = statistics.median([o[1] for o in L])
    for o in L:
        if not o[5] and (o[1] <= .1 or o[1] <= 1 and m > 5): continue  # épuisé à 0,10 € : prix factice
        k = (o[0], o[2]); a = G.get(k)
        if not a or (-o[5], o[1]) < (-a[5], a[1]): G[k] = o
    L = list(G.values()); P = [o[1] for o in L if o[2] in ('', 'NM', 'EX')]
    if len({o[0] for o in L}) > 2 and P:
        m = statistics.median(P); L = [o for o in L if m / 8 <= o[1] <= m * 4]
    return L
def resume(L):
    """L : [boutique, prix, état, jour, url, stock]. Prix du milieu dans le meilleur état relevé."""
    par = {}
    for o in L: par.setdefault(o[2] or 'NM', []).append(o)
    e = next(x for x in ORDRE if x in par); G = par[e]; S = [o for o in G if o[5]]; G = S if len(S) > 1 else G
    P = sorted(min(o[1] for o in G if o[0] == n) for n in {o[0] for o in G}); M = P[1:-1] if len(P) > 4 else P
    r = {'e': e, 'p': round(statistics.median(P), 2), 'n': len(P)}
    if M[-1] > 2.5 * M[0]: r['x'] = 1
    return r

def principal():
    N = classeur()
    with open(os.path.join(ICI, 'liste.json'), encoding='utf8') as f: L = json.load(f)
    try:
        with open(os.path.join(SITE, 'boutiques.json'), encoding='utf8') as f: avant = json.load(f)
    except (OSError, ValueError): avant = {'cartes': {}}
    anc = {}
    for k, c in avant['cartes'].items():
        for o in c['l']: anc.setdefault(o[0], []).append((k, o))
    # Les boutiques sans carte du classeur ne sont relues qu'une fois par semaine
    tout = '--tout' in sys.argv or date.today().weekday() == 6
    seul = next((a[7:].split(',') for a in sys.argv if a.startswith('--seul=')), None)
    F = [f for f in L['boutiques'] if (f['d'] in seul if seul else tout or f.get('c', 1))]; cartes = {}; garde = []; retire = []
    CORRIGE.update(L.get('corrige', {}))
    def reprend(f):  # boutique non relue : ses derniers prix restent, un mois au plus
        for k, o in anc.get(f.get('n'), []):
            if o[3] >= LIMITE: verse(f['n'], k, o[1:])
    def verse(nom, k, o): cartes.setdefault(k, []).append([nom, *o])
    with ThreadPoolExecutor(20) as p: R = list(p.map(lambda f: relever(f, N), F))
    # Coupure de réseau : une seconde chance, une minute plus tard
    if any(not s and re.match('URLError|Remote|OSError|Timeout|timeout', err) for _, s, err in R):
        time.sleep(60)
        with ThreadPoolExecutor(20) as p: R = list(p.map(lambda x: x if x[1] or not re.match('URLError|Remote|OSError|Timeout|timeout', x[2]) else relever(x[0], N), R))
    for f, s, err in R:
        if s:
            emp = hashlib.sha1(json.dumps(sorted(map(str, s.brut))).encode()).hexdigest()[:12]
            f['n'] = s.nom; f['vu'] = JOUR; mieux = max(s.d, default='')
            # La date du dernier produit ne dit pas tout : au premier passage on laisse un mois à la boutique pour bouger
            if f.get('emp') != emp and (f.get('emp') or mieux >= SURSIS): mieux = JOUR
            f['emp'] = emp; f['maj'] = max(mieux, f.get('maj', '')) or JOUR; f['c'] = len(s.o); f.pop('err', None)
        else: f['err'] = err; f.setdefault('vu', JOUR); f.setdefault('maj', f['vu'])
        morte = 'injoignable' if f['vu'] < LIMITE else 'plus mise à jour' if f['maj'] < LIMITE else ''
        print(f"{f['d']:34} {f.get('c', '-')!s:>4} cartes  maj {f['maj']}  {err or str(s.sec) + ' s'} {('RETIRÉE : ' + morte) if morte else ''}")
        if morte: retire.append({'d': f['d'], 'quand': JOUR, 'pourquoi': morte}); continue
        garde.append(f)
        if s:
            for k, os_ in s.o.items():
                for pr, et, u, st in os_: verse(s.nom, k, [pr, et, JOUR, u, st])
        else: reprend(f)
    lus = {f['d'] for f, _, _ in R}
    for f in L['boutiques']:
        if f['d'] not in lus: garde.append(f); reprend(f)
    if sum(1 for _, s, _ in R if s) < len(R) / 3: sys.exit('Trop de boutiques muettes : problème de réseau, rien n\'est modifié.')
    L['boutiques'] = sorted(garde, key=lambda f: f['d']); L['retirees'] = L.get('retirees', []) + retire
    C = {}
    for k in sorted(cartes):
        l = trier(cartes[k])
        if not l: continue
        l = sorted(l, key=lambda o: (-o[5], ORDRE.index(o[2] or 'NM'), o[1])); C[k] = {**resume(l), 'l': l[:12]}
    ecrire(os.path.join(SITE, 'boutiques.json'), {'maj': JOUR, 'boutiques': len({o[0] for c in C.values() for o in c['l']}), 'cartes': C}, 'cartes')
    ecrire(os.path.join(ICI, 'liste.json'), L, 'boutiques')
    print(len(C), 'cartes avec un prix,', len(garde), 'boutiques suivies,', len(retire), 'retirées')

def ecrire(chemin, d, gros):
    j = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':')); X = d[gros]
    corps = '[\n' + ',\n'.join(map(j, X)) + '\n]' if isinstance(X, list) else '{\n' + ',\n'.join(j(k) + ':' + j(v) for k, v in X.items()) + '\n}'
    t = '{' + ',\n'.join(j(k) + ':' + (corps if k == gros else j(v)) for k, v in d.items()) + '}\n'; json.loads(t)
    with open(chemin + '.tmp', 'w', encoding='utf8') as f: f.write(t)
    os.replace(chemin + '.tmp', chemin)

if __name__ == '__main__': principal()
