const { test } = require('node:test'), A = require('node:assert'), F = require('../engine.js'), B = require('../bots.js');
const mk = (over = {}) => { const s = F.create({ rnd: () => .5 }); s.phase = 'live'; s.t = 60; s.ps.forEach((p, i) => { p.x = 60 + i * 60; p.y = p.team ? 60 : 1540; p.hold = false; p.grab = 0; }); s.ball.x = 940; s.ball.y = 800; return Object.assign(s, over); };
const inp = o => ({ ...F.idle(), ...o }), run = (s, i, sec) => { const k = []; let l = s.evId; for (let n = 0; n < sec * 60; n++) { F.step(s, i, 1 / 60); for (const e of s.ev) if (e[0] > l) { l = e[0]; k.push(e[2]); } } return k; };
const put = (p, x, y) => { p.x = x; p.y = y; };

test('harita: her açık hücre birbirine bağlı, simetrik', () => { const f = B.field(B.near(500, 800)); B.open.forEach((o, i) => { if (o) A.ok(f[i] < 9999, 'kopuk hücre ' + i); A.equal(o, B.open[B.open.length - 1 - i]); }); });
test('top ayağındayken ateş edilmez, düğme şut çeker', () => { const s = mk(); put(s.ps[0], 500, 800); s.ball.by = 0; const a = -1.57; run(s, { 0: inp({ f: 1, a }) }, .6); A.equal(s.ps[0].ammo, 12); A.ok(s.ps[0].charge > .7); A.ok(run(s, { 0: inp({ a }) }, .05).includes('kick')); A.ok(s.ball.vy < -700); });
test('yukarı kaleye giren top takım 0 a yazar', () => { const s = mk(); s.ball = { x: 500, y: 60, vx: 0, vy: -800, by: -1, last: 0, prev: -1 }; A.ok(run(s, {}, .3).includes('goal')); A.deepEqual(s.score, [1, 0]); A.equal(s.ps[0].g, 1); A.equal(s.last.why, 'gol'); });
test('kendi kalesine gol rakibe yazar', () => { const s = mk(); s.ball = { x: 500, y: 1540, vx: 0, vy: 800, by: -1, last: 0, prev: -1 }; run(s, {}, .3); A.deepEqual(s.score, [0, 1]); A.equal(s.ps[0].g, 0); });
test('mermi vurur, yelek azaltır, duvar durdurur', () => { const s = mk(); put(s.ps[0], 100, 1120); put(s.ps[1], 300, 1120); run(s, { 0: inp({ f: 1, a: 0 }) }, .02); A.equal(s.ps[1].hp, 85);
  const v = mk(); put(v.ps[0], 100, 1120); put(v.ps[1], 300, 1120); v.ps[1].arm = 100; run(v, { 0: inp({ f: 1, a: 0 }) }, .02); A.ok(v.ps[1].hp > 90); const w = mk(); put(w.ps[0], 100, 800); put(w.ps[1], 300, 800); run(w, { 0: inp({ f: 1, a: 0 }) }, .5); A.equal(w.ps[1].hp, 100); });
test('mermi boştaki topu iter', () => { const s = mk(); put(s.ps[0], 300, 800); s.ball.x = 500; run(s, { 0: inp({ f: 1, a: 0 }) }, .02); A.ok(s.ball.vx > 150); });
test('kayma topu ayaktan alır', () => { const s = mk(); put(s.ps[0], 400, 800); put(s.ps[1], 480, 800); s.ball.by = 1; run(s, { 0: inp({ t: 1, mx: 1 }) }, .2); A.notEqual(s.ball.by, 1); A.ok(s.ps[1].hp < 100); });
test('takım düşerse raund biter, yoldaki şut yine sayılır', () => { const s = mk(); s.ps.forEach(p => { if (!p.team) p.alive = false; }); run(s, {}, .1); A.deepEqual(s.score, [0, 1]); const z = mk(); z.ps.forEach(p => { if (!p.team) p.alive = false; }); z.ball = { x: 500, y: 300, vx: 0, vy: -900, by: -1, last: 0, prev: -1 }; run(z, {}, .6); A.deepEqual(z.score, [1, 0]); });
test('süre bitince top kimin yarısındaysa o kaybeder', () => { const s = mk(); s.t = .01; s.ball.y = 400; run(s, {}, .1); A.deepEqual(s.score, [1, 0]); });
test('ekonomi: para yetmezse alınmaz, ölen silahını kaybeder', () => { const s = F.create(); const p = s.ps[0]; A.equal(F.buy(p, 'tufek'), false); p.money = 3000; A.equal(F.buy(p, 'tufek'), true); A.equal(p.money, 300); F.reset(s); A.equal(p.gun, 'tufek'); p.alive = false; F.reset(s); A.equal(p.gun, 'tabanca'); });
test('sis görüşü keser', () => { const s = mk(); A.equal(F.sees(s, { x: 300, y: 1120 }, { x: 700, y: 1120 }), true); s.smokes.push({ x: 500, y: 1120, t: 1 }); A.equal(F.sees(s, { x: 300, y: 1120 }, { x: 700, y: 1120 }), false); });
test('ağ görüntüsü 4 KB altında, bozuk veri oyunu bozmaz', () => {
  let max = 0; const s = F.create({ skill: 2, names: Array(6).fill('ÇokUzunİsim14') }); for (let n = 0; n < 60 * 90; n++) { F.step(s, s.ps.map(p => B.think(s, p, 1 / 60)), 1 / 60); max = Math.max(max, Buffer.byteLength(JSON.stringify(F.pack(s)))); }
  A.ok(max < 3400, 'boyut ' + max); const u = F.unpack(JSON.parse(JSON.stringify(F.pack(s)))); A.equal(u.ps[3].hp, Math.round(s.ps[3].hp)); A.equal(F.unpack({ p: 1 }), null); A.equal(F.unpack(null), null);
  const c = F.cleanInput({ mx: 'x', my: 99, a: NaN, g: 5, b: ['a', {}] }); A.equal(c.my, 1); A.equal(c.mx, 0); A.equal(c.a, 0);
});
