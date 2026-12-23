{
const G = Nehir, N = G.N, $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const KEY = 'nehir.v1';
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

// ---------- Kayıt ----------
let save = { mode: 'endless', games: {}, best: { endless: 0, day: 0, daily: 0 }, life: 0, sound: true, taught: false };
let s, undoTo = null, tut = 0, shownScore = 0;
function load(hot) {
  let d = hot && hot.save;
  try { d = d || JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (d && d.games) save = { ...save, ...d, best: { ...save.best, ...d.best } };
}
function store() {
  if (!tut) save.games[save.mode] = { s, undoTo };
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {}
}

// ---------- Ses ve titreşim ----------
let ac;
function wake() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume().catch(() => {}); } catch {} }
function tone(freq, at = 0, len = .25, vol = .12, type = 'triangle', to = freq) {
  if (!save.sound || !ac) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .02);
}
const PENTA = [0, 2, 4, 7, 9], note = k => 330 * 2 ** ((PENTA[k % 5] + 12 * Math.floor(k / 5)) / 12);
const buzz = p => { try { save.sound && navigator.vibrate && navigator.vibrate(p); } catch {} };

// ---------- Oyun akışı ----------
const clone = o => JSON.parse(JSON.stringify(o));
const free = () => { const g = G.create(save.mode, save.mode === 'daily' ? today() : (Math.random() * 2 ** 31) | 0); g.log = []; g.day = today(); return g; };
function start(fresh) {
  const g = save.games[save.mode];
  if (!fresh && g && !(save.mode === 'daily' && g.s.day !== today())) { s = g.s; undoTo = g.undoTo; }
  else { s = free(); undoTo = null; }
  tut = 0; path = []; shownScore = s.score; fx = []; greenAt.fill(0);
  store(); ui();
  if (s.over) finish();
}
function bank() {
  const b = save.best;
  if (s.mode === 'endless') b.endless = Math.max(b.endless, s.score);
  else if (b.day !== s.day) { b.day = s.day; b.daily = s.score; }
  else b.daily = Math.max(b.daily, s.score);
}
const at = (x, y) => y * N + x;
const TUT = [at(4, 3), at(4, 4), at(3, 4)];
function teach() {
  tut = 1; path = []; fx = []; greenAt.fill(0); s = G.create('endless', 7); s.log = [];
  s.cells.fill(0); s.tray = [3, 0, 0]; shownScore = 0;
  const p = [at(2, 4), at(2, 3), at(2, 2), at(3, 2), at(4, 2)];
  p.forEach((c, i) => { s.cells[c] = G.WATER; s.next[c] = i + 1 < p.length ? p[i + 1] : -1; });
  ui();
}

