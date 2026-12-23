{
const K = Kedi, A = Art, $ = id => document.getElementById(id), cv = $('game'), g = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)'), KEY = 'kedi.v1', H = 1000;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), num = n => Math.round(n).toLocaleString('tr');
let save = { best: 0, total: 0, cat: 'tekir', sound: true, runs: 0, airTip: 0 };
let s, mode = 'ready', W = 500, VH = 1000, sc = 1, cam = { x: 0, y: 0 }, shake = 0, stop = 0, fx = [], squash = 0, aimP = null, aimT = 0, kbd = false, ka = -.8, kp = .8, overAt = 0, clock = 0, hint = 0;
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

// ---------- Ses ----------
let ac; const wake = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume().catch(() => {}); } catch {} };
function tone(f, to, len, vol = .12, type = 'triangle', at = 0) {
  if (!save.sound || !ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + .01); v.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len + .02);
}
function meow(k = 1, len = .4, vol = .16) {
  if (!save.sound || !ac) return; const t = ac.currentTime, o = ac.createOscillator(), b = ac.createBiquadFilter(), v = ac.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(430 * k, t); o.frequency.linearRampToValueAtTime(760 * k, t + len * .35); o.frequency.linearRampToValueAtTime(400 * k, t + len);
  b.type = 'bandpass'; b.Q.value = 3.5; b.frequency.setValueAtTime(700, t); b.frequency.linearRampToValueAtTime(1900, t + len * .4); b.frequency.linearRampToValueAtTime(800, t + len);
  v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(vol * 1.8, t + .05); v.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(b).connect(v).connect(ac.destination); o.start(t); o.stop(t + len + .02);
}
function hiss(len, vol, f = 900) {
  if (!save.sound || !ac) return; const n = ac.sampleRate * len | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const o = ac.createBufferSource(), q = ac.createBiquadFilter(), v = ac.createGain(); o.buffer = b; q.type = 'bandpass'; q.frequency.value = f; v.gain.value = vol; o.connect(q).connect(v).connect(ac.destination); o.start();
}
const buzz = p => { try { save.sound && navigator.vibrate && navigator.vibrate(p); } catch {} };

