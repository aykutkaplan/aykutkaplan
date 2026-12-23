// Tempo ölçümü: node test/sim.js [oyun] [acemi|orta|iyi] [kedi]
// Bot birkaç fırlatış dener, en iyisini seçer; el titremesi ve tepki süresi beceriyi belirler.
const K = require('../engine.js'), [, , cnt = 20, only, cat = 'tekir'] = process.argv;
const copy = s => ({ ...s, b: s.b.slice(), mob: { ...s.mob }, ev: [], lines: s.lines.map(o => ({ ...o })), awn: s.awn.map(o => ({ ...o })), fishes: s.fishes.filter(f => !f.got && Math.abs(f.x - s.x) < 900).map(o => ({ ...o })), gulls: s.gulls.map(o => ({ ...o })), dogs: s.dogs.map(o => ({ ...o })) });
const roll = (c) => { for (let i = 0; i < 130 && !c.over; i++) { K.step(c, 1 / 60); if (c.st === 'roof' && i > 4) break; } return (c.over ? -900 : c.st === 'air' ? -150 : 0) + c.x * .8 + c.fish * 45 - c.saves * 700; };
for (const [name, jit, wait] of [['acemi', .24, 1.0], ['orta', .11, .6], ['iyi', .03, .3]]) {
  if (only && only !== name) continue;
  const r = [];
  for (let g = 0; g < +cnt; g++) {
    const s = K.create(g * 7919 + 3, cat); let idle = 0, next = 0;
    while (!s.over && s.t < 180) {
      K.step(s); s.ev = []; idle += K.DT;
      const need = s.st === 'air' ? s.vy > 150 : true;
      if (!need || idle < wait * (s.st === 'air' ? .5 : 1) || (next -= K.DT) > 0) continue;
      next = .12;
      const keep = s.st === 'air' ? roll(copy(s)) : -1e9; let best = keep, pick = null;
      for (let a = -20; a >= -85; a -= 13) for (const p of [.45, .75, 1]) { const q = a * Math.PI / 180, c = copy(s), d = [Math.cos(q) * p, Math.sin(q) * p]; if (!K.launch(c, ...d)) continue; const v = roll(c); if (v > best + (s.st === 'air' ? 250 : 0)) { best = v; pick = d; } }
      if (pick) { const n = () => (Math.random() + Math.random() - 1) * jit * 2, l = Math.hypot(...pick) * (1 + n()), an = Math.atan2(pick[1], pick[0]) + n(); K.launch(s, Math.cos(an) * l, Math.sin(an) * l); idle = 0; }
    }
    r.push({ t: s.t, p: K.score(s), sv: s.saves, w: s.over });
  }
  const q = (k, f) => r.map(o => o[k]).sort((a, b) => a - b)[Math.min(r.length - 1, r.length * f | 0)].toFixed(0);
  console.log(cat, name, 'süre', q('t', .25), q('t', .5), q('t', .9), '| puan', q('p', .5), q('p', .9), '| kurtuluş', q('sv', .5), '| sokak', r.filter(o => o.w === 'street').length, 'kalabalık', r.filter(o => o.w === 'mob').length);
}