function commit(p) {
  const before = clone(s), ev = G.play(s, p);
  if (!ev) return false;
  const now = performance.now();
  if (!tut) { undoTo = s.usedUndo ? null : before; s.log.push(ev.inside.length); }
  tone(520, 0, .22, .16, 'sine', 170); buzz(12);
  const [hx, hy] = mid(p[p.length - 1]);
  fx.push({ k: 'ripple', x: hx, y: hy, t: now, d: 500 });
  if (ev.inside.length) bloom(ev, now, before);
  else if (tut === 1) { say('Halka açık kaldı. Boşluğu tamamla.'); setTimeout(() => tut === 1 && teach(), 900); return true; }
  if (tut === 1) { tut = 2; setTimeout(() => { save.taught = true; start(true); tip2 = 3; ui(); }, 1700); ui(); return true; }
  save.life += ev.inside.length; if (tip2) tip2--;
  if (ev.over) bank();
  store(); ui();
  if (ev.over) { locked = true; setTimeout(() => { locked = false; if (s.over) finish(); }, ev.inside.length ? 1500 : 900); }
  return true;
}
function bloom(ev, now, before) {
  let cx = 0, cy = 0;
  for (const c of ev.inside) { const [x, y] = mid(c); cx += x / ev.inside.length; cy += y / ev.inside.length; }
  const far = c => { const [x, y] = mid(c); return Math.hypot(x - cx, y - cy) / size; };
  for (const c of ev.ring) { fx.push({ k: 'evap', c, t: now + 120 + far(c) * 60, d: 420 }); if (!before.green[c]) greenAt[c] = now + 260 + far(c) * 70; }
  for (const c of ev.inside) { fx.push({ k: 'flower', c, t: now + far(c) * 90, d: 1500 }); if (!before.green[c]) greenAt[c] = now + 100; }
  if (!calm.matches) for (let i = 0; i < Math.min(60, 14 + ev.inside.length * 8); i++) {
    const a = Math.random() * 6.28, v = .02 + Math.random() * .1;
    fx.push({ k: 'petal', x: cx, y: cy, vx: Math.cos(a) * v * size, vy: Math.sin(a) * v * size - .05 * size, r: a, t: now + 80, d: 800 + Math.random() * 600, h: i % 3 });
  }
  fx.push({ k: 'text', x: cx, y: cy, s: '+' + ev.bloom, t: now + 60, d: 1300 });
  const n = 4 + Math.min(6, ev.inside.length);
  for (let i = 0; i < n; i++) tone(note(i + 2 * Math.min(4, ev.combo - 1)), .06 + i * .07, .5, .11);
  buzz([20, 40, 30]);
  if (ev.levelUp) {
    for (let c = 0; c < G.CELLS; c++) fx.push({ k: 'valley', c, t: now + 500 + far(c) * 90, d: 1800 });
    say(`Vadi canlandı! +${ev.levelUp}`, 2600);
    for (let i = 0; i < 10; i++) tone(note(i), .7 + i * .09, .7, .12);
  } else if (ev.combo > 1) say(`${ev.combo}. halka peş peşe, puan ${ev.combo} katı`);
}
function finish() {
  const day = s.mode === 'daily', b = day ? save.best.daily : save.best.endless;
  $('oTitle').textContent = day && s.moves >= G.DAILY_MOVES ? 'Günlük tamam' : 'Yer kalmadı';
  $('oScore').textContent = s.score.toLocaleString('tr');
  $('oBest').textContent = s.score >= b ? (day ? 'Bugünkü en iyi sonucun!' : 'Yeni rekorun!') : `${day ? 'Bugünkü en iyin' : 'Rekorun'}: ${b.toLocaleString('tr')}`;
  $('oStats').textContent = `${s.log.filter(Boolean).length} halka, en büyüğü ${s.biggest} kare`;
  $('strip').textContent = day ? strip() : ''; $('strip').hidden = !day;
  $('oUndo').hidden = !undoTo; $('share').textContent = 'Sonucu kopyala';
  if (!$('over').open) $('over').showModal();
}
const strip = () => s.log.map(n => n ? '🌸' : '🟦').join('');
function undo() {
  if (!undoTo || locked || tut) return;
  save.life = Math.max(0, save.life - (s.flowers - undoTo.flowers));
  s = undoTo; s.usedUndo = true; undoTo = null; fx = []; greenAt.fill(0); shownScore = s.score;
  if ($('over').open) $('over').close();
  tone(300, 0, .2, .1, 'sine', 480); store(); ui();
}

