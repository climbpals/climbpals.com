# Reads the pieces fetch.mjs downloaded (Mapbox vector tiles), only the layers asked for.
def fields(b, o=0, end=None):
    end = len(b) if end is None else end
    while o < end:
        k = s = 0
        while True:
            c = b[o]; o += 1; k |= (c & 127) << s; s += 7
            if c < 128: break
        f, w = k >> 3, k & 7
        if w == 0:
            v = s = 0
            while True:
                c = b[o]; o += 1; v |= (c & 127) << s; s += 7
                if c < 128: break
            yield f, v
        elif w == 2:
            n = s = 0
            while True:
                c = b[o]; o += 1; n |= (c & 127) << s; s += 7
                if c < 128: break
            yield f, b[o:o + n]; o += n
        elif w == 1: yield f, b[o:o + 8]; o += 8
        elif w == 5: yield f, b[o:o + 4]; o += 4
def ints(b):
    out = []; v = s = 0
    for c in b:
        v |= (c & 127) << s; s += 7
        if c < 128: out.append(v); v = s = 0
    return out
def value(b):
    for f, v in fields(b):
        if f == 1: return v.decode()
        if f == 4 or f == 5: return v
        if f == 6: return (v >> 1) ^ -(v & 1)
        if f == 7: return bool(v)
def shape(b):
    g = ints(b); i = x = y = 0; parts = []
    while i < len(g):
        c, n = g[i] & 7, g[i] >> 3; i += 1
        if c == 7: continue
        for _ in range(n):
            x += (g[i] >> 1) ^ -(g[i] & 1); y += (g[i + 1] >> 1) ^ -(g[i + 1] & 1); i += 2
            if c == 1: parts.append([])
            parts[-1].append((x, y))
    return parts
def layers(b, want):
    """name -> (extent, [(type 1 point 2 line 3 polygon, tags, parts)]); want: name -> test(tags)."""
    out = {}
    for f, l in fields(b):
        if f != 3: continue
        name = next(v for k, v in fields(l) if k == 1).decode()
        if name not in want: continue
        keys, vals, feats, ext = [], [], [], 4096
        for k, v in fields(l):
            if k == 3: keys.append(v.decode())
            elif k == 4: vals.append(v)
            elif k == 5: ext = v
            elif k == 2: feats.append(v)
        got = []
        for q in feats:
            t = g = None; tg = []
            for k, v in fields(q):
                if k == 2: tg = ints(v)
                elif k == 3: t = v
                elif k == 4: g = v
            tags = {keys[a]: value(vals[c]) for a, c in zip(tg[::2], tg[1::2])}
            if g is not None and want[name](tags): got.append((t, tags, g))
        out[name] = (ext, [(t, tags, shape(g)) for t, tags, g in got])
    return out
