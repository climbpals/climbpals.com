#!/usr/bin/env python3
"""Counts for /climbing-gym-map/: which cities and countries have the most climbing gyms. Writes tools/site/data/world.json.
Run again once a year, or after the gym list changes:  python3 tools/world.py
How it counts: one entry a place (doubles and walls without a name of their own are left out); a city is a circle of 15 km
placed where it holds the most gyms, the same for every city, so city limits don't decide the order. People: World Bank."""
import collections, datetime, json, math, pathlib, re, urllib.request
HERE = pathlib.Path(__file__).parent; rows = json.loads((HERE / 'site/data/gyms.json').read_text())
G = [x for x in rows if x[5] or x[6]]; R = 15
def km(a, b):
    p = math.pi / 180; h = math.sin((b[5] - a[5]) * p / 2) ** 2 + math.cos(a[5] * p) * math.cos(b[5] * p) * math.sin((b[6] - a[6]) * p / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))
cell = lambda x: (int(x[5] // .5), int(x[6] // .5))
def index(l):
    g = collections.defaultdict(list)
    for x in l: g[cell(x)].append(x)
    return g
def near(g, x, r): a, b = cell(x); return [y for i in (-1, 0, 1) for j in (-2, -1, 0, 1, 2) for y in g.get((a + i, b + j), []) if km(x, y) <= r]
NONAME = re.compile(r"^(mur d'escalade|salle de bloc|salle d'escalade|climbing wall|climbing gym|kletterwand|boulderwand|roc[oó]dromo|palestra di roccia|boulderhalle|kletterhalle|escalade|bouldering|climbing|climbing cent(re|er))( .*(complexe|bloc\)).*)?$", re.I)
key = lambda s: re.sub(r'\W+', '', s.lower())
kept, g = [], collections.defaultdict(list)
for x in sorted(G, key=lambda x: (not x[8], -len(x[0]))):
    if NONAME.match(x[0].strip()): continue
    k = key(x[0])
    if any(km(x, y) < .05 or k == key(y[0]) or (km(x, y) < .3 and (k in key(y[0]) or key(y[0]) in k)) for y in near(g, x, 1.5)): continue
    kept.append(x); g[cell(x)].append(x)
NAME = {'Valby': 'Copenhagen', 'Cambridge': 'Boston'}
cities, used = [], []
for n, i in sorted(((len(near(g, x, R)), i) for i, x in enumerate(kept)), reverse=True):
    x = kept[i]
    if any(km(x, u) < 2 * R for u in used): continue
    used.append(x); inside = near(g, x, R); name = collections.Counter(y[2] for y in inside if y[2]).most_common(1)[0][0]
    cities.append({'name': NAME.get(name, name), 'country': x[3], 'cc': x[4], 'n': n, 'lat': x[5], 'lng': x[6], 'at': [[round(y[5], 4), round(y[6], 4)] for y in inside]})
    if len(cities) >= 60: break
people = {}
for e in json.load(urllib.request.urlopen('https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?format=json&date=%d:%d&per_page=900' % (datetime.date.today().year - 3, datetime.date.today().year), timeout=40))[1]:
    c = e['country']['id']
    if e['value'] and (c not in people or e['date'] > people[c][1]): people[c] = (e['value'], e['date'])
count = collections.Counter((x[3], x[4]) for x in kept + [x for x in rows if not (x[5] or x[6])])
countries = [{'name': k, 'cc': c, 'n': n, 'people': people.get(c.upper(), [None])[0]} for (k, c), n in count.most_common()]
out = {'made': str(datetime.date.today()), 'total': sum(count.values()), 'people_year': max(p[1] for p in people.values()), 'cities': cities, 'countries': countries}
(HERE / 'site/data/world.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
print(out['total'], len(countries), [(c['name'], c['n']) for c in cities[:20]])