// ---------- Arayüz ----------
let tip2 = 0, toastT, locked = false;
function say(t, ms = 1700) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), ms); }
const DROP = '<svg viewBox="0 0 64 78" aria-hidden="true"><path d="M32 3C40 20 60 32 60 50A28 26 0 0 1 4 50C4 32 24 20 32 3Z" fill="#075f72"/><path d="M32 9C39 23 55 34 55 49A23 21 0 0 1 9 49C9 34 25 23 32 9Z" fill="#12a5ba"/><path d="M17 45Q18 35 26 28" fill="none" stroke="#c9fbff" stroke-width="5" stroke-linecap="round"/></svg>';
function ui() {
  const day = s.mode === 'daily', g = s.green.filter(Boolean).length, b = day ? (save.best.day === today() ? save.best.daily : 0) : save.best.endless;
  $('best').textContent = tut ? 'Alıştırma' : day ? `Bugünkü en iyin ${b.toLocaleString('tr')}` : `Rekor ${b.toLocaleString('tr')}`;
  $('goalT').textContent = day ? `Hamle ${s.moves} / ${G.DAILY_MOVES}` : `${s.level}. vadi, ${g} / ${G.GOAL} yeşil`;
  $('goalB').style.width = (day ? s.moves / G.DAILY_MOVES : g / G.GOAL) * 100 + '%';
  $('mEndless').setAttribute('aria-pressed', !day); $('mDaily').setAttribute('aria-pressed', day);
  $('tray').innerHTML = s.tray.map(n => `<div class="drop ${!n ? 'used' : G.hasPath(s.cells, n) ? '' : 'stuck'}" data-n="${n}">${DROP}<b>${n || ''}</b></div>`).join('');
  $('undo').disabled = !undoTo || !!tut; $('undo').textContent = s.usedUndo ? 'Geri alındı' : 'Geri al';
  $('fresh').textContent = tut ? 'Alıştırmayı geç' : 'Yeni oyun';
  $('sndOn').style.display = save.sound ? '' : 'none'; $('sndOff').style.display = save.sound ? 'none' : '';
  $('snd').setAttribute('aria-label', save.sound ? 'Sesi kapat' : 'Sesi aç');
  $('tip').textContent = tut === 1 ? 'Parmağını sürükle, 3 karelik nehirle halkayı kapat' : tut === 2 ? 'İşte bu! Çevrelediğin yer çiçek açtı' : tip2 ? 'Damladaki sayı, nehrin uzunluğu. Büyük halka çok daha fazla puan verir' : '';
  meadow();
}
const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
const turn = (a, b, c, k) => k < .4 ? mix(a, b, k / .4) : mix(b, c, (k - .4) / .6);
let meadowN = -1;
function meadow() {
  if (meadowN === save.life) return; meadowN = save.life;
  const k = 1 - Math.exp(-save.life / 150);
  $('h1s').setAttribute('fill', turn('#dd7650', '#dba550', '#8fbf62', k)); $('h2s').setAttribute('fill', turn('#b9502f', '#b8862f', '#4c9f58', k)); $('h3s').setAttribute('fill', turn('#7b2f22', '#6f5a17', '#1c6240', k));
  let h = '', r = 9; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < Math.min(180, save.life); i++) {
    const x = rnd() * 800, y = 610 + rnd() * 380, z = 3 + (y - 600) / 60, c = ['#ff5c97', '#fff3e6', '#ffd23e'][i % 3];
    h += `<g transform="translate(${x | 0} ${y | 0}) scale(${(z / 6).toFixed(2)})"><path d="M0 0V13" stroke="#12482f" stroke-width="2"/>${[0, 72, 144, 216, 288].map(a => `<circle r="4" cy="-4.500" transform="rotate(${a})" fill="${c}"/>`).join('')}<circle r="2.500" fill="#a33b12"/></g>`;
  }
  $('meadow').innerHTML = h;
}

