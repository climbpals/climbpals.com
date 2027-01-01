// A gym in 3D that turns under your finger. Plain WebGL, no library. The dashboard uses it as it is; the app shows this same
// file in a web view (scripts/gym3d-app.mjs makes app/src/components/gym3dPage.ts from it), so change it only here.
const R = Math.PI / 180, STONE = { black: '#1B1B1F', white: '#FFFFFF', grey: '#8E8E93', red: '#E5484D', orange: '#F08A3C', yellow: '#F5D131', green: '#3DBE72', mint: '#7FE0C3', blue: '#3E8BF0', purple: '#A271F5', pink: '#F07BB4', brown: '#8A5A3C' };
const rand = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const seed = (t) => { let n = 7; for (const c of t) n = (n * 31 + c.charCodeAt(0)) % 2147483000; return n + 1; };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const num = (v, or, lo, hi) => (Number.isFinite(+v) && v != null ? Math.min(hi, Math.max(lo, +v)) : or);

/** How a wall stands: what the gym says, else a guess from its climbs. `i` of `all`: its place in the row. */
export function stand(w, i, all) {
  const s = w.shape ?? {}, n = w.climbs.length, rope = n > 0 && w.climbs.filter((c) => c.kind === 'route').length * 2 > n, few = {};
  w.climbs.forEach((c) => { if (c.style) few[c.style] = (few[c.style] ?? 0) + 1; });
  const most = Object.keys(few).sort((a, b) => few[b] - few[a])[0];
  return { rope, w: num(s.w, Math.min(18, Math.max(5, n * (rope ? 1.1 : .9))), 1, 40), h: num(s.h, rope ? 12 : 4.5, 1, 40), a: num(s.a, most === 'overhang' ? 28 : most === 'slab' ? -8 : 5, -30, 70),
    t: w.place === 'island' ? num(s.t, 0, -120, 120) : i ? num(s.t, Math.min(45, 180 / Math.max(1, all - 1)), -120, 120) : 0, vols: Array.isArray(s.vols) ? s.vols : [] };
}
/** A line up the wall for a climb nobody placed: its lane, its colour. The same climb always gets the same line. */
function line(c, j, n, s) {
  const rn = rand(seed(String(c.id))), lane = s.w / n, steps = Math.max(2, Math.round((s.h - .9) / (s.rope ? .85 : .52))), drift = (rn() - .5) * .5, out = [];
  let u = lane * (j + .5) + (rn() - .5) * .4;
  for (let q = 0; q <= steps; q++) { u += drift + (rn() - .5) * .75; u += (lane * (j + .5) - u) * .16; u = Math.min(s.w - .3, Math.max(.3, Math.min(lane * (j + .85), Math.max(lane * (j + .15), u)))); const g = q === 0 || q === steps ? .2 : .1 + rn() * .13; out.push([u / s.w, (.75 + (s.h - 1.15) * q / steps) / s.h, g * 1.25, g * .85, rn() * 3]); }
  return out;
}
/** How far each side of an island turns from the one before, so that sides of these widths close. */
function ring(ws) {
  const m = Math.max(...ws), all = ws.reduce((a, w) => a + w, 0), n = ws.length;
  if (n < 3 || m >= all - m - .01) return ws.map(() => 2 * Math.PI / n);
  const as = (w, q) => Math.asin(Math.min(1, w / 2 / q)), sum = (q) => ws.reduce((a, w) => a + as(w, q), 0), wide = sum(m / 2) < Math.PI;   // the corners lie on one circle; `wide`: its middle is outside them
  let lo = m / 2, hi = all * 50; const off = wide ? (q) => 2 * as(m, q) - sum(q) : (q) => sum(q) - Math.PI;
  for (let k = 0; k < 60; k++) { const q = (lo + hi) / 2; off(q) > 0 ? lo = q : hi = q; }
  const big = ws.indexOf(m), half = ws.map((w, i) => (wide && i === big ? Math.PI - as(w, lo) : as(w, lo)));
  return ws.map((_, i) => half[i] + half[(i + n - 1) % n]);
}
// a stone: 20 faces, or each cut once when there aren't too many
const G = (1 + Math.sqrt(5)) / 2, IV = [[-1, G, 0], [1, G, 0], [-1, -G, 0], [1, -G, 0], [0, -1, G], [0, 1, G], [0, -1, -G], [0, 1, -G], [G, 0, -1], [G, 0, 1], [-G, 0, -1], [-G, 0, 1]].map(unit);
const ROUGH = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]].map((f) => f.map((i) => IV[i]));
const mid = (a, b) => unit([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
const FINE = ROUGH.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [x, b, y], [z, y, c], [x, y, z]]; });

