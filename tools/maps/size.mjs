import { places, tiles } from './places.mjs'; import { open } from './planet.mjs';
const p = await open(process.argv[2]), all = new Map(); let per = [];
for (const a of places) for (const [z, x, y] of tiles(a)) all.set([z, x, y].join('/'), a.kind);
const keys = [...all.keys()], seen = new Map(); let i = 0, z = {};
await Promise.all([0, 1, 2, 3].map(async () => { while (i < keys.length) { const k = keys[i++], e = await p.where(...k.split('/').map(Number)); if (e) { seen.set(e.off, e.len); const q = k.split('/')[0]; z[q] ??= [0, 0]; z[q][0]++; z[q][1] += e.len; } } }));
console.log('places', places.length, 'pieces', keys.length, 'MB', ([...seen.values()].reduce((a, b) => a + b, 0) / 1e6).toFixed(1), 'index read MB', (p.used() / 1e6).toFixed(1)); console.log(z);