// ---------- Akış ----------
let sayT; const say = (t, ms = 1300) => { $('say').textContent = t; $('say').classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => $('say').classList.remove('on'), ms); };
function reset() { s = K.create((Math.random() * 2 ** 31) | 0, save.cat); mode = 'ready'; fx = []; aimP = null; shake = stop = squash = 0; cam.x = s.x - W * .3; cam.y = 0; hint = 0; $('say').classList.remove('on'); ui(); }
function pause(on) { if (on ? mode !== 'play' : mode !== 'pause') return; mode = on ? 'pause' : 'play'; aimP = null; if (on) say('Mola! Dokun, devam et', 1e8); else $('say').classList.remove('on'); ui(); }
function finish() {
  mode = 'over'; const p = K.score(s), first = save.total, rec = p > save.best; save.best = Math.max(save.best, p); if (rec) save.lastFar = s.far - 130; save.total += s.got; save.runs++; store();
  const open = Object.values(K.CATS).filter(c => c.need > first && c.need <= save.total);
  $('rWhy').textContent = s.over === 'street' ? 'Sokağa düştün!' : 'Enselendin!'; $('rScore').textContent = num(p);
  $('rBest').textContent = open.length ? `Yeni kedi açıldı: ${open.map(c => c.name).join(', ')}` : rec ? 'Yeni rekor!' : `Rekorun ${num(save.best)}, ${num(save.best - p)} puan kaldı`;
  $('rSplit').textContent = `${K.metres(s)} metre, elde kalan ${s.fish} balık`; ui();
}
function events() {
  for (const e of s.ev) {
    const puff = (n, c, v = 160, r = 9) => { if (!calm.matches) for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; fx.push({ k: 'p', x: e.x, y: e.y, vx: Math.cos(a) * v * Math.random(), vy: Math.sin(a) * v * Math.random() - 50, r: r * (.5 + Math.random() * .7), c: c[i % c.length], t: 0, d: .35 + Math.random() * .35 }); } };
    const text = (t, c = '#fff') => fx.push({ k: 't', x: e.x, y: e.y - 45, s: t, c, t: 0, d: .9 });
    if (e.k === 'launch' || e.k === 'air') { hiss(.18, .5, 1400); tone(240, 720, .16, .1); if (e.k === 'air') { meow(1.25, .22, .1); puff(10, ['#8fe3f2', '#fff'], 260, 7); if (!K.CATS[s.cat].free) text('-1 balık', '#8fe3f2'); } else puff(7, ['#f5e6cf']); buzz(14); }
    else if (e.k === 'land') { squash = clamp(e.hard / 800, .25, 1); tone(150, 70, .13, .2, 'sine'); puff(6, ['#f5e6cf'], 130); if (e.hard > 700) shake = Math.max(shake, 5); buzz(8); }
    else if (e.k === 'bounce') { tone(180, 620, .28, .16, 'sine'); tone(270, 930, .22, .06, 'triangle', .03); text('Hop!'); buzz(18); }
    else if (e.k === 'slide') { tone(900, 300, .32, .08, 'sine'); hiss(.3, .25, 2500); }
    else if (e.k === 'splat') { squash = 1; hiss(.12, .9, 380); tone(130, 60, .16, .22, 'square'); shake = Math.max(shake, 4 + e.v / 130); stop = .05; text('Pat!', '#ffd84a'); buzz(30); }
    else if (e.k === 'fish') { const n = s.got % 6; tone(620 + n * 90, 940 + n * 120, .12, .12); fx.push({ k: 'f', x: e.x, y: e.y, t: 0, d: .45 }); puff(5, ['#8fe3f2', '#fff'], 150, 5); }
    else if (e.k === 'gull') { tone(1250, 720, .13, .1, 'sawtooth'); tone(1150, 650, .16, .1, 'sawtooth', .13); puff(16, ['#fff', '#dfe8ee'], 300, 8); text('+2 balık', '#8fe3f2'); stop = .06; shake = 5; buzz(25); }
    else if (e.k === 'dog') { for (const i of [0, .16, .32]) { tone(330, 140, .1, .2, 'square', i); } say('Köpek uyandı!'); shake = 6; }
    else if (e.k === 'chain') { say(`${e.n}'li zincir, +${e.bonus} balık!`); for (let i = 0; i < 4; i++) tone([523, 659, 784, 1047][i], [523, 659, 784, 1047][i], .22, .1, 'triangle', i * .06); }
    else if (e.k === 'save') { say(`${e.n} balık attın, kurtuldun!`, 1700); meow(1.4, .5); shake = 14; stop = .1; if (!calm.matches) for (let i = 0; i < Math.min(12, e.n * 2); i++) fx.push({ k: 'ff', x: e.x, y: e.y, vx: -100 - Math.random() * 300, vy: -300 - Math.random() * 400, t: 0, d: 1.1 }); buzz([40, 30, 40]); }
    else if (e.k === 'over') { overAt = clock; aimP = null; meow(.8, .7, .22); hiss(.35, .8, 300); shake = 18; buzz([60, 40, 90]); mode = 'fight'; setTimeout(() => mode === 'fight' && finish(), 1250); }
  }
  s.ev.length = 0;
}
function fire(dx, dy) { if (!K.launch(s, dx, dy)) return; if (mode === 'ready') { mode = 'play'; ui(); } if (s.ev.at(-1).k === 'air') save.airTip = 3; }

