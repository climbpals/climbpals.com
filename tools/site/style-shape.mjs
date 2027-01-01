// The climbing style test's profile: six corners, each 0 to 10, in a 512 by 512 box. assets/js/site.js and the app
// (app/src/lib/animal.ts) draw it the same way.
export const spot = (i, v) => { const a = -Math.PI / 2 + i * Math.PI / 3, r = 216 * (0.2 + 0.08 * v); return [256 + r * Math.cos(a), 256 + r * Math.sin(a)].map((n) => Math.round(n * 10) / 10); };
export const shapeOf = (p) => `M${p.map((v, i) => spot(i, v).join(',')).join('L')}Z`;
export const web = `${[2, 4, 6, 8, 10].map((v) => `<path d="${shapeOf(Array(6).fill(v))}"/>`).join('')}${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M256,256L${spot(i, 10)}"/>`).join('')}`;
export const BRIGHT = { amber: '#FFBC50', green: '#4CC97F', purple: '#A271F5', pink: '#E5709F', teal: '#46C0CD', blue: '#6FB1F2', bone: '#C4C4CA' };
const SIDE = ['mid', 'right', 'right', 'mid', 'left', 'left'];
/** The drawing over the paper: rings, spokes, a dot on each corner and its name and number. */
export const plot = (axes, p, id = 'pal') => `<div class="plot" id="${id}" role="img" aria-label="${axes.map((a, i) => `${a} ${p[i]} of 10`).join(', ')}"><svg viewBox="0 0 512 512" aria-hidden="true"><g class="web">${web}</g>${id === 'plot' ? `<path class="own" d="${shapeOf(p)}"/>` : ''}${p.map((v, i) => { const [x, y] = spot(i, v); return `<circle cx="${x}" cy="${y}" r="7"/>`; }).join('')}</svg>${axes.map((a, i) => { const t = -Math.PI / 2 + i * Math.PI / 3; return `<span class="${SIDE[i]}" style="left:${(50 + 47 * Math.cos(t)).toFixed(1)}%;top:${(50 + (i % 3 ? 47 : 50) * Math.sin(t)).toFixed(1)}%">${a} <b>${p[i]}</b></span>`; }).join('')}</div>`;
export const mini = (p, colour) => `<svg class="mini" viewBox="0 0 512 512" aria-hidden="true"><path class="edge" d="${shapeOf(Array(6).fill(10))}"/><path class="edge" d="${shapeOf(Array(6).fill(5))}"/><path d="${shapeOf(p)}" fill="${BRIGHT[colour]}" fill-opacity=".3" stroke="${BRIGHT[colour]}" stroke-width="16" stroke-linejoin="round"/></svg>`;
