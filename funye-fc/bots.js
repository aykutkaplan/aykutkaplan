// Bot beyni: motorun girdi biçimini üretir, oyuncunun yapamayacağı hiçbir şeyi yapmaz.
const Botlar = (F => {
  const C = 40, NX = F.W / C, NY = F.H / C, open = [], hyp = Math.hypot;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const o = { x: (i + .5) * C, y: (j + .5) * C }, q = { ...o }; F.push(q, F.PR + 1); open.push(hyp(q.x - o.x, q.y - o.y) < 3); }
  const cell = (x, y) => F.clamp(y / C | 0, 0, NY - 1) * NX + F.clamp(x / C | 0, 0, NX - 1);
  const near = (x, y) => { let c = cell(x, y); if (open[c]) return c; let best = 1e9; for (let i = 0; i < open.length; i++) if (open[i]) { const d = hyp((i % NX + .5) * C - x, ((i / NX | 0) + .5) * C - y); if (d < best) { best = d; c = i; } } return c; };
  const cache = new Map();
  function field(c) {
    if (cache.has(c)) return cache.get(c);
    const d = new Int16Array(NX * NY).fill(9999), q = [c]; d[c] = 0;
    for (let k = 0; k < q.length; k++) { const a = q[k], x = a % NX, y = a / NX | 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = x + i, v = y + j, n = v * NX + u; if (u >= 0 && v >= 0 && u < NX && v < NY && open[n] && d[n] > d[a] + 1) { d[n] = d[a] + 1; q.push(n); } } }
    if (cache.size > 1100) cache.clear(); cache.set(c, d); return d;
  }
  function go(p, x, y) {
    const d = hyp(x - p.x, y - p.y); if (d < 14) return [0, 0];
    if (F.clear(p.x, p.y, x, y, F.PR + 1)) return [(x - p.x) / d, (y - p.y) / d];
    const f = field(near(x, y)), c = near(p.x, p.y), cx = c % NX, cy = c / NX | 0; let best = null, bv = f[c];
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const u = cx + i, v = cy + j, n = v * NX + u; if (u < 0 || v < 0 || u >= NX || v >= NY || !open[n] || f[n] >= bv) continue; const X = (u + .5) * C, Y = (v + .5) * C; if (F.clear(p.x, p.y, X, Y, F.PR - 1)) { bv = f[n]; best = [X, Y]; } }
    if (!best) best = [(cx + .5) * C, (cy + .5) * C];
    const l = hyp(best[0] - p.x, best[1] - p.y) || 1; return [(best[0] - p.x) / l, (best[1] - p.y) / l];
  }
  const SK = [{ react: .62, err: .17, turn: 5, think: .2 }, { react: .36, err: .085, turn: 8, think: .13 }, { react: .2, err: .04, turn: 13, think: .08 }];
  const HOME = [[240, 1130], [500, 1010], [790, 1120]];

  function shop(s, p, i) {
    const m = p.ai; if (m.shopped === s.round) { return; } if (F.T.buy - s.t < .4 + p.id * .12) return;
    m.list = m.list || (() => { const r = s.rnd(), l = []; let g = p.gun === 'tabanca' ? p.money >= 5200 && r < .3 ? 'durbunlu' : p.money >= 3000 ? 'tufek' : p.money >= 1900 ? (r < .55 ? 'makineli' : 'pompali') : null : null; if (g) l.push(g); l.push('yelek'); for (const n of ['flas', 'bomba', 'sis']) if (s.rnd() < .55) l.push(n); return l; })();
    if (m.list.length) i.b = [i.b[0] + 1, m.list.shift()]; else m.shopped = s.round;
  }

  function think(s, p, h) {
    const m = p.ai, k = SK[s.skill] || SK[1], i = m.in || (m.in = { ...F.idle(), a: p.a, r: p.seen.r, t: p.seen.t, g: [...p.seen.g], b: [...p.seen.b] });
    if (s.phase === 'buy') { shop(s, p, i); return i; }
    if (!p.alive || s.phase !== 'live') { i.mx = i.my = 0; i.f = 0; return i; }
    const b = s.ball, up = p.team ? 1 : -1, goalY = p.team ? F.H : 0, ownY = F.H - goalY, has = b.by === p.id;
    const mates = s.ps.filter(q => q.team === p.team && q.alive), foes = s.ps.filter(q => q.team !== p.team && q.alive);
    m.wait = (m.wait || 0) - h;
    if (m.wait <= 0) {
      m.wait = k.think * (.8 + s.rnd() * .4);
      // Görülen en yakın rakip
      let e = null, bd = 1e9; if (p.blind < .3) for (const f of foes) { const d = hyp(f.x - p.x, f.y - p.y) - (f.id === b.by ? 160 : 0); if (d < bd && d < 860 && F.sees(s, p, f)) { bd = d; e = f; } }
      if (e && (!m.foe || m.foe !== e.id + 1)) { m.foe = e.id + 1; m.seen = s.time; m.off = (s.rnd() - .5) * 2 * k.err * 1.7; } else if (!e) m.foe = 0; else m.off = m.off * .8 + (s.rnd() - .5) * 2 * k.err * .55;
      // Görev dağılımı
      const own = b.by >= 0 && s.ps[b.by].team === p.team, field1 = mates.slice().sort((a, c) => hyp(a.x - b.x, a.y - b.y) - hyp(c.x - b.x, c.y - b.y));
      const last = mates.slice().sort((a, c) => Math.abs(a.y - ownY) - Math.abs(c.y - ownY))[0], keeper = mates.length > 1 && last === p && field1[0] !== p && !(own && Math.abs(b.y - ownY) > 900);
      if (has) m.to = [F.clamp(p.x, 260, 740), goalY - up * 150];
      else if (keeper) m.to = [F.clamp(500 + (b.x - 500) * .45, 400, 600), ownY + up * 110];
      else if (!own && field1.find(q => q !== last || mates.length < 3) === p || (!own && field1[0] === p)) { const l = b.by < 0 ? Math.min(.5, hyp(b.x - p.x, b.y - p.y) / 700) : 0; m.to = [b.x + b.vx * l, b.y + b.vy * l]; }
      else if (own) { if (!m.spot || s.time > m.spotT) { m.spotT = s.time + 1.8; const c = s.ps[b.by]; m.spot = [F.clamp(c.x + (c.x < 500 ? 1 : -1) * (180 + s.rnd() * 260), 70, 930), F.clamp(c.y + up * (90 + s.rnd() * 260), 130, F.H - 130)]; } m.to = m.spot; }
      else { const o = HOME[p.id >> 1]; m.to = p.team ? [F.W - o[0], F.H - o[1]] : o; }

      if (has && !m.kick) {
        const d = Math.abs(p.y - goalY); let shot = null, sc = 0;
        if (d < 640) for (const gx of [405, 440, 470, 500, 530, 560, 595]) { if (!F.clear(p.x, p.y, gx, F.clamp(goalY, 1, F.H - 1), F.BR + 1)) continue; const gap = Math.min(200, ...foes.map(f => { const L = hyp(gx - p.x, goalY - p.y) || 1, t = ((f.x - p.x) * (gx - p.x) + (f.y - p.y) * (goalY - p.y)) / L; return t < 0 || t > L ? 200 : Math.abs((f.x - p.x) * (goalY - p.y) - (f.y - p.y) * (gx - p.x)) / L; })); if (gap > sc) { sc = gap; shot = gx; } }
        if (shot !== null && (sc > 42 || d < 230)) m.kick = { a: Math.atan2(goalY - p.y, shot - p.x) + (s.rnd() - .5) * k.err * 1.3, c: F.clamp(d / 700, .45, 1) };
        else if (e && s.rnd() < .5) { const t = mates.filter(q => q !== p && (q.y - p.y) * up > -260 && hyp(q.x - p.x, q.y - p.y) > 130 && hyp(q.x - p.x, q.y - p.y) < 720 && F.clear(p.x, p.y, q.x, q.y, F.BR + 2)).sort((a, c) => (c.y - a.y) * up)[0]; if (t) { const d2 = hyp(t.x - p.x, t.y - p.y); m.kick = { a: Math.atan2(t.y + t.vy * .3 - p.y, t.x + t.vx * .3 - p.x), c: F.clamp((d2 - 200) / 700, .12, .8) }; } }
      }
      if (e && !has && s.time - m.seen > k.react) {
        const d = hyp(e.x - p.x, e.y - p.y);
        if (p.tcool <= 0 && d < 120) i.t++;
        else if (s.rnd() < .05) { const q = p.inv[1] && d > 220 && d < 440 ? 1 : p.inv[0] && d > 210 && d < 430 ? 0 : -1; if (q >= 0) { i.g = [i.g[0] + 1, q]; i.d = d; } }
      }
      if (p.inv[2] && own && !has && Math.abs(p.y - goalY) < 750 && s.rnd() < .04) { i.g = [i.g[0] + 1, 2]; i.d = 330; }
      if (!e && p.ammo < F.GUNS[p.gun].mag * .4 && p.rel <= 0) i.r++;
      m.side = s.rnd() < .12 ? -(m.side || 1) : m.side || 1;
    }
    let [mx, my] = go(p, ...(m.to || [p.x, p.y]));
    const e = m.foe ? s.ps[m.foe - 1] : null; let want = Math.atan2(my, mx) || i.a, fire = 0;
    if (has) { if (m.kick) { want = m.kick.a; if (Math.abs(F.wrap(want - i.a)) < .06 || p.charge > 0) { fire = p.charge < m.kick.c ? 1 : 0; if (p.hold) fire = 0; if (!fire && p.charge > 0) m.kick = null; } } }
    else {
      m.kick = null;
      if (e && e.alive && p.blind < .3) {
        const d = hyp(e.x - p.x, e.y - p.y), g = F.GUNS[p.gun]; want = Math.atan2(e.y - p.y, e.x - p.x) + (m.off || 0);
        if (s.time - m.seen > k.react && Math.abs(F.wrap(want - i.a)) < .12 && d < g.range) fire = p.gun === 'tufek' && d > 420 ? (s.time * 2.2 + p.id) % 1 < .55 ? 1 : 0 : 1;
        // Çatışırken yana adımla; topa çok yakınsa yine topa git
        if (d < g.range * .85 && !(b.by < 0 && hyp(b.x - p.x, b.y - p.y) < 130)) { const c = Math.atan2(e.y - p.y, e.x - p.x) + 1.571 * m.side, w = p.gun === 'durbunlu' ? .1 : .75; mx = mx * (1 - w) + Math.cos(c) * w; my = my * (1 - w) + Math.sin(c) * w; }
      }
    }
    if (p.hold) fire = 0;
    i.a = F.wrap(i.a + F.clamp(F.wrap(want - i.a), -k.turn * h, k.turn * h)); i.mx = mx; i.my = my; i.f = fire; return i;
  }
  const NAMES = ['Volkan', 'Defne', 'Kaptan', 'Sarp', 'Ece', 'Bora'];
  return { think, NAMES, open, field, near };
})(typeof Funye !== 'undefined' ? Funye : require('./engine.js'));
if (typeof module !== 'undefined') module.exports = Botlar;
