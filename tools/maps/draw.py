"""Draws the paper maps: python3 tools/maps/draw.py [id ...] [country] [city]   (nothing: every place, 2 minutes)
Real shapes from OpenStreetMap, smoothed and stacked like the recap's paper. Writes assets/maps/<id>.svg. The gyms, cities and
numbers aren't in the picture: the page puts them on top (tools/site/papermap.mjs), so they stay readable on a phone."""
import json, os, subprocess, sys, zlib
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, distance_transform_edt as D, binary_dilation as dil, label
from skimage.segmentation import watershed
from skimage.measure import find_contours, approximate_polygon
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from mvt import layers
ROOT, CACHE, W, H = os.path.join(HERE, '../..'), os.path.expanduser('~/Library/Caches/climbpals-maps'), 1400, 900
G = lambda a, s: gaussian_filter(a.astype(np.float32), s)
TOWN = {'residential', 'commercial', 'industrial', 'retail'}
WANT = {'earth': lambda t: True, 'water': lambda t: t.get('kind') != 'ocean', 'landuse': lambda t: t.get('kind') in TOWN,
        'roads': lambda t: t.get('kind') == 'highway', 'boundaries': lambda t: t.get('kind') in ('country', 'unrecognized_country')}
# Land without a gym that still belongs to the country: a point on each (longitude, latitude).
ALSO = json.load(open(os.path.join(HERE, 'islands.json')))

def raster(p):
    im = {k: Image.new('L', (W, H)) for k in ('earth', 'water', 'river', 'town', 'road', 'border')}; dr = {k: ImageDraw.Draw(v) for k, v in im.items()}
    size = 512 * 2 ** p['zoom']
    for z, tx, y, x in p['tiles']:
        f = f'{CACHE}/{z}-{tx}-{y}.mvt'; b = open(f, 'rb').read() if os.path.exists(f) else b''
        if not b: continue
        s = size / 2 ** z; ox, oy = x * s - p['cx'] * size + W / 2, y * s - p['cy'] * size + H / 2
        for name, (ext, feats) in layers(b, WANT).items():
            for t, tags, parts in feats:
                to = [[(ox + a * s / ext, oy + c * s / ext) for a, c in r] for r in parts]
                if t == 3:
                    k = {'landuse': 'town'}.get(name, name)
                    if k not in im: continue
                    hole = [sum(a[0] * c[1] - c[0] * a[1] for a, c in zip(r, r[1:] + r[:1])) < 0 for r in parts]
                    if not any(hole):
                        for r in to:
                            if len(r) > 2: dr[k].polygon(r, fill=255)
                    else:
                        m = Image.new('L', (W, H)); d = ImageDraw.Draw(m)
                        for r, h in zip(to, hole):
                            if len(r) > 2: d.polygon(r, fill=0 if h else 255)
                        im[k].paste(255, (0, 0), m)
                elif t == 2:
                    k, w = {'water': ('river', 9), 'roads': ('road', 3), 'boundaries': ('border', 2)}.get(name, (None, 0))
                    if not k or (k == 'river' and tags.get('kind') != 'river'): continue
                    for r in to: dr[k].line(r, fill=255, width=w, joint='curve')
    return {k: np.asarray(v) > 127 for k, v in im.items()}

