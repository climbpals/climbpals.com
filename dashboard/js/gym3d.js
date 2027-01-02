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
function line(c, j, n, s, taken) {
  const rn = rand(seed(String(c.id))), lane = s.w / n, steps = Math.max(2, Math.round((s.h - .95) / (s.rope ? .95 : .62))), easy = c.style !== 'crimpy' && c.style !== 'technical', out = [], mid = lane * (j + .5);
  const clear = (u, y, g) => taken.every((t) => Math.hypot(t[0] - u, t[1] - y) > (t[2] + g) * 1.3);
  const put = (u0, y0, g, turn) => { for (let k = 0; k < 24; k++) { const far = k * .05, a = k * 2.4, u = Math.min(s.w - .32, Math.max(.32, u0 + Math.cos(a) * far)), y = Math.min(s.h - .28, Math.max(.55, y0 + Math.sin(a) * far * .7)); if (clear(u, y, g)) { taken.push([u, y, g]); out.push([u / s.w, y / s.h, g, g, turn]); return u; } } return u0; };
  let u = mid + (rn() - .5) * lane * .5, side = rn() < .5 ? -1 : 1;
  for (let q = 0; q <= steps; q++) {
    const y = .8 + (s.h - 1.2) * q / steps, end = q === 0 || q === steps, g = end ? .23 : easy ? .15 + rn() * .14 : .1 + rn() * .1;
    u = put(mid + side * lane * (.06 + rn() * .3), y + (end ? 0 : (rn() - .5) * .16), g, (rn() - .5) * (end ? .3 : 1.3)); side = -side;
    if (q < steps - 1 && rn() < .5) put(u + side * (.25 + rn() * .3), y - .12 + rn() * .2, .055 + rn() * .022, (rn() - .5) * 2);
  }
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

// Hold shapes, each made once from a cut ball: x across, y up, z out of the wall, all within about 1
const FINER = FINE.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [x, b, y], [z, y, c], [x, y, z]]; });
const round = (v, q) => { const l = (Math.abs(v[0]) ** q + Math.abs(v[1]) ** q + Math.abs(v[2]) ** q) ** (1 / q); return v.map((t) => t / l); }, bump = (t) => Math.exp(-t * t);
const SHAPES = {
  jug: [[1.25, .8, 1.15], (v) => { const p = round(v, 2.7), x = p[0]; p[2] *= .8 + .3 * p[1] - .5 * bump(x / .75) * bump((p[1] - .42) / .26) * (v[2] > 0); p[1] += .42 * (x * x - .3); return p; }],
  bean: [[1.15, .72, .95], (v) => { const p = round(v, 2.2); p[1] += .5 * (p[0] * p[0] - .35); p[2] *= .9 + .12 * p[1]; return p; }],
  dome: [[1.05, 1, .8], (v) => { const p = round(v, 2); p[2] *= .92 - .16 * p[1]; p[0] *= 1 + .1 * p[1]; return p; }],
  edge: [[1.2, .5, .7], (v) => { const p = round(v, 3.2); p[2] *= .62 + .46 * p[1]; p[0] *= 1 - .12 * p[1]; return p; }],
  pinch: [[.62, 1.3, 1], (v) => { const p = round(v, 2.5); p[0] *= .62 + .42 * p[1] * p[1]; p[2] *= 1 - .18 * p[1] * p[1]; return p; }],
  block: [[.85, .75, .75], (v) => { const p = round(v, 4.5); p[2] *= .9 + .2 * p[0]; return p; }],
};
/** A shape as corners and normals. The side against the wall is left out. */
function mould(faces, fn) {
  const key = (v) => v.map((t) => t.toFixed(4)).join(), sum = new Map(), tris = [];
  for (const f of faces) { const p = f.map(fn), m = cross(sub(p[1], p[0]), sub(p[2], p[0])); f.forEach((v) => { const k = key(v), a = sum.get(k) ?? [0, 0, 0]; sum.set(k, a.map((t, i) => t + m[i])); }); if (f.some((v) => v[2] > -.12)) tris.push({ p, f }); }
  return tris.map(({ p, f }) => ({ p, n: f.map((v) => unit(sum.get(key(v)))) }));
}
const MOULDS = {};
const cast = (kind, fine) => (MOULDS[kind + fine] ??= mould(fine ? FINER : FINE, SHAPES[kind][1]));
/** Which shape a hold is: big ones to hang from, small ones for the feet, the rest by what the climb is like. */
const FOR = { overhang: ['jug', 'bean', 'pinch', 'jug'], crimpy: ['edge', 'edge', 'block', 'edge'], slab: ['dome', 'edge', 'dome', 'block'], dyno: ['jug', 'dome', 'jug', 'bean'], powerful: ['pinch', 'dome', 'bean', 'pinch'], technical: ['edge', 'pinch', 'bean', 'dome'] };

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

  let shade = null, tone = null, lit = 0, dye = 0, folk = 0, cast0 = -9, SM = new Float32Array(16), SUN = unit([-.55, .62, 1]), sunAt = SUN;
  function start() {
    const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
    const make = (v, f) => { const pg = gl.createProgram(); gl.attachShader(pg, sh(gl.VERTEX_SHADER, v)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, f)); ['p', 'n', 'c', 'i', 'k'].forEach((a, q) => gl.bindAttribLocation(pg, q, a)); gl.linkProgram(pg); return pg; };
    // what the light sees: how far away, in the colour
    const dark = make('attribute vec3 p;uniform mat4 m;varying float z;void main(){gl_Position=m*vec4(p,1.);z=gl_Position.z*.5+.5;}', 'precision highp float;varying float z;void main(){vec3 e=fract(z*vec3(1.,255.,65025.));e-=vec3(e.y,e.z,0.)/255.;gl_FragColor=vec4(e,1.);}');
    const pg = make('attribute vec3 p,n,c,k;attribute vec2 i;uniform mat4 m,sm;varying vec3 N,C,P,K,S;varying vec2 I;varying float W;void main(){N=n;C=c;P=p;I=i;K=k;S=(sm*vec4(p+n*.035,1.)).xyz*.5+.5;gl_Position=m*vec4(p,1.);W=gl_Position.w;}', `precision highp float;varying vec3 N,C,P,K,S;varying vec2 I;varying float W;
uniform float wall,climb,ids,room,cut,lit,px,dusk;uniform vec3 bg,sun,eye,tone;uniform sampler2D sh;
float far(vec2 q){return dot(texture2D(sh,q).rgb,vec3(1.,1./255.,1./65025.));}
float noise(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(12.99,78.23)),dot(i+vec2(1,0),vec2(12.99,78.23)),dot(i+vec2(0,1),vec2(12.99,78.23)),dot(i+vec2(1,1),vec2(12.99,78.23))))*43758.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
void main(){
 if(ids>.5){gl_FragColor=vec4((I.x+1.)/255.,(I.y+1.)/255.,0.,1.);return;}
 vec3 n=normalize(N),v=normalize(eye-P),c=C;float hold=step(-.5,I.y),ply=step(.5,K.z)*(1.-step(1.5,K.z));
 if(ply>.5){
  float soft=clamp(1.-px*W*26.,0.,1.);
  c*=.965+.06*noise(vec2(K.x*2.6,K.y*26.));
  vec2 s=abs(fract(K.xy/vec2(1.22,2.44)+.5)-.5)*vec2(1.22,2.44);c*=1.-.3*(1.-smoothstep(.004,.012+px*W,min(s.x,s.y)));
  vec2 t=vec2(fract(K.x/.2+.5*mod(floor(K.y/.2),2.))-.5,fract(K.y/.2)-.5)*.2;c*=1.-.5*soft*(1.-smoothstep(.007,.013,length(t)));
 }
 float bolt=0.;if(hold>.5){float q=length(K.xy);bolt=1.-smoothstep(.016,.021,q);c*=1.-.1*(1.-smoothstep(.03,.036,q));}
 vec3 stone=mix(vec3(.80,.80,.82),vec3(.36,.36,.39),dusk),plain=mix(vec3(.90,.90,.91),vec3(.29,.29,.32),dusk);float on=1.;
 if(lit>.001&&I.x>-.5){on=1.-step(.03,distance(C,tone));c=mix(c,mix(hold<.5?plain:stone,c,on),lit);}
 if(climb>-.5&&abs(I.x-wall)<.5){float me=hold*(1.-step(.5,abs(I.y-climb)));c=mix(mix(plain,stone,hold),c,me);}
 float d=max(dot(n,sun),0.),s=0.;
 if(d>0.){vec2 o=vec2(1.1,.45)/2048.,w=vec2(-o.y,o.x);s=(step(S.z-.0016,far(S.xy+o))+step(S.z-.0016,far(S.xy-o))+step(S.z-.0016,far(S.xy+w))+step(S.z-.0016,far(S.xy-w)))*.25;}
 float sky=.5+.5*n.y,l=.5+.13*sky+.2*max(dot(n,v),0.)+.46*d*s;
 if(hold>.5)l*=mix(.66,1.,smoothstep(.0,.55,K.z-2.));
 l*=mix(.8,1.,smoothstep(0.,1.6,P.y+step(I.x,-.5)*3.));
 c*=l*mix(vec3(.96,.98,1.04),vec3(1.03,1.,.96),d*s);vec3 hi=max(c-.72,0.);c=min(c,vec3(.72))+hi/(1.+hi*2.4);
 if(hold>.5){c+=.13*s*pow(max(dot(n,normalize(sun+v)),0.),26.);c=mix(c,vec3(.07),bolt*.85);}
 if(wall>-.5&&I.x>-.5&&abs(I.x-wall)>.5)c*=.3;
 if(I.x<-1.5)c=mix(C*mix(.62,1.,s),bg,smoothstep(.25,1.,length(P.xz)/room));
 if(I.x<-.5)c=mix(c,bg,1.-smoothstep(cut*1.05,cut*1.9,W));
 gl_FragColor=vec4(c,1.);}`);
    gl.useProgram(pg);
    U = Object.fromEntries(['m', 'sm', 'wall', 'climb', 'ids', 'room', 'bg', 'cut', 'sun', 'eye', 'tone', 'lit', 'px', 'dusk', 'sh'].map((k) => [k, gl.getUniformLocation(pg, k)]));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    [[3, 0], [3, 12], [3, 24], [2, 36], [3, 44]].forEach(([size, o], a) => { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, gl.FLOAT, false, 56, o); });
    const tex = gl.createTexture(), fb = gl.createFramebuffer(), rb = gl.createRenderbuffer(), Z = 2048;
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, Z, Z, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, Z, Z);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    shade = { dark, pg, fb, Z, m: gl.getUniformLocation(dark, 'm') }; gl.enable(gl.DEPTH_TEST);
  }
  /** Shadows: drawn once for each new gym, since the light stands still. */
  function shadows() {
    const t = pick < 0 ? 0 : spots[pick].r, r = Math.hypot(size, tall) * .62 + 2; sunAt = [SUN[0] * Math.cos(t) + SUN[2] * Math.sin(t), SUN[1], SUN[2] * Math.cos(t) - SUN[0] * Math.sin(t)];   // the light stands in front of the wall you look at
    const z = sunAt, x = unit(cross([0, 1, 0], z)), y = cross(z, x), c = [0, tall / 2, 0], o = (a, k) => a.map((v) => v / k);
    const X = o(x, r), Y = o(y, r), Zz = o(z, -r * 1.6); SM = new Float32Array([X[0], Y[0], Zz[0], 0, X[1], Y[1], Zz[1], 0, X[2], Y[2], Zz[2], 0, -dot3(X, c), -dot3(Y, c), -dot3(Zz, c), 1]);
    gl.useProgram(shade.dark); gl.bindFramebuffer(gl.FRAMEBUFFER, shade.fb); gl.viewport(0, 0, shade.Z, shade.Z); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(shade.m, false, SM); pick < 0 ? gl.drawArrays(gl.TRIANGLES, 0, n) : gl.drawArrays(gl.TRIANGLES, spots[pick].from, spots[pick].to - spots[pick].from); cast0 = pick; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(shade.pg);
  }
  const tri = (a, b, c, col, w, r, m, uv) => { m = m ?? unit(cross(sub(b, a), sub(c, a))); [a, b, c].forEach((p, q) => { const t = m[0].length ? m[q] : m, k = uv?.[q] ?? [0, 0, 0]; out.push(p[0], p[1], p[2], t[0], t[1], t[2], col[0], col[1], col[2], w, r, k[0], k[1], k[2]); }); };
  const quad = (a, b, c, d, col, w = -1, r = -1, m, uv) => { tri(a, b, c, col, w, r, m, uv && [uv[0], uv[1], uv[2]]); tri(a, c, d, col, w, r, m, uv && [uv[0], uv[2], uv[3]]); };
  const ball = (faces, o, X, Y, Z, s, col, w, r) => { for (const f of faces) for (const v of f) { const p = [0, 1, 2].map((i) => o[i] + X[i] * v[0] * s[0] + Y[i] * v[1] * s[1] + Z[i] * v[2] * s[2]), m = unit([0, 1, 2].map((i) => X[i] * v[0] / s[0] + Y[i] * v[1] / s[1] + Z[i] * v[2] / s[2])); out.push(...p, ...m, ...col, w, r, 0, 0, 0); } };

  /** Each wall's stand, and the islands: lists of walls. A side without an island before it starts one. */
  const places = () => {
    const isles = [], where = walls.map((w, i) => { if (w.place === 'side' && isles.at(-1)?.at(-1) === i - 1 && i) { isles.at(-1).push(i); return 'side'; } if (w.place === 'side' || w.place === 'island') { isles.push([i]); return 'island'; } return 'row'; }), row = where.filter((p) => p === 'row').length; let k = 0;
    return { isles, S: walls.map((w, i) => ({ ...stand({ ...w, place: where[i] }, where[i] === 'row' ? k++ : 0, row), place: where[i] })) };
  };
  function build() {
    out = []; spots = []; tops = [];
    const { S, isles } = places();
    walls.forEach((w, i) => { const taken = []; w.climbs.forEach((c) => c.holds?.forEach((q) => taken.push([q[0] * S[i].w, q[1] * S[i].h, Math.max(q[2] ?? .1, q[3] ?? .1)]))); w.climbs.forEach((c, j) => { c.at = c.holds?.length ? c.holds : line(c, j, w.climbs.length, S[i], taken); }); });
    const all = walls.reduce((a, w) => a + w.climbs.reduce((b, c) => b + c.at.length, 0), 0), fine = all <= 700;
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
    const ox = -(lo(0) + hi(0)) / 2, oz = -(lo(2) + hi(2)) / 2, fx = (hi(0) - lo(0)) / 2 + 1.2, fz = (hi(2) - lo(2)) / 2 + 1.2, MAT = hex(bright ? '#8D8D98' : '#4A4A54');
    size = Math.max(hi(0) - lo(0), hi(2) - lo(2), 10); tall = Math.max(4, ...S.map((s) => s.h));
    room = Math.hypot(fx, fz) + 5; quad([-room, -.02, room], [room, -.02, room], [room, -.02, -room], [-room, -.02, -room], hex(bright ? '#DCDCE2' : '#34343B'), -2, -1, [0, 1, 0]);   // the floor fades into the page
    walls.forEach((w, i) => {
      const spot0 = out.length / 14, s = S[i], { d, f, from } = base[i], o = [from[0] + ox, 0, from[2] + oz], P = (u, y, k) => [o[0] + d[0] * u + f[0] * k, y, o[2] + d[2] * u + f[2] * k];
      const kick = w.shape?.folds?.c ? .06 : Math.min(.35, s.h / 4), T = Math.tan(s.a * R), WOOD = ['#E9CDA4', '#DDBB8E', '#EBD6B6', '#D9BE9A'], own = (v) => (/^#[0-9a-f]{6}$/i.test(v) ? v : null), E = hex('#B8936A');
      // `folds`: corners across (0 to 1), up (0 to 1) and how far each stands out, in metres. Without them: one flat face that leans
      const g = w.shape?.folds, us = (g?.u ?? [0, 1]).map((v) => v * s.w), ys = (g?.v ?? [0, 1]).map((v) => kick + v * (s.h - kick)), K = g?.k.map((r, e) => r.map((v) => v + (ys[e] - kick) * (T - Math.tan((g.a ?? s.a) * R)))) ?? [[0, 0], [(s.h - kick) * T, (s.h - kick) * T]], deep = Math.max(...K.flat()), back = Math.min(0, ...K.flat()) - .35, last = us.length - 1, high = ys.length - 1, top = Math.max(...K[high]), V = (e, q) => P(us[q], ys[e], K[e][q]);
      /** The face at a place on the wall: how far out it is, which way it looks. Each square is two triangles, cut from low left to high right. */
      const at = (u, y) => { let q = 0, e = 0; while (q < last - 1 && u > us[q + 1]) q++; while (e < high - 1 && y > ys[e + 1]) e++; const a = (u - us[q]) / (us[q + 1] - us[q]), b = (y - ys[e]) / (ys[e + 1] - ys[e]), A = K[e][q], B = K[e][q + 1], D = K[e + 1][q], C = K[e + 1][q + 1], low = a >= b, du = low ? B - A : C - D, dy = low ? C - B : D - A;
        const wu = us[q + 1] - us[q], wy = ys[e + 1] - ys[e]; return { k: A + du * a + dy * b, nn: unit([0, 1, 2].map((v) => f[v] - d[v] * du / wu - (v === 1 ? dy / wy : 0))), up: unit([f[0] * dy / wy, 1, f[2] * dy / wy]) }; };
      us.slice(1).forEach((u, q) => quad(P(us[q], 0, K[0][q]), P(u, 0, K[0][q + 1]), V(0, q + 1), V(0, q), hex('#8A7357'), i));
      for (let e = 0; e < high; e++) for (let q = 0; q < last; q++) { const W = hex(own(g?.c?.[e]?.[q]) ?? WOOD[i % 4]), a = V(e, q), b = V(e, q + 1), c = V(e + 1, q + 1), D = V(e + 1, q), m = (x, y) => [us[x], ys[y] - kick, 1]; tri(a, b, c, W, i, -1, null, [m(q, e), m(q + 1, e), m(q + 1, e + 1)]); tri(a, c, D, W, i, -1, null, [m(q, e), m(q + 1, e + 1), m(q, e + 1)]); }
      if (!(isles.find((q) => q.includes(i))?.length > 1)) {
        for (let q = 0; q < last; q++) quad(V(high, q), V(high, q + 1), P(us[q + 1], s.h, back), P(us[q], s.h, back), hex('#F0DFC3'), i);
        quad(P(s.w, 0, back), P(0, 0, back), P(0, s.h, back), P(s.w, s.h, back), hex('#8C7558'), i);
        for (const q of [0, last]) { const N = d.map((v) => (q ? v : -v)); quad(P(us[q], 0, back), P(us[q], 0, K[0][q]), V(0, q), P(us[q], kick, back), E, i, -1, N); for (let e = 0; e < high; e++) quad(P(us[q], ys[e], back), V(e, q), V(e + 1, q), P(us[q], ys[e + 1], back), E, i, -1, N); }
      }
      const mt = Math.max(2.6, deep + 1.6);   // the mat reaches past an overhang
      if (!s.rope) { quad(P(0, .3, mt), P(s.w, .3, mt), P(s.w, .3, 0), P(0, .3, 0), MAT, -1, -1, [0, 1, 0]); quad(P(0, 0, mt), P(s.w, 0, mt), P(s.w, .3, mt), P(0, .3, mt), hex(bright ? '#767682' : '#33333B'), -1, -1, f); }
      const on = (u, y, k = 0) => { const a = at(u, y), p = P(u, y, a.k); return p.map((v, e) => v + a.nn[e] * (k + .012)); };
      // volumes: low pyramids that belong to the wall. Holds can sit on them
      const vols = s.vols.map((v) => { const q = v.map((p) => [num(p[0], 0, 0, 1) * s.w, Math.min(s.h - .05, Math.max(kick + .05, num(p[1], 0, 0, 1) * s.h))]), m = [0, 1].map((e) => q.reduce((t, p) => t + p[e], 0) / q.length); let ar = 0; q.forEach((p, e) => { const y = q[(e + 1) % q.length]; ar += p[0] * y[1] - y[0] * p[1]; }); if (ar < 0) q.reverse(); return { q, m, up: .3 * Math.sqrt(Math.abs(ar) / 2) }; });
      vols.forEach((v, n) => v.q.forEach((p, e) => { const y = v.q[(e + 1) % v.q.length]; tri(on(...p), on(...y), on(...v.m, v.up), STONE[w.shape?.volc?.[n]] ? hex(STONE[w.shape.volc[n]]) : hex(WOOD[(i + 1) % 4]).map((t) => t * .93), i, -1, null, STONE[w.shape?.volc?.[n]] ? null : [[...p, 1], [...y, 1], [...v.m, 1]]); }));
      const raise = (u, y) => { for (const v of vols) for (let e = 0; e < v.q.length; e++) { const p = v.q[e], q = v.q[(e + 1) % v.q.length], c = v.m, D = (q[1] - c[1]) * (p[0] - c[0]) + (c[0] - q[0]) * (p[1] - c[1]), l = ((q[1] - c[1]) * (u - c[0]) + (c[0] - q[0]) * (y - c[1])) / D, k = ((c[1] - p[1]) * (u - c[0]) + (p[0] - c[0]) * (y - c[1])) / D; if (l >= 0 && k >= 0 && l + k <= 1) return (1 - l - k) * v.up; } return 0; };
      w.climbs.forEach((c, j) => { const col = hex(STONE[c.color] ?? STONE.grey), rn = rand(seed(String(c.id)) + 5), set = FOR[c.style] ?? ['jug', 'bean', 'edge', 'dome', 'pinch'], own = !!c.holds?.length; c.at.forEach((q) => {
        const u = Math.min(s.w - .1, Math.max(.1, (num(q[0], .5, 0, 1) + (c.du ?? 0)) * s.w)), y = Math.min(s.h - .1, Math.max(kick + .05, (num(q[1], .5, 0, 1) + (c.dv ?? 0)) * s.h)), A = num(q[2], .12, .02, 1.5), B = num(q[3], .1, .02, 1.5), a = at(u, y), r = rn(), lift = raise(u, y);
        // a hold found in a photo keeps its own size and turn; the others take their shape's
        const big = Math.max(A, B), kind = q[5] && SHAPES[q[5]] ? q[5] : big < .085 ? (r < .5 ? 'edge' : 'block') : A > B * 1.7 ? (r < .5 ? 'bean' : 'edge') : B > A * 1.5 ? 'pinch' : set[Math.floor(r * set.length)], [dim] = SHAPES[kind], g = Math.sqrt(A * B);
        const size = own && !q[5] ? [A / .95, B / .95, Math.min(.34, g * .8)] : dim.map((v) => v * g), turn = num(q[4], 0, -7, 7), ct = Math.cos(turn), st = Math.sin(turn), nn = a.nn, X0 = unit(cross(a.up, nn)), Y0 = cross(nn, X0), X = X0.map((v, e) => v * ct + Y0[e] * st), Y = Y0.map((v, e) => v * ct - X0[e] * st);
        const o = P(u, y, a.k).map((v, e) => v + nn[e] * lift), put = (p) => o.map((v, e) => v + X[e] * p[0] * size[0] + Y[e] * p[1] * size[1] + nn[e] * p[2] * size[2]), face = (m) => unit([0, 1, 2].map((e) => X[e] * m[0] / size[0] + Y[e] * m[1] / size[1] + nn[e] * m[2] / size[2]));
        for (const t of cast(kind, fine && big > .1)) { const p = t.p.map(put), m = t.n.map(face); tri(p[0], p[1], p[2], col, i, j, m, t.p.map((v) => [v[0] * size[0], v[1] * size[1], 2 + Math.max(0, v[2])])); }
      }); });
      if (s.rope) for (let q = 1; q < w.climbs.length; q += 2) { const u = s.w * q / w.climbs.length; quad(P(u - .025, .3, 1.1), P(u + .025, .3, 1.1), P(u + .025, s.h - .1, top + .1), P(u - .025, s.h - .1, top + .1), hex('#F5F5F6'), i, -1, f); }
      spots.push({ l: P(0, s.h / 2, top / 2), rt: P(s.w, s.h / 2, top / 2), at: P(s.w / 2, s.h + .5, top), c: P(s.w / 2, s.h * .56, top / 2), from: spot0, to: out.length / 14, own: isles.find((q) => q.includes(i)), r: base[i].r, n: f, f: s.place === 'row' ? null : f, far: Math.max(s.w * 1.05, s.h * 1.5) + 3, w: s.w, h: s.h });
    });
    // an island is solid: close its corners and its top
    for (const is of lids) {
      const from = out.length / 14, c = [0, 0, 0], rim = is.map((i) => { const s = S[i], b = base[i], t = lean(s), e = end(b, s), p = (v, y, k) => [v[0] + ox + b.f[0] * k, y, v[2] + oz + b.f[2] * k]; return { l: p(b.from, s.h, t), r: p(e, s.h, t), b: p(e, 0, 0), b2: p(b.from, 0, 0) }; });
      rim.forEach((m) => [m.l, m.r].forEach((p) => p.forEach((v, k) => { c[k] += v / is.length / 2; })));
      rim.forEach((m, k) => { const o = rim[(k + 1) % rim.length], up = [0, 1, 0], N = unit([base[is[k]].f[0] + base[is[(k + 1) % is.length]].f[0] + base[is[k]].d[0] * .01, 0, base[is[k]].f[2] + base[is[(k + 1) % is.length]].f[2] + base[is[k]].d[2] * .01]); tri(c, m.l, m.r, hex('#CFCFD5'), is[k], -1, up); tri(c, m.r, o.l, hex('#CFCFD5'), is[k], -1, up); quad(m.b, o.b2, o.l, m.r, hex('#8B8B93'), is[k], -1, is.length === 2 ? base[is[k]].d : N); });
      tops.push({ from, to: out.length / 14, is });
    }
    // three people, 1.75 m tall, so the size makes sense
    folk = out.length / 14; const body = (px, pz, a, b) => { const p = (dx, y, s, c) => ball(ROUGH, [px + dx, y, pz], [1, 0, 0], [0, 1, 0], [0, 0, 1], s, hex(c), -1, -1); p(0, 1.6, [.12, .145, .12], '#F0C9A8'); p(0, 1.18, [.21, .3, .13], a); p(-.24, 1.13, [.065, .3, .07], a); p(.24, 1.13, [.065, .3, .07], a); p(-.1, .45, [.095, .47, .1], b); p(.1, .45, [.095, .47, .1], b); };
    const near = isles.length && isles.flat().length < walls.length ? fz - .7 : isles.length ? fz + 2.4 : Math.min(fz - .2, walls.length > 2 ? 1.5 : fz - .4);
    body(-1.3, near, '#F07BB4', '#8E8E93'); body(-.4, near + .4, '#F5F5F6', '#3E8BF0'); if (walls.length > 2 && !isles.length) body(2.8, near - 1.9, '#3DBE72', '#D8D8DD');
    n = out.length / 14; gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW); out = []; shadows();
  }

  const home = () => ({ y: .3, p: .38, d: Math.max(size * 1.34, tall * 2) + 2.5, t: [0, tall * .6, 0] }), look = (i) => ({ y: spots[i].r + .32, p: .12, d: spots[i].far * 1.06, t: spots[i].c });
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
    if (cast0 !== pick) shadows();
    gl.viewport(0, 0, W, H); ids ? gl.clearColor(0, 0, 0, 1) : gl.clearColor(...c, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(U.m, false, M); gl.uniform1f(U.wall, pick); gl.uniform1f(U.climb, climb); gl.uniform1f(U.ids, ids ? 1 : 0); gl.uniform1f(U.room, room); gl.uniform1f(U.cut, near); gl.uniform3f(U.bg, ...c); gl.uniform3f(U.sun, ...sunAt); gl.uniform3f(U.eye, ...e); gl.uniform3f(U.tone, ...(tone ?? [9, 9, 9])); gl.uniform1f(U.lit, lit); gl.uniform1f(U.dusk, (climb >= 0 && pick >= 0 ? walls[pick]?.climbs[climb]?.color === 'white' : tone?.every((v) => v === 1)) ? 1 : 0); gl.uniform1f(U.px, 2 * Math.tan(18 * R) / g / H); gl.uniformMatrix4fv(U.sm, false, SM);   // the light comes along, so the back of an island isn't in the dark
    // Looking at one wall: the ones you'd see from behind would stand in the way, and so would anything between you and it
    let from = 0;
    if (pick >= 0) {
      const me = spots[pick], cut = spots.map((s, i) => i !== pick && !s.own?.includes(pick) && blocks(s, me, e)), gone = (i) => cut[i] || !!spots[i].own?.some((k) => cut[k]);
      const hide = spots.filter((s, i) => i !== pick && !s.own?.includes(pick) && (gone(i) || dot3(s.n, sub(e, s.l)) <= 0)).concat(tops.filter((t) => t.is.some(gone)));
      for (const s of hide) { if (s.from > from) gl.drawArrays(gl.TRIANGLES, from, s.from - from); from = s.to; }
    }
    gl.drawArrays(gl.TRIANGLES, from, (pick < 0 ? n : folk) - from);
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
    tagBox.replaceChildren(...walls.map((w, i) => { const b = document.createElement('button'), c = document.createElement('span'); b.type = 'button'; b.append(w.name + ' ', c); c.textContent = w.climbs.length; b.setAttribute('aria-label', `${w.name}, ${w.climbs.length} climbs`); b.onclick = () => { onWall?.(i); }; if (!w.name) b.style.visibility = 'hidden'; return b; })); tags = [...tagBox.children];
    cv.setAttribute('aria-label', `The gym in 3D: ${walls.filter((w) => w.name).map((w) => `${w.name} with ${w.climbs.length} climbs`).join(', ')}`);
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
    light(j) { climb = j; show(); },
    /** Only holds of this colour keep it; null brings them all back. */
    only(color) { const from = lit, to = color ? 1 : 0, t0 = performance.now(), id = ++dye; if (color) tone = hex(STONE[color] ?? STONE.grey); const step = (now) => { if (id !== dye || dead) return; const k = calm ? 1 : Math.min(1, Math.max(0, (now - t0) / 220)); lit = from + (to - from) * (1 - (1 - k) ** 3); show(); if (k < 1) requestAnimationFrame(step); }; step(t0); }, edit(on) { edit = on; }, zoom: (k) => zoom(k, 250), stand: (i) => places().S[i],
    stop,
  };
}
