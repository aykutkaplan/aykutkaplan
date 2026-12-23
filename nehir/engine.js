// Nehir oyun kuralları. Ekran, ses ve zaman bilmez; durum düz JSON'dur.
const Nehir = (() => {
  const N = 7, CELLS = N * N;
  const EMPTY = 0, WATER = 1, ROCK = 2, SEED = 3;
  const DAILY_MOVES = 24, GOAL = 40; // GOAL: vadinin canlanması için yeşermesi gereken hücre

  const near4 = [], near8 = [];
  for (let i = 0; i < CELLS; i++) {
    const x = i % N, y = (i / N) | 0;
    near4[i] = []; near8[i] = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const a = x + dx, b = y + dy;
      if ((!dx && !dy) || a < 0 || b < 0 || a >= N || b >= N) continue;
      near8[i].push(b * N + a);
      if (!dx || !dy) near4[i].push(b * N + a);
    }
  }
  const onEdge = i => i % N === 0 || i % N === N - 1 || i < N || i >= CELLS - N;
  const drawable = v => v === EMPTY || v === SEED;

  // Rastgelelik durumun içinde: geri al ve günlük oyun aynı sonucu verir.
  function rand(s) {
    s.rng = (s.rng + 0x6D2B79F5) | 0;
    let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function dealDrops(s) {
    const w = s.level < 3 ? [[2, 2], [3, 4], [4, 4], [5, 3]]
      : s.level < 5 ? [[2, 1], [3, 3], [4, 4], [5, 4], [6, 1]]
      : [[2, 1], [3, 2], [4, 4], [5, 4], [6, 3]];
    const sum = w.reduce((a, b) => a + b[1], 0);
    s.tray = [0, 0, 0].map(() => {
      let r = rand(s) * sum;
      for (const [n, k] of w) if ((r -= k) < 0) return n;
      return 4;
    });
  }

  function put(s, kind) {
    const free = [];
    for (let i = 0; i < CELLS; i++) if (s.cells[i] === EMPTY && !(kind === SEED && onEdge(i))) free.push(i);
    if (!free.length) return -1;
    const c = free[(rand(s) * free.length) | 0];
    s.cells[c] = kind;
    return c;
  }

  function refill(s) {
    dealDrops(s);
    s.hands++;
    if (s.cells.filter(v => v === SEED).length < 2) put(s, SEED);
    const every = s.mode === 'daily' ? 3 : Math.max(1, 6 - s.level);
    if (s.hands > 2 && s.hands % every === 0) put(s, ROCK);
  }

  function create(mode, seed) {
    const s = { mode, seed, rng: seed | 0, cells: Array(CELLS).fill(EMPTY), green: Array(CELLS).fill(0),
      next: Array(CELLS).fill(-1), tray: [], hands: 0, level: 1, score: 0, combo: 0, sinceBloom: 9,
      moves: 0, flowers: 0, biggest: 0, bestCombo: 0, over: false };
    refill(s);
    return s;
  }

  // Dışarıdan çaprazlar dahil yürünür; ulaşılamayan kuru hücreler çevrelenmiştir.
  function enclosed(cells) {
    const out = new Uint8Array(CELLS), st = [];
    for (let i = 0; i < CELLS; i++) if (onEdge(i) && cells[i] !== WATER) { out[i] = 1; st.push(i); }
    while (st.length) for (const n of near8[st.pop()]) if (!out[n] && cells[n] !== WATER) { out[n] = 1; st.push(n); }
    const inside = [];
    for (let i = 0; i < CELLS; i++) if (!out[i] && cells[i] !== WATER) inside.push(i);
    return inside;
  }

  function validPath(s, path) {
    if (!s.tray.includes(path.length) || new Set(path).size !== path.length) return false;
    return path.every((c, i) => drawable(s.cells[c]) && (!i || near4[path[i - 1]].includes(c)));
  }

  function preview(s, path) {
    const c = s.cells.slice();
    for (const p of path) c[p] = WATER;
    return enclosed(c);
  }

  function hasPath(cells, len) {
    const seen = new Uint8Array(CELLS);
    const go = (c, left) => {
      if (left === 1) return true;
      seen[c] = 1;
      const ok = near4[c].some(n => !seen[n] && drawable(cells[n]) && go(n, left - 1));
      seen[c] = 0;
      return ok;
    };
    return cells.some((v, i) => drawable(v) && go(i, len));
  }
  const canMove = s => s.tray.some(n => n && hasPath(s.cells, n));

  // Hamleyi uygular; ekranın canlandıracağı olayı döndürür.
  function play(s, path) {
    if (s.over || !validPath(s, path)) return null;
    const slot = s.tray.indexOf(path.length);
    s.tray[slot] = 0;
    path.forEach((c, i) => { s.cells[c] = WATER; s.next[c] = i + 1 < path.length ? path[i + 1] : -1; });
    s.moves++; s.score += path.length; s.sinceBloom++;
    const ev = { slot, path, gain: path.length, inside: [], ring: [], seeds: 0, combo: 0, levelUp: 0, over: false };

    const inside = enclosed(s.cells);
    if (inside.length) {
      const ring = new Set();
      for (const c of inside) for (const n of near8[c]) if (s.cells[n] === WATER) ring.add(n);
      s.combo = s.sinceBloom <= 3 ? s.combo + 1 : 1;
      s.sinceBloom = 0;
      ev.seeds = inside.filter(c => s.cells[c] === SEED).length;
      const pts = (10 * inside.length * inside.length + 30 * ev.seeds) * s.combo;
      for (const c of [...inside, ...ring]) { s.cells[c] = EMPTY; s.next[c] = -1; s.green[c] = 1; }
      s.score += pts; s.flowers += inside.length;
      s.biggest = Math.max(s.biggest, inside.length); s.bestCombo = Math.max(s.bestCombo, s.combo);
      Object.assign(ev, { inside, ring: [...ring], combo: s.combo, bloom: pts, gain: path.length + pts });
      if (s.green.filter(Boolean).length >= GOAL) {
        ev.levelUp = 200 * s.level;
        s.score += ev.levelUp; s.level++;
        s.cells.fill(EMPTY); s.next.fill(-1); s.green.fill(0);
      }
    }
    if (s.tray.every(n => !n)) refill(s);
    s.over = ev.over = (s.mode === 'daily' && s.moves >= DAILY_MOVES) || !canMove(s);
    return ev;
  }

  return { N, CELLS, EMPTY, WATER, ROCK, SEED, DAILY_MOVES, GOAL, near4, near8, onEdge, drawable, create, play, preview, validPath, hasPath, canMove, enclosed };
})();
if (typeof module !== 'undefined') module.exports = Nehir;