/**
 * Draws `walls` ([{ id, name, place, shape, climbs: [{ id, kind, color, style, holds }] }]) into `box`.
 * onWall(i or -1) and onClimb(j or -1): what was tapped. onMove(wall, climb, holds): dragged, when `edit` is on.
 */
export function gym3d(box, { bg = '#141416', onWall, onClimb, onMove, onFail } = {}) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, cv = document.createElement('canvas'), tagBox = document.createElement('div');
  cv.tabIndex = 0; cv.setAttribute('role', 'img'); tagBox.className = 'g3tags'; box.classList.add('g3'); box.append(cv, tagBox);
  const gl = cv.getContext('webgl', { antialias: true });
  if (!gl) { box.classList.add('none'); onFail?.(); return null; }
  let walls = [], pick = -1, climb = -1, edit = false, out = [], n = 0, spots = [], tops = [], size = 20, tall = 4, room = 20, M = new Float32Array(16), cam = { y: .3, p: .38, d: 30, t: [0, 2, 0] }, eye = [0, 0, 0], raf = 0, fly = 0, tags = [], U = {}, dead = false;
  const bright = hex(bg).reduce((a, v) => a + v, 0) > 1.5;

  function start() {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pg = gl.createProgram();
    gl.attachShader(pg, sh(gl.VERTEX_SHADER, 'attribute vec3 p,n,c;attribute vec2 i;uniform mat4 m;varying vec3 N,C,P;varying vec2 I;varying float W;void main(){N=n;C=c;P=p;I=i;gl_Position=m*vec4(p,1.);W=gl_Position.w;}'));
    gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, `precision mediump float;varying vec3 N,C,P;varying vec2 I;varying float W;uniform float wall,climb,ids,room,cut;uniform vec2 sun;uniform vec3 bg;void main(){
 if(ids>.5){gl_FragColor=vec4((I.x+1.)/255.,(I.y+1.)/255.,0.,1.);return;}
 vec3 n=normalize(N);n=vec3(n.x*sun.y-n.z*sun.x,n.y,n.x*sun.x+n.z*sun.y);float l=.56+.42*max(dot(n,normalize(vec3(.35,.8,.5))),0.)+.22*max(dot(n,normalize(vec3(-.6,.15,.7))),0.);
 l*=mix(.72,1.,smoothstep(0.,2.4,P.y+step(I.x,-.5)*3.));
 vec3 c=C*l;float hold=step(-.5,I.y);
 if(wall>-.5&&I.x>-.5&&abs(I.x-wall)>.5)c*=.34;
 if(climb>-.5&&abs(I.x-wall)<.5){if(hold>.5){if(abs(I.y-climb)>.5)c=mix(c,vec3(.36,.36,.38)*l,.88);else c=C*(.75+.35*l);}}
 if(I.x<-1.5)c=mix(C,bg,smoothstep(.45,1.,length(P.xz)/room));
 if(I.x<-.5)c=mix(c,bg,1.-smoothstep(cut*1.05,cut*1.9,W));
 gl_FragColor=vec4(c,1.);}`));
    gl.linkProgram(pg); gl.useProgram(pg);
    U = Object.fromEntries(['m', 'wall', 'climb', 'ids', 'room', 'bg', 'cut', 'sun'].map((k) => [k, gl.getUniformLocation(pg, k)]));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    [['p', 3, 0], ['n', 3, 12], ['c', 3, 24], ['i', 2, 36]].forEach(([k, s, o]) => { const a = gl.getAttribLocation(pg, k); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, s, gl.FLOAT, false, 44, o); });
    gl.enable(gl.DEPTH_TEST);
  }
  const tri = (a, b, c, col, w, r, m) => { m = m ?? unit(cross(sub(b, a), sub(c, a))); for (const p of [a, b, c]) out.push(p[0], p[1], p[2], m[0], m[1], m[2], col[0], col[1], col[2], w, r); };
  const quad = (a, b, c, d, col, w = -1, r = -1, m) => { tri(a, b, c, col, w, r, m); tri(a, c, d, col, w, r, m); };
  const ball = (faces, o, X, Y, Z, s, col, w, r) => { for (const f of faces) for (const v of f) { const p = [0, 1, 2].map((i) => o[i] + X[i] * v[0] * s[0] + Y[i] * v[1] * s[1] + Z[i] * v[2] * s[2]), m = unit([0, 1, 2].map((i) => X[i] * v[0] / s[0] + Y[i] * v[1] / s[1] + Z[i] * v[2] / s[2])); out.push(...p, ...m, ...col, w, r); } };

  /** Each wall's stand, and the islands: lists of walls. A side without an island before it starts one. */
  const places = () => {
    const isles = [], where = walls.map((w, i) => { if (w.place === 'side' && isles.at(-1)?.at(-1) === i - 1 && i) { isles.at(-1).push(i); return 'side'; } if (w.place === 'side' || w.place === 'island') { isles.push([i]); return 'island'; } return 'row'; }), row = where.filter((p) => p === 'row').length; let k = 0;
    return { isles, S: walls.map((w, i) => ({ ...stand({ ...w, place: where[i] }, where[i] === 'row' ? k++ : 0, row), place: where[i] })) };
  };
  function build() {
    out = []; spots = []; tops = [];
    const { S, isles } = places();
    walls.forEach((w, i) => w.climbs.forEach((c, j) => { c.at = c.holds?.length ? c.holds : line(c, j, w.climbs.length, S[i]); }));
    const all = walls.reduce((a, w) => a + w.climbs.reduce((b, c) => b + c.at.length, 0), 0), faces = all > 700 ? ROUGH : FINE;
    // walls stand end to end, each turned from the last, open towards you. Islands stand in front of them, their sides facing out
    const way = (x, z, r) => ({ from: [x, 0, z], d: [Math.cos(r), 0, -Math.sin(r)], f: [Math.sin(r), 0, Math.cos(r)], r }), end = (b, s) => [b.from[0] + b.d[0] * s.w, 0, b.from[2] + b.d[2] * s.w];
    const base = [], ends = [], lids = [], lo = (k) => Math.min(...ends.map((e) => e[k])), hi = (k) => Math.max(...ends.map((e) => e[k]));
    let x = 0, z = 0, r = S.reduce((a, s) => a + (s.place === 'row' ? s.t : 0), 0) / 2 * R;
    S.forEach((s, i) => { if (s.place !== 'row') return; r -= s.t * R; const b = base[i] = way(x, z, r); [x, , z] = end(b, s); ends.push(b.from, [x, 0, z]); });
    if (!ends.length) ends.push([0, 0, 0]);
    const lean = (s) => (s.h - Math.min(.35, s.h / 4)) * Math.tan(s.a * R), plan = isles.map((is) => {
      let q = 0, e = 0, y = -S[is[0]].t * R; const two = is.length === 2, turn = ring(is.map((i) => S[i].w)), at = [], pt = [];
      is.forEach((i, k) => { const s = S[i]; if (k) y += turn[k];
        // two sides share a back, with room for a slab that leans into it
        if (two && k) { const o = S[is[0]], b = at[0], g = Math.max(0, -lean(o)) + Math.max(0, -lean(s)) + .7, m = (o.w + s.w) / 2; q = b.from[0] + b.d[0] * m - b.f[0] * g; e = b.from[2] + b.d[2] * m - b.f[2] * g; }
        const b = at[k] = way(q, e, y), v = end(b, s), l = Math.max(0, lean(s)); [q, , e] = v; for (const p of [b.from, v]) pt.push([p[0] + b.f[0] * l, p[2] + b.f[2] * l], [p[0], p[2]]); });
      const box = [0, 1].map((k) => [Math.min(...pt.map((p) => p[k])), Math.max(...pt.map((p) => p[k]))]);
      return { is, at, box, w: box[0][1] - box[0][0], d: box[1][1] - box[1][0] };
    });
    if (plan.length) {
      const gap = 3.5, wide = plan.reduce((a, p) => a + p.w, 0) + gap * (plan.length - 1), some = base.length > 0, back = lo(2), mz = (lo(2) + hi(2)) / 2; let left = (lo(0) + hi(0)) / 2 - wide / 2;
      for (const p of plan) {
        const mx = left - p.box[0][0], my = some ? Math.max(mz - (p.box[1][0] + p.box[1][1]) / 2, back + 5.5 - p.box[1][0]) : 0; left += p.w + gap;
        p.is.forEach((i, k) => { const b = base[i] = way(p.at[k].from[0] + mx, p.at[k].from[2] + my, p.at[k].r); ends.push(b.from, end(b, S[i])); });
        if (p.is.length > 1) lids.push(p.is);
      }
    }
    const ox = -(lo(0) + hi(0)) / 2, oz = -(lo(2) + hi(2)) / 2, fx = (hi(0) - lo(0)) / 2 + 1.2, fz = (hi(2) - lo(2)) / 2 + 1.2, MAT = hex('#5A4C86');
    size = Math.max(hi(0) - lo(0), hi(2) - lo(2), 10); tall = Math.max(4, ...S.map((s) => s.h));
    room = Math.hypot(fx, fz) + 5; quad([-room, -.02, room], [room, -.02, room], [room, -.02, -room], [-room, -.02, -room], hex(bright ? '#C9C9D1' : '#2E2E34'), -2, -1, [0, 1, 0]);   // the floor fades into the page
    walls.forEach((w, i) => {
      const spot0 = out.length / 11, s = S[i], { d, f, from } = base[i], o = [from[0] + ox, 0, from[2] + oz], P = (u, y, k) => [o[0] + d[0] * u + f[0] * k, y, o[2] + d[2] * u + f[2] * k];
      const kick = Math.min(.35, s.h / 4), T = Math.tan(s.a * R), top = (s.h - kick) * T, back = Math.min(0, top) - .35, W = hex(i % 2 ? '#DADAE0' : '#E8E8EC'), E = hex('#8B8B93');
      quad(P(0, 0, 0), P(s.w, 0, 0), P(s.w, kick, 0), P(0, kick, 0), hex('#77777F'), i);
      const a = Math.max(2, Math.round(s.w / 1.25)), b = Math.max(1, Math.round(s.h / 2.4));
      for (let q = 0; q < a; q++) for (let e = 0; e < b; e++) { const u0 = s.w * q / a + .012, u1 = s.w * (q + 1) / a - .012, y0 = kick + (s.h - kick) * e / b + .012, y1 = kick + (s.h - kick) * (e + 1) / b - .012, k = .985 + ((q * 7 + e * 5) % 4) * .012; quad(P(u0, y0, (y0 - kick) * T + .012), P(u1, y0, (y0 - kick) * T + .012), P(u1, y1, (y1 - kick) * T + .012), P(u0, y1, (y1 - kick) * T + .012), W.map((v) => v * k), i); }
      quad(P(0, kick, 0), P(s.w, kick, 0), P(s.w, s.h, top), P(0, s.h, top), E, i);
      if (!(isles.find((q) => q.includes(i))?.length > 1)) {   // an island is closed below: a slab for each side would stick out at the corners
      quad(P(0, s.h, top), P(s.w, s.h, top), P(s.w, s.h, back), P(0, s.h, back), hex('#EDEDF0'), i);
      quad(P(s.w, 0, back), P(0, 0, back), P(0, s.h, back), P(s.w, s.h, back), hex('#5B5B63'), i);
      for (const u of [0, s.w]) { const g = [P(u, 0, back), P(u, 0, 0), P(u, kick, 0), P(u, s.h, top), P(u, s.h, back)], N = d.map((v) => (u ? v : -v)); for (let q = 1; q < 4; q++) tri(g[0], g[q], g[q + 1], E, i, -1, N); }
      }
      const mt = Math.max(2.6, top + 1.6);   // the mat reaches past an overhang
      if (!s.rope) { quad(P(0, .3, mt), P(s.w, .3, mt), P(s.w, .3, 0), P(0, .3, 0), MAT, -1, -1, [0, 1, 0]); quad(P(0, 0, mt), P(s.w, 0, mt), P(s.w, .3, mt), P(0, .3, mt), hex('#40366A'), -1, -1, f); }
      const up = unit([f[0] * T, 1, f[2] * T]), nn = unit(cross(d, up)), on = (u, y, k = 0) => { const p = P(u, y, (y - kick) * T + .015); return p.map((v, e) => v + nn[e] * k); };
      // volumes: low pyramids that belong to the wall. Holds can sit on them
      const vols = s.vols.map((v) => { const q = v.map((p) => [num(p[0], 0, 0, 1) * s.w, Math.min(s.h - .05, Math.max(kick + .05, num(p[1], 0, 0, 1) * s.h))]), m = [0, 1].map((e) => q.reduce((t, p) => t + p[e], 0) / q.length); let ar = 0; q.forEach((p, e) => { const y = q[(e + 1) % q.length]; ar += p[0] * y[1] - y[0] * p[1]; }); if (ar < 0) q.reverse(); return { q, m, up: .3 * Math.sqrt(Math.abs(ar) / 2) }; });
      vols.forEach((v) => v.q.forEach((p, e) => { const y = v.q[(e + 1) % v.q.length]; tri(on(...p), on(...y), on(...v.m, v.up), hex('#A5A5AE'), i); }));
      const raise = (u, y) => { for (const v of vols) for (let e = 0; e < v.q.length; e++) { const p = v.q[e], q = v.q[(e + 1) % v.q.length], c = v.m, D = (q[1] - c[1]) * (p[0] - c[0]) + (c[0] - q[0]) * (p[1] - c[1]), l = ((q[1] - c[1]) * (u - c[0]) + (c[0] - q[0]) * (y - c[1])) / D, k = ((c[1] - p[1]) * (u - c[0]) + (p[0] - c[0]) * (y - c[1])) / D; if (l >= 0 && k >= 0 && l + k <= 1) return (1 - l - k) * v.up; } return 0; };
      w.climbs.forEach((c, j) => { const col = hex(STONE[c.color] ?? STONE.grey); c.at.forEach((q) => {
        const u = Math.min(s.w - .1, Math.max(.1, (num(q[0], .5, 0, 1) + (c.du ?? 0)) * s.w)), y = Math.min(s.h - .1, Math.max(kick + .05, (num(q[1], .5, 0, 1) + (c.dv ?? 0)) * s.h)), A = num(q[2], .12, .02, 1.5), B = num(q[3], .1, .02, 1.5), ct = Math.cos(num(q[4], 0, -7, 7)), st = Math.sin(num(q[4], 0, -7, 7)), k = raise(u, y);
        ball(faces, P(u, y, (y - kick) * T + .03).map((v, e) => v + nn[e] * k), [0, 1, 2].map((e) => d[e] * ct + up[e] * st), [0, 1, 2].map((e) => -d[e] * st + up[e] * ct), nn, [A, B, Math.min(.3, B * .85)], col, i, j); }); });
      if (s.rope) for (let q = 1; q < w.climbs.length; q += 2) { const u = s.w * q / w.climbs.length; quad(P(u - .025, .3, 1.1), P(u + .025, .3, 1.1), P(u + .025, s.h - .1, top + .1), P(u - .025, s.h - .1, top + .1), hex('#F5F5F6'), i, -1, f); }
      spots.push({ l: P(0, s.h / 2, top / 2), rt: P(s.w, s.h / 2, top / 2), at: P(s.w / 2, s.h + .5, top), c: P(s.w / 2, s.h * .46, top / 2), from: spot0, to: out.length / 11, own: isles.find((q) => q.includes(i)), r: base[i].r, n: f, f: s.place === 'row' ? null : f, far: Math.max(s.w * 1.05, s.h * 1.5) + 3, w: s.w, h: s.h });
    });
    // an island is solid: close its corners and its top
    for (const is of lids) {
      const from = out.length / 11, c = [0, 0, 0], rim = is.map((i) => { const s = S[i], b = base[i], t = lean(s), e = end(b, s), p = (v, y, k) => [v[0] + ox + b.f[0] * k, y, v[2] + oz + b.f[2] * k]; return { l: p(b.from, s.h, t), r: p(e, s.h, t), b: p(e, 0, 0), b2: p(b.from, 0, 0) }; });
      rim.forEach((m) => [m.l, m.r].forEach((p) => p.forEach((v, k) => { c[k] += v / is.length / 2; })));
      rim.forEach((m, k) => { const o = rim[(k + 1) % rim.length], up = [0, 1, 0], N = unit([base[is[k]].f[0] + base[is[(k + 1) % is.length]].f[0] + base[is[k]].d[0] * .01, 0, base[is[k]].f[2] + base[is[(k + 1) % is.length]].f[2] + base[is[k]].d[2] * .01]); tri(c, m.l, m.r, hex('#CFCFD5'), is[k], -1, up); tri(c, m.r, o.l, hex('#CFCFD5'), is[k], -1, up); quad(m.b, o.b2, o.l, m.r, hex('#8B8B93'), is[k], -1, is.length === 2 ? base[is[k]].d : N); });
      tops.push({ from, to: out.length / 11, is });
    }
    // three people, 1.75 m tall, so the size makes sense
    const body = (px, pz, a, b) => { const p = (dx, y, s, c) => ball(ROUGH, [px + dx, y, pz], [1, 0, 0], [0, 1, 0], [0, 0, 1], s, hex(c), -1, -1); p(0, 1.6, [.12, .145, .12], '#F0C9A8'); p(0, 1.18, [.21, .3, .13], a); p(-.24, 1.13, [.065, .3, .07], a); p(.24, 1.13, [.065, .3, .07], a); p(-.1, .45, [.095, .47, .1], b); p(.1, .45, [.095, .47, .1], b); };
    const near = isles.length ? fz + 2.4 : Math.min(fz - .2, walls.length > 2 ? 1.5 : fz - .4);
    body(-1.3, near, '#F07BB4', '#8E8E93'); body(-.4, near + .4, '#F5F5F6', '#3E8BF0'); if (walls.length > 2 && !isles.length) body(2.8, near - 1.9, '#3DBE72', '#D8D8DD');
    n = out.length / 11; gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW); out = [];
  }

  const home = () => ({ y: .3, p: .38, d: Math.max(size * 1.5, tall * 2.1) + 4, t: [0, tall * .3, 0] }), look = (i) => ({ y: spots[i].r + .32, p: .12, d: spots[i].far * 1.2, t: spots[i].c });
  const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };
  /** Does wall s stand between the eye and the wall you look at? Seen from above, a line of sight to it crosses s. */
  const blocks = (s, me, e) => {
    const side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]));
    return [.1, .3, .5, .7, .9].some((k) => { const q = [0, 1, 2].map((v) => me.l[v] + (me.rt[v] - me.l[v]) * k); return side(e, q, s.l) !== side(e, q, s.rt) && side(s.l, s.rt, e) !== side(s.l, s.rt, q); });
  };
  function draw(ids) {
    const k = Math.min(devicePixelRatio || 1, 2), W = Math.round(cv.clientWidth * k), H = Math.round(cv.clientHeight * k); if (!W || !H) return;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const a = W / H, F = 1 / Math.tan(18 * R), g = Math.min(1, a / 1.24), near = pick < 0 ? .5 : cam.d * .42, far = 400, c = hex(bg);
    const e = [cam.t[0] + cam.d * Math.sin(cam.y) * Math.cos(cam.p), cam.t[1] + cam.d * Math.sin(cam.p), cam.t[2] + cam.d * Math.cos(cam.y) * Math.cos(cam.p)], z = unit(sub(e, cam.t)), x = unit(cross([0, 1, 0], z)), y = cross(z, x);
    eye = e; M = mul([F / a * g, 0, 0, 0, 0, F * g, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0], [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot3(x, e), -dot3(y, e), -dot3(z, e), 1]);
    gl.viewport(0, 0, W, H); ids ? gl.clearColor(0, 0, 0, 1) : gl.clearColor(...c, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(U.m, false, M); gl.uniform1f(U.wall, pick); gl.uniform1f(U.climb, climb); gl.uniform1f(U.ids, ids ? 1 : 0); gl.uniform1f(U.room, room); gl.uniform1f(U.cut, near); gl.uniform3f(U.bg, ...c); gl.uniform2f(U.sun, Math.sin(cam.y - .3), Math.cos(cam.y - .3));   // the light comes along, so the back of an island isn't in the dark
    // Looking at one wall: the ones you'd see from behind would stand in the way, and so would anything between you and it
    let from = 0;
    if (pick >= 0) {
      const me = spots[pick], cut = spots.map((s, i) => i !== pick && !s.own?.includes(pick) && blocks(s, me, e)), gone = (i) => cut[i] || !!spots[i].own?.some((k) => cut[k]);
      const hide = spots.filter((s, i) => i !== pick && !s.own?.includes(pick) && (gone(i) || dot3(s.n, sub(e, s.l)) <= 0)).concat(tops.filter((t) => t.is.some(gone)));
      for (const s of hide) { if (s.from > from) gl.drawArrays(gl.TRIANGLES, from, s.from - from); from = s.to; }
    }
    gl.drawArrays(gl.TRIANGLES, from, n - from);
  }
  function frame() {
    raf = 0; if (dead) return; draw();
    const put = [], cw = cv.clientWidth, ch = cv.clientHeight;
    spots.forEach((s, i) => {
      const b = tags[i], v = [0, 1, 3].map((r) => M[r] * s.at[0] + M[4 + r] * s.at[1] + M[8 + r] * s.at[2] + M[12 + r]), x = (v[0] / v[2] + 1) / 2 * cw, bw = b.offsetWidth, bh = b.offsetHeight + 4;
      let off = v[2] < 0 || (s.f && pick !== i && dot3(s.f, sub(eye, s.at)) < 0) || x < 0 || x > cw || (pick >= 0 && pick !== i), X = Math.min(cw - bw / 2 - 6, Math.max(bw / 2 + 6, x)), Y = Math.max(bh + 4, (1 - v[1] / v[2]) / 2 * ch);
      if (!off) { let tries = 0; for (;;) { const hit = put.find((q) => Math.abs(q[0] - X) < (q[2] + bw) / 2 + 4 && Math.abs(q[1] - Y) < bh); if (!hit) break; if (++tries > 6) { off = true; break; } Y = hit[1] + (Y >= hit[1] ? bh : -bh); } if (!off) put.push([X, Y, bw]); }
      b.style.transform = `translate(${X}px,${Y}px) translate(-50%,-100%)`; b.classList.toggle('off', off); b.tabIndex = off ? -1 : 0;
    });
  }
  const show = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const near = (a, b) => a + ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  function go(to, ms = 700) {
    const a = { ...cam, t: [...cam.t] }, id = ++fly, t0 = performance.now(), y = near(a.y, to.y); if (calm) ms = 0;
    const step = (now) => { if (id !== fly || dead) return; const k = ms ? Math.min(1, Math.max(0, (now - t0) / ms)) : 1, e = 1 - (1 - k) ** 4; cam = { y: a.y + (y - a.y) * e, p: a.p + (to.p - a.p) * e, d: a.d + (to.d - a.d) * e, t: a.t.map((v, i) => v + (to.t[i] - v) * e) }; show(); if (k < 1) requestAnimationFrame(step); };
    step(t0);
  }
  function names() {
    tagBox.replaceChildren(...walls.map((w, i) => { const b = document.createElement('button'), c = document.createElement('span'); b.type = 'button'; b.append(w.name + ' ', c); c.textContent = w.climbs.length; b.setAttribute('aria-label', `${w.name}, ${w.climbs.length} climbs`); b.onclick = () => { onWall?.(i); }; return b; })); tags = [...tagBox.children];
    cv.setAttribute('aria-label', `The gym in 3D: ${walls.map((w) => `${w.name} with ${w.climbs.length} climbs`).join(', ')}`);
  }

  // one finger turns, two fingers zoom, a tap picks a wall or a climb
  const pts = new Map(); let moved = 0, gap = 0, hold = null, late = 0;
  const under = (e) => { const r = cv.getBoundingClientRect(), k = cv.width / r.width, px = new Uint8Array(4); draw(true); gl.readPixels((e.clientX - r.left) * k, cv.height - (e.clientY - r.top) * k, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); draw(); return px; };
  const zoom = (k, ms) => { const d = Math.min(Math.max(60, size * 2.4), Math.max(5, cam.d * k)); ms ? go({ ...cam, d }, ms) : (cam.d = d, show()); };
  cv.onpointerdown = (e) => {
    cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; gap = 0; fly++; hold = null;
    if (!edit || pick < 0 || climb < 0) return;
    const p = under(e); if (p[0] - 1 !== pick || p[1] - 1 !== climb) return;
    const c = walls[pick].climbs[climb], s = spots[pick], X = (v) => { const q = [0, 3].map((r) => M[r] * v[0] + M[4 + r] * v[1] + M[8 + r] * v[2] + M[12 + r]); return (q[0] / q[1] + 1) / 2 * cv.clientWidth; };
    hold = { c, x: e.clientX, y: e.clientY, px: X(s.rt) - X(s.l), s };
  };
  cv.onpointermove = (e) => {
    const o = pts.get(e.pointerId); if (!o) return;
    const dx = e.clientX - o[0], dy = e.clientY - o[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
    if (hold && pts.size < 2) { if (moved < 6) return; const us = hold.c.at.map((q) => q[0]), vs = hold.c.at.map((q) => q[1]), fit = (v, l) => Math.min(1 - Math.max(...l), Math.max(-Math.min(...l), v)); hold.c.du = fit((e.clientX - hold.x) / hold.px, us); hold.c.dv = fit(-(e.clientY - hold.y) / (hold.px * hold.s.h / hold.s.w), vs); late ||= requestAnimationFrame(() => { late = 0; build(); show(); }); return; }
    if (pts.size > 1) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(gap / g); gap = g; } else { cam.y -= dx * .006; cam.p = Math.min(1.35, Math.max(.05, cam.p + dy * .004)); show(); }
  };
  const lift = (e) => {
    if (!pts.delete(e.pointerId)) return; gap = 0;
    if (hold && (hold.c.du || hold.c.dv)) { const c = hold.c; c.holds = c.at.map((q) => [q[0] + c.du, q[1] + c.dv, q[2], q[3], q[4]]); c.du = c.dv = 0; build(); show(); onMove?.(pick, climb, c.holds); hold = null; return; }
    hold = null; if (e.type !== 'pointerup' || moved >= 6) return;
    const px = under(e); if (px[0] && px[0] - 1 !== pick) onWall?.(px[0] - 1); else if (px[1]) onClimb?.(climb === px[1] - 1 ? -1 : px[1] - 1);
  };
  cv.onpointerup = lift; cv.onpointercancel = lift;
  cv.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); fly++; zoom(1 + e.deltaY * .01); }, { passive: false });
  cv.onkeydown = (e) => { const k = { ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (!k) return; e.preventDefault(); fly++; cam.y += k[0]; cam.p = Math.min(1.35, Math.max(.05, cam.p + k[1])); show(); };
  cv.addEventListener('webglcontextlost', (e) => { if (!dead) e.preventDefault(); }); cv.addEventListener('webglcontextrestored', () => { start(); build(); show(); });
  const stop = () => { dead = true; seen.disconnect(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
  let shown = false;   // taken off the page: let the graphics memory go
  const seen = new ResizeObserver(() => { if (cv.isConnected) { shown = true; show(); } else if (shown) stop(); }); seen.observe(cv); start();

  return {
    /** New walls. The view stays where it is unless it's the first time, or another part of the gym. */
    set(list, first) { walls = list; if (first || pick >= walls.length) pick = climb = -1; build(); names(); if (first) { cam = home(); if (!calm) { cam.y -= .9; go(home(), 1600); } } else if (pick >= 0) go(look(pick), 0); show(); },
    pick(i, ms) { if (i === pick) return; pick = i; climb = -1; go(i < 0 ? home() : look(i), ms); },
    light(j) { climb = j; show(); }, edit(on) { edit = on; }, zoom: (k) => zoom(k, 250), stand: (i) => places().S[i],
    stop,
  };
}