// ---------- Çizim girdisi ----------
const cv = $('board'), cx2 = cv.getContext('2d');
let W = 300, pad = 10, size = 40, path = [], drawing = false, inside = [], cursor = at(3, 3), kb = false, fx = [];
const greenAt = Array(G.CELLS).fill(0);
const mid = c => [pad + (c % N + .5) * size, pad + (Math.floor(c / N) + .5) * size];
const maxLen = () => Math.max(...s.tray);
const busy = () => locked || s.over || tut === 2;
function touched() {
  const ok = s.tray.includes(path.length);
  inside = ok ? G.preview(s, path) : [];
  let hit = false;
  for (const d of $('tray').children) { const on = !hit && path.length > 0 && +d.dataset.n === path.length; d.classList.toggle('hit', on); hit = hit || on; }
}
function step(c) {
  const i = path.indexOf(c);
  if (i >= 0) { if (i < path.length - 1) { path.length = i + 1; tone(note(i), 0, .1, .05); touched(); } return true; }
  if (path.length >= maxLen() || !G.drawable(s.cells[c]) || (path.length && !G.near4[path[path.length - 1]].includes(c))) return false;
  path.push(c); tone(note(path.length - 1), 0, .16, .09); buzz(5); touched();
  return true;
}
// Hızlı kaydırmada atlanan kareleri doldurur.
function toward(c) {
  for (let g = 0; g < 14 && path.length; g++) {
    const l = path[path.length - 1]; if (l === c) return;
    if (path.includes(c)) { step(c); return; }
    const dx = c % N - l % N, dy = Math.floor(c / N) - Math.floor(l / N);
    const h = dx ? l + Math.sign(dx) : -1, v = dy ? l + Math.sign(dy) * N : -1;
    const o = Math.abs(dx) >= Math.abs(dy) ? [h, v] : [v, h];
    if (!o.some(n => n >= 0 && !path.includes(n) && step(n))) return;
  }
}
function cellAt(e, inset) {
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left - pad) / size, y = (e.clientY - r.top - pad) / size;
  const a = Math.floor(x), b = Math.floor(y);
  if (a < 0 || b < 0 || a >= N || b >= N || Math.abs(x - a - .5) > .5 - inset || Math.abs(y - b - .5) > .5 - inset) return -1;
  return at(a, b);
}
function end(ok) {
  drawing = false; const p = path; path = []; inside = [];
  if (ok && p.length && !commit(p)) {
    if (p.length > 1) { const o = [...new Set(s.tray.filter(Boolean))].sort(); say(`${p.length} uzunluğunda damlan yok. Elindekiler: ${o.join(', ')}`); }
    tone(200, 0, .14, .08, 'sine', 140);
  }
  touched();
}
let pid = null;
cv.addEventListener('pointerdown', e => {
  wake(); if (busy() || drawing && !kb) return;
  const c = cellAt(e, 0); if (c < 0) return;
  kb = false; path = []; drawing = true; pid = e.pointerId; try { cv.setPointerCapture(pid); } catch {}
  if (!step(c)) { drawing = false; tone(160, 0, .1, .06, 'sine', 120); }
});
cv.addEventListener('pointermove', e => {
  if (!drawing || kb || e.pointerId !== pid) return;
  const l = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  for (const q of l.length ? l : [e]) { const c = cellAt(q, .1); if (c >= 0) toward(c); }
});
cv.addEventListener('pointerup', e => { if (drawing && !kb && e.pointerId === pid) end(true); });
cv.addEventListener('pointercancel', e => { if (drawing && !kb && e.pointerId === pid) end(false); });
cv.addEventListener('keydown', e => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (d) {
    e.preventDefault(); const x = cursor % N + d[0], y = Math.floor(cursor / N) + d[1];
    if (x < 0 || y < 0 || x >= N || y >= N) return;
    if (!drawing || step(at(x, y))) cursor = at(x, y); kb = true;
  } else if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault(); wake(); if (busy()) return; kb = true;
    if (drawing) end(true); else { path = []; drawing = step(cursor); }
  } else if (e.key === 'Escape' && drawing) end(false);
});
cv.addEventListener('blur', () => { if (kb) { if (drawing) end(false); kb = false; } });