def path(f, lev, area=260, tol=1.1):
    p = np.pad(np.pad(f, 24, mode='edge'), 1, constant_values=-1e6); d = ''
    for c in find_contours(p, lev):
        c = c[:, ::-1] - 25
        if abs(np.sum(c[:-1, 0] * c[1:, 1] - c[1:, 0] * c[:-1, 1])) / 2 < area: continue
        q = approximate_polygon(c, tol)[:-1]
        if len(q) < 4: continue
        e = []   # split long straight edges, or the curve through their middles rounds the whole map into an oval
        for u, v in zip(q, np.roll(q, -1, 0)):
            n = max(1, int(np.hypot(*(v - u)) // 60)); e += [u + (v - u) * t / n for t in range(n)]
        q = np.array(e); m = np.rint((q + np.roll(q, -1, 0)) / 2).astype(int); q = np.rint(q).astype(int); at = m[-1]; d += f'M{at[0]} {at[1]}q'
        d += ' '.join(' '.join(map(str, (*(q[i] - m[i - 1]), *(m[i] - m[i - 1])))) for i in range(len(q))).replace(' -', '-') + 'z'
    return d

def draw(p):
    kind, r = p['kind'], raster(p); P = np.array(p['pts'], float).reshape(-1, 2); ix = P.astype(int)
    water = ~r['earth'] | r['water']
    if kind == 'city': water |= r['river'] & dil(r['water'], iterations=4)
    if kind != 'world':   # ponds look like dirt on the paper
        lab, n = label(water); water = (np.bincount(lab.ravel()) >= 800)[lab] & water
    land = G(~water, {'city': 7, 'country': 6, 'world': 4}[kind]); L = land > .5; out = []
    step = {'city': 13, 'country': 11, 'world': 7}[kind]; add = lambda f, l, col, area=260: out.append((path(f, l, area), col))
    if not L.all():
        dw = D(~L)
        for n, col in zip((3, 2, 1), ('#0D1D33', '#112845', '#17375F')): add(G(-dw, 3 if kind == 'world' else 5), -n * step, col)
    add(land, .5, {'country': '#143154', 'world': '#1D4A7C', 'city': '#24598F'}[kind], 120)
    if kind == 'country':
        # Which land is this country's? The gyms say so: the country spreads out from its own gyms, the neighbours from theirs,
        # and they meet at the border, also where the border line has a gap.
        far = D(~r['border']); lab, n = label(L & (far > 5)); size = 512 * 2 ** p['zoom']
        def spot(lng, lat): s = np.sin(np.radians(lat)); return [((lng + 180) / 360 - p['cx']) * size + W / 2, (.5 - np.log((1 + s) / (1 - s)) / (4 * np.pi) - p['cy']) * size + H / 2]
        seeds = lambda l: np.array([q for q in l if 0 <= q[0] < W and 0 <= q[1] < H], float).reshape(-1, 2).astype(int)
        A, B = seeds([*p['pts'], *(spot(*q) for q in ALSO.get(p['cc'], []))]), seeds([*p['other'], *(spot(*q) for c, l in ALSO.items() if c != p['cc'] for q in l)])
        c, o = (np.bincount(lab[q[:, 1], q[:, 0]], minlength=n + 1) if len(q) else np.zeros(n + 1, int) for q in (A, B))
        mark = np.zeros((H, W), int); pure = lambda i: 1 if c[i] and o[i] <= .03 * c[i] else 2 if o[i] and c[i] <= .03 * o[i] else 0
        for i in range(1, n + 1):
            if pure(i): mark[lab == i] = pure(i)
        for q, v in ((B, 2), (A, 1)):
            for x, y in q:
                if lab[y, x] and not pure(lab[y, x]): mark[max(0, y - 1):y + 2, max(0, x - 1):x + 2] = v
        # Land without gyms: next to a border it's a neighbour; an island goes with the nearest land that's known.
        by = set(np.unique(lab[far < 9])); empty = [i for i in range(1, n + 1) if not c[i] and not o[i]]
        for i in empty:
            if i in by: mark[lab == i] = 2
        if (mark == 1).any():
            near = mark[tuple(D(mark == 0, return_distances=False, return_indices=True))]
            for i in empty:
                if i not in by: mark[lab == i] = np.bincount(near[lab == i]).argmax()
            mine = watershed(-np.minimum(far, 60), mark, mask=L) == 1
            add(G(mine, 3), .5, '#24598F', 200)
    roads = ''
    if kind == 'city':
        dens = np.zeros((H, W)); np.add.at(dens, (ix[:, 1], ix[:, 0]), 1); g = np.sqrt(G(dens, 62)); g /= g.max(); t = G(r['town'], 26); g = .72 * g + .28 * t / max(t.max(), .01); g /= g.max()
        spot = np.ones((H, W), bool); spot[ix[:, 1], ix[:, 0]] = False; core = ((g > .6) | (D(spot) < 26)) & L
        away, inside, cols = D(~core) - D(core), D(L), ('#2B68AA', '#3577BC', '#4287CD', '#5599DE', '#6FAEEB')
        for k, col in enumerate(cols):
            add(G(np.minimum((len(cols) - 1 - k) * step - away, inside - (k + 1) * step * .35), 5), 0, col, 420)
        roads = path(np.where(L, G(r['road'], 1.8), 0), .3, 300, 1.0)
    a, b = {'city': (5, 3), 'country': (4, 2), 'world': (3, 2)}[kind]; out = [o for o in out if o[0]]
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}"><defs>' + ''.join(f'<path id="p{n}" d="{d}" fill-rule="evenodd"/>' for n, (d, _) in enumerate(out)) + f'</defs><rect width="{W}" height="{H}" fill="#0A1524"/>'
    svg += ''.join(f'<use href="#p{n}" y="{a}" fill-opacity=".16"/><use href="#p{n}" y="{b}" fill-opacity=".22"/><use href="#p{n}" fill="{col}"/>' for n, (_, col) in enumerate(out))
    if roads: svg += f'<path d="{roads}" fill="#0A1220" fill-opacity=".2" fill-rule="evenodd"/>'
    f = os.path.join(ROOT, 'assets/maps', p['id'] + '.svg'); os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'w').write(svg + '</svg>')
    return p['id'], len(svg), len(zlib.compress(svg.encode()))

if __name__ == '__main__':
    todo = json.loads(subprocess.check_output(['node', os.path.join(HERE, 'places.mjs')])); ask = set(sys.argv[1:]); todo = [p for p in todo if not ask or p['id'] in ask or p['kind'] in ask]; done = []
    with Pool(4) as pool:
        for r in pool.imap_unordered(draw, todo): done.append(r)
    print(len(done), 'maps,', round(sum(d[1] for d in done) / 1e6, 1), 'MB, sent as', round(sum(d[2] for d in done) / 1e6, 1), 'MB; biggest', sorted(done, key=lambda d: -d[1])[:4])
