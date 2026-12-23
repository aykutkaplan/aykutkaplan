const { test } = require('node:test'), A = require('node:assert'), G = require('../engine.js');
const at = (x, y) => y * G.N + x;
const blank = (tray, over = {}) => { const s = G.create('endless', 1); s.cells.fill(0); s.tray = tray; return Object.assign(s, over); };
const ringA = [[1,1],[2,1],[3,1],[3,2],[3,3]].map(p => at(...p)), ringB = [[2,3],[1,3],[1,2]].map(p => at(...p));

test('3x3 halka kapanır, içi ve çevresi boşalıp yeşerir', () => {
  const s = blank([5, 3, 4]); G.play(s, ringA); const e = G.play(s, ringB);
  A.deepEqual(e.inside, [at(2, 2)]); A.equal(e.ring.length, 8);
  A.equal(s.score, 8 + 10); A.equal(s.cells.filter(Boolean).length, 0); A.equal(s.green.filter(Boolean).length, 9);
});
test('çapraz boşluk halkayı kapatmaz', () => {
  const s = blank([2, 2, 2]); [[2,1],[1,2],[3,2]].forEach(p => s.cells[at(...p)] = G.WATER);
  A.equal(G.play(s, [at(2, 3), at(2, 4)]).inside.length, 0);
});
test('tahta kenarı duvar sayılmaz', () => {
  const s = blank([5, 3, 4]); A.equal(G.play(s, [at(0,1), at(1,1), at(1,0)]).inside.length, 0);
});
test('halkaya bağlı kuyruk yerinde kalır', () => {
  const s = blank([5, 3, 4]); s.cells[at(5, 1)] = G.WATER; s.cells[at(4, 1)] = G.WATER;
  G.play(s, ringA); G.play(s, ringB); A.equal(s.cells[at(5, 1)], G.WATER); A.equal(s.cells[at(4, 1)], G.WATER);
});
test('geçersiz çizimler reddedilir', () => {
  const s = blank([3, 3, 3]); s.cells[1] = G.ROCK;
  for (const p of [[0, 1, 2], [2, 3], [2, 3, 2], [2, 3, 11], [6, 7, 8]]) A.equal(G.play(s, p), null);
  A.equal(s.moves, 0);
});
test('tohum ve kaya çevrelenince bonus gelir, ikisi de kalkar', () => {
  const s = blank([5, 3, 4]); s.cells[at(2, 2)] = G.SEED; G.play(s, ringA); const e = G.play(s, ringB);
  A.equal(e.bloom, 40); A.equal(s.cells[at(2, 2)], G.EMPTY);
  const r = blank([5, 3, 4]); r.cells[at(2, 2)] = G.ROCK; G.play(r, ringA); G.play(r, ringB); A.equal(r.cells[at(2, 2)], G.EMPTY);
});
test('aynı tohum sayısı aynı oyunu verir', () => A.deepEqual(G.create('daily', 42), G.create('daily', 42)));
test('yer kalmayınca oyun biter', () => {
  const s = blank([2, 5, 5]); s.cells.fill(G.ROCK); s.cells[0] = s.cells[1] = 0;
  A.equal(G.play(s, [0, 1]).over, true);
});