// ---------- Tahta çizimi ----------
const cracks = Array.from({ length: G.CELLS }, (_, i) => { let r = i * 7919 + 13; const f = () => (r = r * 16807 % 2147483647) / 2147483647; f(); return Array.from({ length: 8 }, f); });
const ro = new ResizeObserver(() => {
  const w = $('wrap'); W = Math.max(180, Math.floor(Math.min(w.clientWidth, w.clientHeight)));
  const d = Math.min(3, devicePixelRatio || 1); cv.style.width = cv.style.height = W + 'px'; cv.width = cv.height = W * d;
  cx2.setTransform(d, 0, 0, d, 0, 0); pad = W * .028; size = (W - 2 * pad) / N; frame(performance.now(), true);
});
const rr = (x, y, w, h, r, f) => { cx2.fillStyle = f; cx2.beginPath(); cx2.moveTo(x + r, y); cx2.arcTo(x + w, y, x + w, y + h, r); cx2.arcTo(x + w, y + h, x, y + h, r); cx2.arcTo(x, y + h, x, y, r); cx2.arcTo(x, y, x + w, y, r); cx2.closePath(); cx2.fill(); };
const disc = (x, y, r, f) => { cx2.fillStyle = f; cx2.beginPath(); cx2.arc(x, y, Math.max(0, r), 0, 7); cx2.fill(); };
function tile(c, green) {
  const [x, y] = mid(c), q = size, a = x - q / 2 + 1.5, b = y - q / 2 + 1.5, w = q - 3, k = cracks[c];
  rr(a, b, w, w, q * .18, green ? '#3f8f45' : '#b9603a'); rr(a, b, w, w - q * .07, q * .18, green ? '#69b954' : '#e08b57');
  cx2.lineWidth = q * .035; cx2.lineCap = 'round'; cx2.strokeStyle = green ? '#3f8f45' : '#c26f43'; cx2.beginPath();
  if (green) for (let i = 0; i < 3; i++) { const u = x + (k[i] - .5) * q * .6, v = y + (k[i + 3] - .5) * q * .5; cx2.moveTo(u - q * .05, v - q * .09); cx2.lineTo(u, v); cx2.lineTo(u + q * .05, v - q * .1); }
  else { const u = x + (k[0] - .5) * q * .3, v = y + (k[1] - .5) * q * .3; for (let i = 0; i < 3; i++) { const t = i * 2.1 + k[2] * 2; cx2.moveTo(u, v); cx2.lineTo(u + Math.cos(t) * q * .16, v + Math.sin(t) * q * .16); cx2.lineTo(u + Math.cos(t + .5) * q * .3, v + Math.sin(t + .5) * q * .3); } }
  cx2.stroke();
}
function rock(c) {
  const [x, y] = mid(c), q = size;
  cx2.fillStyle = '#42142a33'; cx2.beginPath(); cx2.ellipse(x + q * .04, y + q * .26, q * .36, q * .12, 0, 0, 7); cx2.fill();
  const p = (f, d) => { cx2.fillStyle = f; cx2.beginPath(); d.forEach(([a, b], i) => cx2[i ? 'lineTo' : 'moveTo'](x + a * q, y + b * q)); cx2.closePath(); cx2.lineJoin = 'round'; cx2.strokeStyle = f; cx2.lineWidth = q * .1; cx2.stroke(); cx2.fill(); };
  p('#5d4a5c', [[-.28, .2], [-.24, -.1], [-.04, -.26], [.18, -.18], [.29, .06], [.24, .22]]);
  p('#8d7788', [[-.22, .06], [-.19, -.08], [-.03, -.21], [.1, -.15], [0, .02]]);
}
function flower(x, y, r, col, turn = 0) {
  for (let i = 0; i < 5; i++) { const a = turn + i * 1.2566; disc(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, r * .46, col); }
  disc(x, y, r * .32, '#ffd23e');
}
function seed(c, t) {
  const [x, y] = mid(c), q = size, w = Math.sin(t / 500 + c) * q * .02;
  cx2.strokeStyle = '#2c6b38'; cx2.lineWidth = q * .07; cx2.beginPath(); cx2.moveTo(x, y + q * .28); cx2.quadraticCurveTo(x, y + q * .1, x + w, y - q * .02); cx2.stroke();
  cx2.fillStyle = '#3b9150'; for (const d of [-1, 1]) { cx2.beginPath(); cx2.ellipse(x + d * q * .13, y + q * .16, q * .13, q * .06, d * -.5, 0, 7); cx2.fill(); }
  cx2.fillStyle = '#b3134f'; cx2.beginPath(); cx2.ellipse(x + w, y - q * .1, q * .14, q * .18, 0, 0, 7); cx2.fill();
  cx2.fillStyle = '#ff5c97'; cx2.beginPath(); cx2.ellipse(x + w - q * .03, y - q * .12, q * .08, q * .14, .2, 0, 7); cx2.fill();
}
function water(on, t) {
  const lay = (w, col, dy) => {
    cx2.strokeStyle = col; cx2.fillStyle = col; cx2.lineWidth = size * w; cx2.lineCap = 'round'; cx2.lineJoin = 'round'; cx2.beginPath();
    for (let c = 0; c < G.CELLS; c++) if (on[c]) {
      const [x, y0] = mid(c), y = y0 + dy * size, R = c % N < N - 1 && on[c + 1], D = c + N < G.CELLS && on[c + N];
      cx2.moveTo(x, y); cx2.lineTo(x + .01, y);
      if (R) { cx2.moveTo(x, y); cx2.lineTo(x + size, y); }
      if (D) { cx2.moveTo(x, y); cx2.lineTo(x, y + size); }
      if (R && D && on[c + N + 1]) cx2.fillRect(x, y, size, size);
    }
    cx2.stroke();
  };
  lay(.84, '#075f72', .03); lay(.7, '#12a5ba', 0); lay(.42, '#35c6d6', -.03);
  cx2.strokeStyle = '#d9fdff'; cx2.lineWidth = size * .06;
  for (let c = 0; c < G.CELLS; c++) if (on[c] && s.next[c] >= 0 && on[s.next[c]]) {
    const [x, y] = mid(c), [u, v] = mid(s.next[c]), k = (t / 1100 + c * .37) % 1, e = Math.min(1, k + .22);
    cx2.globalAlpha = Math.sin(k * Math.PI) * .85; cx2.beginPath(); cx2.moveTo(x + (u - x) * k, y + (v - y) * k); cx2.lineTo(x + (u - x) * e, y + (v - y) * e); cx2.stroke();
  }
  cx2.globalAlpha = 1;
}
const pop = k => k < .6 ? 1.18 * Math.sin(k / .6 * 1.57) : 1.18 - .18 * (k - .6) / .4;
const clamp = v => Math.max(0, Math.min(1, v));
const label = (txt, x, y, px, fill = '#fff', line = '#42142a') => { cx2.font = `800 ${px}px "Baloo 2","Trebuchet MS",sans-serif`; cx2.textAlign = 'center'; cx2.textBaseline = 'middle'; cx2.lineJoin = 'round'; cx2.lineWidth = px * .22; cx2.strokeStyle = line; cx2.strokeText(txt, x, y); cx2.fillStyle = fill; cx2.fillText(txt, x, y); };