// ---------- Arayüz ----------
function ui() {
  $('title').hidden = mode !== 'ready'; $('score').parentNode.style.visibility = mode === 'ready' || mode === 'over' ? 'hidden' : ''; $('menu').hidden = !(mode === 'ready' || mode === 'over'); $('res').hidden = mode !== 'over'; $('pause').hidden = !(mode === 'play' || mode === 'pause');
  $('pOn').style.display = mode === 'pause' ? 'none' : ''; $('pOff').style.display = mode === 'pause' ? '' : 'none'; $('pause').setAttribute('aria-label', mode === 'pause' ? 'Devam et' : 'Duraklat');
  $('sOn').style.display = save.sound ? '' : 'none'; $('sOff').style.display = save.sound ? 'none' : ''; $('snd').setAttribute('aria-label', save.sound ? 'Sesi kapat' : 'Sesi aç');
  if ($('menu').hidden) return;
  $('cats').innerHTML = Object.entries(K.CATS).map(([id, c]) => { const ok = save.total >= c.need; return `<button data-c="${id}" class="${ok ? '' : 'lock'}" aria-pressed="${id === save.cat}"><canvas width="186" height="156"></canvas>${ok ? c.name : `${c.need - save.total} balık`}</button>`; }).join('');
  for (const b of $('cats').children) { const q = b.firstChild.getContext('2d'), ok = !b.classList.contains('lock'); q.scale(2.1, 2.1); A.cat(q, b.dataset.c, 47, 45, { pose: 'sit' }); if (!ok) { q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#70808c'; q.fillRect(0, 0, 186, 156); } }
  trait(save.cat);
}
const trait = id => { const c = K.CATS[id]; $('trait').textContent = save.total >= c.need ? `${c.name}: ${c.trait}` : `${c.name} için toplam ${c.need} balık yakala. ${c.trait}`; };
$('cats').onclick = e => { const b = e.target.closest('button'); if (!b) return; wake(); const id = b.dataset.c; if (save.total < K.CATS[id].need) { trait(id); tone(200, 150, .12, .1); return; } save.cat = id; store(); meow(id === 'gobek' ? .75 : id === 'duman' ? 1.3 : 1); if (mode === 'ready') s.cat = id; ui(); };
$('again').onclick = () => { wake(); reset(); cv.focus({ preventScroll: true }); };
$('snd').onclick = () => { save.sound = !save.sound; wake(); store(); ui(); meow(); };
$('pause').onclick = () => pause(mode === 'play');
document.addEventListener('visibilitychange', () => document.hidden && pause(true));

// ---------- Girdi: ekranın herhangi bir yerinden geri çek ----------
const full = () => Math.min(130, Math.min(innerWidth, innerHeight) * .3);
const vec = () => { if (kbd) return [Math.cos(ka) * kp, Math.sin(ka) * kp]; if (!aimP) return null; const dx = (aimP.x0 - aimP.x) / full(), dy = (aimP.y0 - aimP.y) / full(), l = Math.hypot(dx, dy); return l < .13 ? null : [dx / Math.max(1, l), dy / Math.max(1, l)]; };
cv.addEventListener('pointerdown', e => {
  wake(); if (mode === 'pause') return pause(false);
  if (aimP || (mode !== 'ready' && mode !== 'play')) return;
  kbd = false; aimP = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; aimT = 0; try { cv.setPointerCapture(e.pointerId); } catch {}
  if (!K.canLaunch(s)) { say('Balık yok, havada fırlayamazsın', 900); tone(180, 120, .15, .1); }
});
cv.addEventListener('pointermove', e => { if (aimP && e.pointerId === aimP.id) { const o = vec(); aimP.x = e.clientX; aimP.y = e.clientY; const n = vec(); if (o && n && Math.abs(Math.hypot(...n) - Math.hypot(...o)) > .035) tone(170 + Math.hypot(...n) * 190, 180 + Math.hypot(...n) * 200, .04, .035, 'square'); } });
cv.addEventListener('pointerup', e => { if (!aimP || e.pointerId !== aimP.id) return; const v = vec(); aimP = null; if (v) fire(...v); });
cv.addEventListener('pointercancel', () => { aimP = null; });
addEventListener('keydown', e => {
  if (e.target.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
  if (e.key === 'p' || e.key === 'P') return pause(mode === 'play');
  const d = { ArrowUp: [0, -.09], ArrowDown: [0, .09], ArrowRight: [.07, 0], ArrowLeft: [-.07, 0] }[e.key];
  if (d) { e.preventDefault(); if (!kbd) aimT = 0; kbd = true; ka = clamp(ka + d[1], -3, .9); kp = clamp(kp + d[0], .2, 1); }
  else if (e.key === ' ' && !e.repeat) { e.preventDefault(); wake(); if (mode === 'pause') pause(false); else if (mode === 'over') reset(); else if (mode === 'ready' || mode === 'play') { if (kbd) { fire(...vec()); kbd = false; } else { kbd = true; aimT = 0; } } }
});

// ---------- Döngü ----------
const ro = new ResizeObserver(() => { const w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; sc = Math.min(h / H, w / 450); W = w / sc; VH = h / sc; g.setTransform(d * sc, 0, 0, d * sc, 0, 0); if (s && mode === 'ready') cam.x = s.x - W * .3; });
let last = 0, acc = 0;
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(.034, (now - last) / 1000 || 0); last = now; if (!s) return;
  if (mode !== 'pause') {
    clock += dt; const v = vec(), aiming = !!v && K.canLaunch(s);
    if (mode === 'ready' || mode === 'play') {
      // Nişan alırken zaman yavaşlar; bekledikçe yavaşlık azalır, böylece sonsuza dek beklenemez.
      let k = 1; if (aiming) { aimT += dt; k = clamp((s.st === 'air' ? .1 : .3) + Math.max(0, aimT - 1.1) * .5, 0, .85); }
      if (stop > 0) stop -= dt; else { acc += dt * k; while (acc >= K.DT) { acc -= K.DT; K.step(s); if (s.over) break; } }
      events();
      if (mode === 'play' && save.runs < 3 && save.airTip < 3 && !hint && s.st === 'air' && s.fish > 0 && s.stT > .22 && K.metres(s) > 3) { hint = 1; save.airTip++; say('Havada da çekebilirsin, 1 balık harcar', 2300); }
    }
    squash = Math.max(0, squash - dt * 5); shake *= Math.exp(-dt * 9);
    for (const f of fx) { f.t += dt; if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += (f.k === 'ff' ? 1100 : 260) * dt; } } fx = fx.filter(f => f.t < f.d);
    const look = aiming ? v[0] * W * .14 : clamp(s.vx * .12, -40, 90), e = 1 - Math.exp(-dt * 7);
    cam.x += (s.x - W * .3 + look - cam.x) * e; cam.y += (Math.min(0, s.y - (H - VH) - 230) - cam.y) * e;
  }
  draw();
}
function draw() {
  const t = clock, sh = calm.matches ? 0 : shake, oy = VH - H; A.sky(g, W, VH, cam.x, t);
  g.save(); g.translate(-cam.x + Math.sin(t * 90) * sh, oy - cam.y + Math.cos(t * 77) * sh);
  const x0 = cam.x - 60, x1 = cam.x + W + 60, S = K.STREET, vis = o => o.x < x1 && (o.x2 || o.x + (o.w || 0)) > x0;
  A.box(g, x0, S - 40, W + 120, 40, '#cdb99d');
  for (const b of s.b) if (vis(b)) A.building(g, b, S);
  A.box(g, x0, S, W + 120, 200 - cam.y, '#7d7391'); A.box(g, x0, S, W + 120, 9, '#fbeeda'); g.fillStyle = '#6a6080'; for (let x = Math.floor(x0 / 70) * 70; x < x1; x += 70) g.fillRect(x, S + 32, 38, 7);
  { const x = 130 + (save.lastFar || 0); if (save.lastFar && x > x0 && x < x1) { g.setLineDash([12, 12]); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, -400); g.lineTo(x, S); g.stroke(); g.setLineDash([]); } }
  for (const l of s.lines) if (vis(l)) A.line(g, l, s.t); for (const a of s.awn) if (vis(a)) A.awning(g, a, s.t);
  for (const d of s.dogs) if (vis(d)) { if (!d.awake) A.dog(g, d, t); else { const u = s.t - d.awake; if (u < .8) A.dog(g, d, t); } }
  for (const f of s.fishes) if (!f.got && vis(f)) A.fish(g, f.x, f.y + Math.sin(t * 3 + f.x) * 4, 1.1, t);
  for (const q of s.gulls) if (!q.gone && vis(q)) A.gull(g, q.x, q.y + Math.sin(s.t * 2 + q.p) * 14, t);

  const m = s.mob, v = (mode === 'ready' || mode === 'play') && K.canLaunch(s) ? vec() : null;
  if (m.x > x0 - 20 && mode !== 'ready') { A.mob(g, m.x, S, t, s.t, calm.matches); if (m.rage) A.dog(g, { x: m.x + 14, y: S, awake: 1 }, t); }
  if (v) { const p = K.aim(s, ...v); p.forEach(([x, y], i) => A.el(g, x, y, 8 - i * .5, 8 - i * .5, 0, s.st === 'air' && !K.airFree(s) ? '#8fe3f2' : '#fff', 2)); }
  if (mode === 'fight' || mode === 'over') {
    const u = clock - overAt; if (mode === 'fight') { for (let i = 0; i < 11; i++) { const a = i * .571 + Math.floor(t * 14) * .7, r = 46 + 22 * Math.sin(i * 5 + t * 20); A.el(g, s.x + Math.cos(a) * r, s.y - 25 + Math.sin(a) * r * .7, 34, 30, 0, i % 3 ? '#f5e6cf' : '#fff', i % 3 ? 2 : 0); }
      const a = Math.floor(t * 7) * 2.1; A.cat(g, s.cat, s.x + Math.cos(a) * 62, s.y - 25 + Math.sin(a) * 45, { pose: 'fly', ang: a, scared: true, t }); g.save(); g.translate(s.x - Math.cos(a) * 70, s.y - 30); g.scale(.7, .7); A.person(g, Math.floor(t * 7) % 4, t); g.restore(); }
    else A.cat(g, s.cat, s.x, s.y, { pose: 'sit', t });
  } else {
    const fast = Math.hypot(s.vx, s.vy), pull = v ? Math.hypot(...v) : 0;
    if (s.st === 'air' && !calm.matches && fast > 650) { g.strokeStyle = '#ffffffb0'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); for (const o of [-14, 0, 14]) { const a = Math.atan2(s.vy, s.vx), x = s.x - Math.cos(a) * 60 - Math.sin(a) * o, y = s.y - Math.sin(a) * 60 + Math.cos(a) * o; g.moveTo(x, y); g.lineTo(x - Math.cos(a) * (35 + Math.abs(o)), y - Math.sin(a) * (35 + Math.abs(o))); } g.stroke(); }
    A.cat(g, s.cat, s.x, s.y, { pose: s.st === 'air' ? 'fly' : s.st === 'cling' ? 'cling' : s.st === 'slide' ? 'slide' : 'sit', ang: Math.atan2(s.vy, s.vx) * .8, stretch: clamp(fast / 1000, 0, 1), side: s.side, squash, pull, t, fish: s.fish > 0, scared: s.st === 'air' && s.vy > 620 });
  }
  for (const f of fx) { const k = f.t / f.d; g.globalAlpha = Math.min(1, (1 - k) * 2);
    if (f.k === 'p') A.el(g, f.x, f.y, f.r * (1 - k * .6), f.r * (1 - k * .6), 0, f.c, 1.5); else if (f.k === 'ff') A.fish(g, f.x, f.y, 1.2, t * 3); else if (f.k === 'f') A.fish(g, f.x, f.y - k * 60, 1.1 + k * .6, t);
    else { g.font = '30px "Lilita One","Arial Black",sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = A.INK; g.strokeText(f.s, f.x, f.y - k * 40); g.fillStyle = f.c; g.fillText(f.s, f.x, f.y - k * 40); g.textAlign = 'left'; } }
  g.globalAlpha = 1; g.restore();

  // Kalabalık ekran dışındayken uzaklığını gösterir.
  if (mode === 'play' && m.x < cam.x - 5) { const d = s.x - m.x, hot = clamp(1 - (d - 150) / 400, 0, 1), k = 1 + hot * .22 * Math.abs(Math.sin(t * 9)), y = VH - 330; g.save(); g.translate(52, y); g.scale(k, k); A.poly(g, [[-46, 0], [-28, -19], [-28, 19]], '#e5382c'); A.el(g, 0, 0, 35, 35, 0, hot > .5 ? '#e5382c' : '#fff'); g.save(); g.translate(-5, 17); g.scale(.72, .72); A.person(g, 0, 0); g.restore(); g.font = '23px "Lilita One",sans-serif'; g.textAlign = 'center'; g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = A.INK; const q = Math.max(1, Math.round(d / 50)) + ' m'; g.strokeText(q, 0, 54); g.fillStyle = '#fff'; g.fillText(q, 0, 54); g.textAlign = 'left'; g.restore(); }
  if (mode === 'ready' && !v) { // Çekme hareketini gösteren parmak
    const u = calm.matches ? .6 : t / 1.7 % 1, p = clamp(u * 1.8, 0, 1), cx = s.x - cam.x, cy = oy + s.y - cam.y, x = cx - 85 * p, y = cy + 66 * p; g.globalAlpha = u > .85 ? (1 - u) / .15 : 1;
    A.limb(g, [cx, cy, x, y], 6, '#ffd84a'); A.el(g, x, y, 17, 17, 0, '#fff'); g.globalAlpha = 1; }
  if (aimP && v) { const r = cv.getBoundingClientRect(), a = [(aimP.x0 - r.left) / sc, (aimP.y0 - r.top) / sc], b = [(aimP.x - r.left) / sc, (aimP.y - r.top) / sc]; g.globalAlpha = .75; A.limb(g, [...a, ...b], 6, '#ffd84a'); A.el(g, ...b, 16, 16, 0, '#fff'); g.globalAlpha = 1; }
  if (mode === 'pause') { g.fillStyle = '#2b1a3366'; g.fillRect(0, 0, W, VH); }
  const p = num(K.score(s)); if ($('score').textContent !== p) $('score').textContent = p; if ($('fishN').textContent !== '' + s.fish) $('fishN').textContent = s.fish;
  const c = K.saveCost(s), ct = s.fish >= c ? `Can hazır, ${c} balık` : `Can için ${c - s.fish} balık daha`; if ($('cost').textContent !== ct) { $('cost').textContent = ct; $('cost').classList.toggle('no', s.fish < c); }
}

function boot(d) {
  try { save = { ...save, ...(JSON.parse(localStorage.getItem(KEY)) || {}) }; } catch {}
  if (d && d.save) save = { ...save, ...d.save }; if (!K.CATS[save.cat]) save.cat = 'tekir';
  ro.observe(document.documentElement); reset();
  if (d && d.s && !d.s.over && d.s.started) { s = d.s; mode = 'play'; pause(true); }
  requestAnimationFrame(tick);
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ save, s }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
}
