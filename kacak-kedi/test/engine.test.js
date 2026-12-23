const { test } = require('node:test'), A = require('node:assert'), K = require('../engine.js');
const run = (s, sec) => { const ev = []; for (let i = 0; i < sec * 120 && !s.over; i++) { K.step(s); ev.push(...s.ev); s.ev = []; } return ev.map(e => e.k); };
// Tek boşluklu, sade sahne
const flat = (over = {}) => { const s = K.create(1); s.b = [{ id: 0, x: -500, w: 780, top: 640 }, { id: 1, x: 480, w: 5000, top: 640 }]; for (const k of ['lines', 'awn', 'fishes', 'gulls', 'dogs']) s[k] = []; return Object.assign(s, over); };

test('oyuncu fırlatmadan kalabalık kıpırdamaz', () => { const s = flat(); run(s, 5); A.equal(s.over, null); A.equal(s.mob.x, -330); });
test('fırlayan kedi karşı çatıya iner', () => { const s = flat({ x: 260 }); K.launch(s, .7, -.7); const e = run(s, 1.5); A.ok(e.includes('land')); A.equal(s.on, 1); });
test('hava fırlayışı balık harcar, balık yoksa olmaz', () => {
  const s = flat({ fish: 1 }); K.launch(s, .3, -.9); run(s, .1); A.equal(s.fish, 1);
  A.equal(K.launch(s, .3, -.9), true); A.equal(s.fish, 0); A.equal(K.launch(s, .3, -.9), false);
});
test('Zeytin ilk hava fırlayışını bedava yapar', () => { const s = flat({ cat: 'zeytin', fish: 1 }); K.launch(s, .3, -.9); run(s, .1); K.launch(s, .3, -.9); A.equal(s.fish, 1); K.launch(s, .3, -.9); A.equal(s.fish, 0); });
test('duvara yapışır ve oradan bedava çatıya çıkar', () => {
  const s = flat({ st: 'air', x: 400, y: 740, vx: 400, vy: 10, fish: 0, started: true }); A.ok(run(s, .4).includes('splat')); A.equal(s.st, 'cling');
  A.equal(K.launch(s, .5, -.85), true); run(s, 1.2); A.equal(s.st, 'roof'); A.equal(s.on, 1);
});
test('çamaşır ipi zıplatır', () => { const s = flat({ st: 'air', x: 380, y: 600, vx: 50, vy: 100, started: true }); s.lines = [{ x: 280, y: 685, x2: 480, y2: 685 }]; A.ok(run(s, .3).includes('bounce')); A.ok(s.vy < 0); });
test('tente kaydırıp ileri atar', () => { const s = flat({ st: 'air', x: 310, y: 660, vx: 0, vy: 100, started: true }); s.awn = [{ x: 280, y: 735, x2: 368, y2: 775 }]; const e = run(s, 1.2); A.ok(e.includes('slide')); A.equal(s.on, 1); A.equal(s.st, 'roof'); });
test('sokağa düşünce balık varsa kurtulur, yoksa biter', () => {
  const s = flat({ st: 'air', x: 380, y: 850, vx: 0, vy: 300, fish: 3, started: true }); A.ok(run(s, .4).includes('save')); A.equal(s.fish, 0); A.equal(K.saveCost(s), 6);
  const z = flat({ st: 'air', x: 380, y: 850, vx: 0, vy: 300, fish: 2, started: true }); run(z, .4); A.equal(z.over, 'street');
});
test('duran kediyi kalabalık yakalar', () => { const s = flat({ fish: 0, started: true }); run(s, 10); A.equal(s.over, 'mob'); });
test('uyuyan köpek uyanınca kalabalık hızlanır', () => { const s = flat({ started: true }); s.dogs = [{ x: 150, y: 640, b: 0, awake: 0 }]; A.ok(run(s, .1).includes('dog')); A.ok(s.mob.rage > 4); });