let raf;
function frame(now, once) {
  if (!s) return;
  const t = calm.matches ? 0 : now;
  cx2.clearRect(0, 0, W, W); rr(0, 0, W, W, 24, '#5a2028'); rr(3, 3, W - 6, W - 9, 21, '#74302f');
  const on = s.cells.map(v => v === G.WATER); for (const c of path) on[c] = true;
  for (let c = 0; c < G.CELLS; c++) tile(c, s.green[c] && now >= greenAt[c]);
  if (inside.length) for (const c of inside) { const [x, y] = mid(c), a = size * .47; cx2.globalAlpha = .6 + Math.sin(t / 130) * .2; rr(x - a, y - a, a * 2, a * 2, size * .18, '#ff5c97'); cx2.globalAlpha = 1; }
  water(on, t);
  for (let c = 0; c < G.CELLS; c++) { if (s.cells[c] === G.ROCK) rock(c); else if (s.cells[c] === G.SEED && !on[c]) seed(c, t); }
  if (path.length) {
    const ok = s.tray.includes(path.length), [hx, hy] = mid(path[path.length - 1]);
    cx2.strokeStyle = ok ? '#fff' : '#ffffff88'; cx2.lineWidth = size * .13; cx2.lineCap = cx2.lineJoin = 'round'; cx2.beginPath();
    path.forEach((c, i) => cx2[i ? 'lineTo' : 'moveTo'](...mid(c))); cx2.stroke();
    // Sayı, parmağın altında kalmasın diye yukarıda durur; üst sırada aşağı iner.
    const by = hy > size * 1.6 ? hy - size * 1.15 : hy + size * 1.15;
    disc(hx, hy, size * .2, '#fff'); disc(hx, by, size * .42, '#42142a'); disc(hx, by, size * .36, ok ? '#d81b66' : '#8a5560');
    label(path.length, hx, by + size * .03, size * .46, '#fff', 'transparent');
  }
  if (kb && document.activeElement === cv) { const [x, y] = mid(cursor); cx2.strokeStyle = '#fff'; cx2.lineWidth = 3; cx2.strokeRect(x - size * .44, y - size * .44, size * .88, size * .88); }
  if (tut === 1 && !drawing) {
    const k = calm.matches ? 1 : (now / 1900) % 1, u = clamp((k - .1) / .65) * (TUT.length - 1), i = Math.min(TUT.length - 2, Math.floor(u)), [a, b] = mid(TUT[i]), [c, d] = mid(TUT[i + 1]), f = u - i;
    cx2.setLineDash([size * .1, size * .2]); cx2.strokeStyle = '#fff'; cx2.lineWidth = size * .09; cx2.beginPath(); TUT.forEach((q, j) => cx2[j ? 'lineTo' : 'moveTo'](...mid(q))); cx2.stroke(); cx2.setLineDash([]);
    disc(a + (c - a) * f, b + (d - b) * f, size * .32, '#ffffff66'); disc(a + (c - a) * f, b + (d - b) * f, size * .2, '#fff');
  }
  fx = fx.filter(f => now < f.t + f.d);
  for (const f of fx) {
    const k = (now - f.t) / f.d;
    if (f.k === 'evap') { const [x, y] = mid(f.c), z = 1 - clamp(k); disc(x, y, size * .42 * z, '#12a5ba'); disc(x, y, size * .25 * z, '#7fe6ee'); continue; }
    if (k < 0) continue;
    cx2.globalAlpha = 1;
    if (f.k === 'ripple') { cx2.globalAlpha = 1 - k; cx2.strokeStyle = '#d9fdff'; cx2.lineWidth = 3; cx2.beginPath(); cx2.arc(f.x, f.y, size * (.3 + k * .8), 0, 7); cx2.stroke(); }
    else if (f.k === 'flower' || f.k === 'valley') { const [x, y] = mid(f.c); cx2.globalAlpha = clamp((1 - k) * 4); if (f.k === 'valley') tile(f.c, true); flower(x, y, size * .42 * pop(clamp(k * 5)), ['#ff5c97', '#fff3e6', '#ff8a5c'][f.k === 'valley' ? f.c % 3 : 0], k + f.c); }
    else if (f.k === 'petal') { const m = (now - f.t) / 16, q = 1 - .3 * k; cx2.globalAlpha = 1 - k; cx2.save(); cx2.translate(f.x + f.vx * m * q * .5, f.y + f.vy * m * q * .5 + k * k * size * 1.2); cx2.rotate(f.r + k * 5); cx2.fillStyle = ['#ff5c97', '#ffd1e0', '#ffd23e'][f.h]; cx2.beginPath(); cx2.ellipse(0, 0, size * .12, size * .06, 0, 0, 7); cx2.fill(); cx2.restore(); }
  }
  for (const f of fx) if (f.k === 'text' && now >= f.t) { const k = (now - f.t) / f.d; cx2.globalAlpha = clamp((1 - k) * 3); label(f.s, Math.max(size, Math.min(W - size, f.x)), Math.max(size * .6, f.y - k * size * .8), size * .75 * pop(clamp(k * 5))); }
  cx2.globalAlpha = 1;
  shownScore += (s.score - shownScore) * (calm.matches ? 1 : .16); if (Math.abs(s.score - shownScore) < 1) shownScore = s.score;
  const txt = Math.round(shownScore).toLocaleString('tr'); if ($('score').textContent !== txt) $('score').textContent = txt;
  if (!once) raf = requestAnimationFrame(q => frame(q));
}

