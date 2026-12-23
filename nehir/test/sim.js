// Denge ölçümü: node test/sim.js [oyun sayısı] [endless|daily] [acemi|orta|iyi]
// Süzgeçlerle parçalar ayrı süreçlerde paralel çalıştırılabilir. skill düştükçe bot daha rastgele oynar.
const G = require('../engine.js'), N = G.N;
const rects = [];
for (let w = 3; w <= 5; w++) for (let h = 3; h <= 5; h++) for (let y = 0; y + h <= N; y++) for (let x = 0; x + w <= N; x++) {
  const r = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!i || !j || i === w - 1 || j === h - 1) r.push((y + j) * N + x + i);
  rects.push({ r, area: (w - 2) * (h - 2) });
}
function paths(s, len, cap) {
  const out = [], p = [], on = new Uint8Array(49);
  const go = c => { p.push(c); on[c] = 1;
    if (p.length === len) out.push(p.slice()); else for (const n of G.near4[c]) if (!on[n] && G.drawable(s.cells[n])) go(n);
    p.pop(); on[c] = 0; };
  s.cells.forEach((v, i) => G.drawable(v) && go(i));
  while (out.length > cap) { const i = Math.random() * out.length | 0; out[i] = out[out.length - 1]; out.pop(); }
  return out;
}
function value(s, path) {
  const c = s.cells.slice(); path.forEach(i => c[i] = 1);
  const ins = G.enclosed(c); let v = 0;
  if (ins.length) { v += 25 + 8 * ins.length; const ring = new Set(); ins.forEach(i => G.near8[i].forEach(n => c[n] === 1 && ring.add(n)));
    for (const i of [...ins, ...ring]) { c[i] = 0; if (!s.green[i]) v += 2; } }
  let best = 0;
  for (const { r, area } of rects) { let have = 0, bad = 0; for (const i of r) { if (c[i] === 1) have++; else if (c[i] === 2) bad = 1; }
    if (!bad) best = Math.max(best, have / r.length * (14 + area)); }
  return v + best - c.filter(x => x === 1).length * .8;
}
const count = +process.argv[2] || 30;
const [, , , onlyMode, onlyBot] = process.argv;
for (const mode of ['endless', 'daily']) for (const [name, skill, cap] of [['acemi', .45, 40], ['orta', .8, 150], ['iyi', 1, 700]]) {
  if ((onlyMode && onlyMode !== mode) || (onlyBot && onlyBot !== name)) continue;
  const res = [];
  for (let g = 0; g < count; g++) { const s = G.create(mode, g * 7919 + 1); let blooms = 0;
    while (!s.over && s.moves < 600) { let all = []; for (const n of new Set(s.tray)) if (n) all = all.concat(paths(s, n, cap));
      let pick = all[Math.random() * all.length | 0];
      if (Math.random() < skill) { let b = -1e9; for (const p of all) { const v = value(s, p); if (v > b) { b = v; pick = p; } } }
      if (G.play(s, pick).inside.length) blooms++; }
    res.push({ m: s.moves, sc: s.score, l: s.level, b: blooms }); }
  const med = k => res.map(r => r[k]).sort((a, b) => a - b)[count >> 1], max = k => Math.max(...res.map(r => r[k]));
  console.log(mode, name, 'hamle', med('m'), '(en çok', max('m') + ')', 'halka', med('b'), 'puan', med('sc'), 'vadi', med('l'), '/', max('l'));
}