// ---------- Düğmeler ----------
const stopDraw = () => { if (drawing) end(false); };
const mode = m => { stopDraw(); if (locked || (save.mode === m && !tut)) return; store(); save.mode = m; start(false); };
$('mEndless').onclick = () => mode('endless'); $('mDaily').onclick = () => mode('daily');
$('snd').onclick = () => { save.sound = !save.sound; wake(); tone(note(4)); store(); ui(); };
$('help').onclick = () => { stopDraw(); $('how').showModal(); }; $('howOk').onclick = () => $('how').close();
$('howTut').onclick = () => { $('how').close(); if (locked) return; store(); teach(); };
$('undo').onclick = () => { stopDraw(); undo(); }; $('oUndo').onclick = undo;
const renew = () => { if (!tut) bank(); start(true); };
$('fresh').onclick = () => { stopDraw(); if (locked) return; if (tut) { save.taught = true; start(false); } else if (s.moves && !s.over) $('ask').showModal(); else renew(); };
$('askYes').onclick = () => { $('ask').close(); renew(); }; $('askNo').onclick = () => $('ask').close();
$('again').onclick = () => { $('over').close(); renew(); };
$('share').onclick = async () => {
  const d = s.mode === 'daily', t = d ? `Nehir günlük ${String(s.day).replace(/(\d{4})(\d\d)(\d\d)/, '$3.$2.$1')}\n${s.score} puan\n${strip()}` : `Nehir: ${s.score} puan, ${s.level}. vadi`;
  try { await navigator.clipboard.writeText(t); $('share').textContent = 'Kopyalandı'; } catch { $('share').textContent = 'Kopyalanamadı'; }
};

const boot = hot => { load(hot); if (save.taught) start(false); else teach(); ro.observe($('wrap')); raf = requestAnimationFrame(q => frame(q)); };
const h = window.claude && window.claude.hot;
if (h && h.snapshot) h.snapshot(() => { store(); return { save }; });
if (h && h.ready) h.ready(boot); else boot(h && h.data);
}
