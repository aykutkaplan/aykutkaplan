{
const F = Funye, D = Cizim, N = Ag, $ = id => document.getElementById(id), cv = $('game'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = F.clamp, hyp = Math.hypot, KEY = 'funye.v1', TN = ['Mavi', 'Turuncu'], esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let save = { nick: '', skill: 1, sound: true }; try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {} const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
const nick = () => (save.nick || 'Oyuncu').trim().slice(0, 14) || 'Oyuncu';

// mode: menu (arkada bot maçı) | lobby | solo | host | client
let mode = 'menu', s = F.create(), my = -1, slots = Array(6).fill(null), paused = false, target = null, heard = 0, W = 0, H = 0, sc = 1, cam = { x: 500, y: 800 }, lastEv = 0, clock = 0, fx = [], feed = [], shake = 0, blast = 0, touch = false, tab = false, bg = [], pred = null, ballRot = 0, hitT = Array(6).fill(0), kickT = Array(6).fill(0), poly = null, wait = 0;
let inp = F.idle();
const playing = () => mode === 'solo' || mode === 'host' || mode === 'client', flip = () => my >= 0 && my % 2 ? -1 : 1, meP = () => my >= 0 ? s.ps[my] : null;

// ---------- Ses ----------
let ac; const wake = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume().catch(() => {}); } catch {} };
const on = () => save.sound && ac && playing();
function tone(f, to, len, vol, type = 'sine', at = 0) { if (!on() || vol < .004) return; const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len); }
function noise(len, vol, f, q = .7, pw = 3) { if (!on() || vol < .004) return; const n = ac.sampleRate * len | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** pw; const o = ac.createBufferSource(), k = ac.createBiquadFilter(), v = ac.createGain(); o.buffer = b; k.type = 'bandpass'; k.frequency.value = f; k.Q.value = q; v.gain.value = vol; o.connect(k).connect(v).connect(ac.destination); o.start(); }
const GS = { tabanca: [.13, .5, 1500], makineli: [.08, .38, 2100], pompali: [.3, .9, 700], tufek: [.14, .62, 1100], durbunlu: [.5, 1, 800] };
const cheer = () => { noise(1.8, .5, 900, .5, 1.2); noise(1.4, .35, 1500, .6, 1); }, whistle = () => { for (const a of [0, .16]) tone(2350, 2300, a ? .4 : .1, .09, 'square', a); };
const buzz = p => { try { save.sound && navigator.vibrate && navigator.vibrate(p); } catch {} };

// ---------- Olaylar ----------
let sayT; function say(a, b = '', ms = 1700) { $('say').textContent = a; const m = document.createElement('small'); m.textContent = b; $('say').append(m); $('say').classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => $('say').classList.remove('on'), ms); }
const nm = i => { const p = s.ps[i]; return p ? `<span class="c${p.team}">${esc(p.name)}</span>` : 'Kimse'; };
const news = h => { feed.push([clock, h]); feed = feed.slice(-4); $('feed').innerHTML = feed.map(f => `<div>${f[1]}</div>`).join(''); };
const HOW = { bomba: 'Bomba', kayma: 'Kayma', top: 'Top' };
function events() {
  for (const e of s.ev) { if (e[0] <= lastEv) continue; lastEv = e[0]; const k = e[2], vol = (x, y) => clamp(1.15 - hyp(x - cam.x, y - cam.y) / 1100, .1, 1);
    const puff = (x, y, n, c, v = 200, r = 6) => { if (!calm.matches) for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = v * Math.random(); fx.push({ k: 'p', x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, r: r * (.5 + Math.random() * .7), c: c[i % c.length], t: 0, d: .25 + Math.random() * .4 }); } };
    if (k === 'shot') { const [, , , id, x, y, u, v, h] = e; fx.push({ k: 'shot', x, y, u, v, t: 0, d: .09, me: id === my }); if (!h) puff(u, v, 2, ['#e8c88d', '#fff4dc'], 110, 4); if (kickT[id] < clock - .02) { const q = GS[s.ps[id] ? s.ps[id].gun : 'tabanca']; noise(q[0], q[1] * vol(x, y) * .55, q[2]); if (id === my) { shake = Math.max(shake, s.ps[id].gun === 'durbunlu' || s.ps[id].gun === 'pompali' ? 7 : 2.5); } } kickT[id] = clock; }
    else if (k === 'hit') { hitT[e[3]] = clock; puff(e[5], e[6], 5, ['#ffd84a', '#fff'], 190, 5); if (e[4] === my) tone(1250, 900, .06, .12, 'triangle'); if (e[3] === my) { shake = 7; buzz(20); tone(150, 80, .1, .2); } }
    else if (k === 'kill') { const v = s.ps[e[4]]; news(`${nm(e[3])} <b>${esc(HOW[e[5]] || (F.GUNS[e[5]] || {}).name || '')}</b> ${nm(e[4])}`); if (v) { fx.push({ k: 'card', x: v.x, y: v.y, t: 0, d: 2.6 }); puff(v.x, v.y, 12, ['#fff', '#ecc98d'], 230, 9); } if (e[3] === my && e[4] !== my) { tone(700, 1100, .16, .16, 'triangle'); buzz([15, 30, 15]); } if (e[4] === my) say('Kırmızı kart!', 'Bu raund dışarıdasın', 1800); }
    else if (k === 'kick') { noise(.09, .8 * vol(e[4], e[5]), 260); tone(190, 70, .12, .3 * vol(e[4], e[5])); puff(e[4], e[5], 5, ['#6cb857', '#b98d4e'], 150); if (e[3] === my) buzz(15); }
    else if (k === 'bounce') tone(260, 120, .08, .14 * vol(e[3], e[4])); else if (k === 'pick') { tone(230, 160, .06, .12); if (e[3] === my) { buzz(10); if (!save.tip) { save.tip = 1; store(); say('Top sende!', touch ? 'Sağ parmağını çek, bırakınca şut' : 'Tıkla, tut, bırak: şut', 2600); } } }
    else if (k === 'block') tone(200, 90, .1, .25); else if (k === 'tackle') { noise(.25, .4 * vol(e[4], e[5]), 500); puff(e[4], e[5], 8, ['#6cb857', '#b98d4e'], 130); }
    else if (k === 'boom') { noise(.7, 1.1, 180, .5); fx.push({ k: 'boom', x: e[3], y: e[4], t: 0, d: .45 }); puff(e[3], e[4], 22, ['#ffd84a', '#f47a2c', '#6a5a48'], 420, 13); shake = 14 * vol(e[3], e[4]); }
    else if (k === 'flash') { fx.push({ k: 'flash', x: e[3], y: e[4], t: 0, d: .3 }); tone(3200, 2900, .5, .05); noise(.12, .6, 2600); } else if (k === 'smoke') noise(.9, .25, 1800, .4, 1); else if (k === 'throw') noise(.1, .2, 1200);
    else if (k === 'buy') { if (e[3] === my) { noise(.05, .5, 2400); tone(420, 640, .07, .1, 'square'); } }
    else if (k === 'whistle') { whistle(); say('Başla!', '', 800); } else if (k === 'goal') { cheer(); buzz([40, 40, 80]); fx.push({ k: 'conf', x: s.ball.x, y: clamp(s.ball.y, 0, F.H), t: 0, d: 1.6 }); shake = 9; }
    else if (k === 'round') { const w = e[3], mine = my >= 0 ? w === my % 2 : null, a = e[4] === 'gol' ? 'GOL!' : w < 0 ? 'Berabere' : `${TN[w]} aldı`; whistle(); if (w >= 0 && e[4] !== 'gol') tone(mine ? 440 : 330, mine ? 880 : 200, .4, .12, 'triangle');
      const who = s.ps[e[5]]; say(a, e[4] === 'gol' && who ? (who.team === w ? who.name : `${who.name}, kendi kalesine`) : e[4] === 'saf' ? `${TN[1 - w]} takım saf dışı` : e[4] === 'sure' ? `Süre bitti, top ${TN[1 - w].toLowerCase()} yarıdaydı` : 'Raund kimseye yazılmadı', 3000); if (e[4] === 'gol' && who) news(`${nm(e[5])} <b>Gol</b>`); }
    else if (k === 'over') { cheer(); setTimeout(() => s.phase === 'over' && playing() && panel(true), 900); }
  }
}

// ---------- Ekranlar ----------
function show(m) { mode = m; $('menu').hidden = m !== 'menu'; $('lobby').hidden = m !== 'lobby'; $('hud').hidden = !playing(); $('over').hidden = true; tab = false; $('tab').hidden = true; paused = false; $('say').classList.remove('on'); feed = []; $('feed').innerHTML = ''; sig = ''; }
function fresh(names) { s = F.create({ skill: save.skill, names }); lastEv = 0; fx = []; pred = null; inp = { ...F.idle(), a: flip() > 0 ? -1.57 : 1.57 }; aimCam(); }
const aimCam = () => { const p = meP(), u = flip(); cam = p ? { x: p.x, y: p.y + u * 150 } : { x: 500, y: 800 }; };
function solo() { my = 0; const n = Botlar.NAMES.slice(); n[0] = nick(); fresh(n); s.ps[0].bot = false; show('solo'); cv.focus(); }
function menu() { N.leave(); my = -1; fresh(Botlar.NAMES); s.skill = 1; show('menu'); drawRooms(N.ready ? N.rooms() : []); }
function table() { return `<table><thead><tr><th>Oyuncu</th><th>Düşürme</th><th>Düşme</th><th>Gol</th></tr></thead><tbody>${s.ps.slice().sort((a, b) => a.team - b.team || b.g * 2 + b.k - a.g * 2 - a.k).map(p => `<tr class="t${p.team}${p.id === my ? ' me' : ''}"><td>${esc(p.name)}</td><td>${p.k}</td><td>${p.dth}</td><td>${p.g}</td></tr>`).join('')}</tbody></table>`; }
function panel(end) { $('oT').textContent = end ? (my >= 0 && s.winner === my % 2 ? 'Kazandınız!' : 'Kaybettiniz') : 'Mola'; $('oTab').innerHTML = table(); $('again').hidden = mode === 'client' || !end; $('resume').hidden = !!end; $('oSnd').textContent = save.sound ? 'Sesi kapat' : 'Sesi aç'; $('over').hidden = false; paused = mode === 'solo'; stopInput(); }
const again = () => { if (mode === 'solo') return solo(); const n = slotNames(); fresh(n); s.ps.forEach((p, i) => { p.bot = !slots[i]; }); show('host'); };

// ---------- Online ----------
const nameOf = p => String(p.presence.n || 'Oyuncu').slice(0, 14), slotNames = () => slots.map((q, i) => { if (!q) return Botlar.NAMES[i]; if (q === N.me()) return nick(); const p = N.peers().find(o => o.peer === q); return p ? nameOf(p) : Botlar.NAMES[i]; });
let swaps = {};
function drawRooms(l) { $('rooms').innerHTML = l.map(r => `<button data-c="${r.code}"><span>${esc(r.name)} odası</span><span>${r.n}/6 katıl</span></button>`).join(''); }
function seat() { // yalnızca oda sahibi: gelenleri yerleştirir, gidenin yerine bot koyar
  const here = N.peers(), me = N.me(); if (!me) return;
  slots = slots.map(q => q && here.some(p => p.peer === q) ? q : null); if (!slots.includes(me)) { const f = slots.indexOf(null); slots[f < 0 ? 0 : f] = me; }
  for (const p of here) { if (!slots.includes(p.peer) && p.presence.n) { const c = t => slots.filter((q, i) => q && i % 2 === t).length, t = c(1) < c(0) ? 1 : 0, f = [t, t + 2, t + 4, 1 - t, 3 - t, 5 - t].find(i => !slots[i]); if (f !== undefined) { slots[f] = p.peer; swaps[p.peer] = p.presence.w | 0; } }
    if (mode === 'lobby' && p.peer !== me && (p.presence.w | 0) !== swaps[p.peer]) { swaps[p.peer] = p.presence.w | 0; swap(p.peer); } }
  my = slots.indexOf(me); if (mode === 'host') { const n = slotNames(); s.ps.forEach((p, i) => { const b = !slots[i]; if (b !== p.bot) { p.bot = b; p.ai = {}; p.name = n[i]; const q = N.peers().find(o => o.peer === slots[i]); if (q) { const c = F.cleanInput(q.presence.i); p.seen = { r: c.r, t: c.t, g: c.g, b: c.b }; } news(b ? `${esc(TN[i % 2])} takımda bir oyuncu ayrıldı` : `${nm(i)} katıldı`); } }); }
  N.advertise(nick(), slots.filter(Boolean).length);
}
function swap(q) { const i = slots.indexOf(q), t = 1 - i % 2, f = [t, t + 2, t + 4].find(j => !slots[j]); if (i < 0 || f === undefined) return; slots[f] = q; slots[i] = null; }
function drawLobby(sl, names) { for (const t of [0, 1]) $('l' + t).innerHTML = [0, 1, 2].map(k => { const i = k * 2 + t; return `<li>${sl[i] ? esc(names[i]) + (sl[i] === N.me() ? ' (sen)' : '') : 'Bot'}</li>`; }).join(''); }
N.onLobby = l => { $('net').hidden = !N.ready; $('net').style.display = N.ready ? 'grid' : 'none'; $('netNote').hidden = N.ready; if (!N.ready) noNet(); if (mode === 'menu') drawRooms(l); };
const noNet = () => { $('netNote').hidden = false; $('netNote').textContent = 'Online oyun bu görünümde kullanılamıyor. Claude hesabınla giriş yapıp sayfayı claude.ai üzerinden açman gerekir.'; };
N.onLost = () => { if (mode !== 'menu') { menu(); } $('netNote').hidden = false; $('netNote').textContent = 'Odayla bağlantı koptu.'; };
let hadHost = false;
N.onRoom = () => {
  if (N.isHost()) { seat(); if (mode === 'lobby') drawLobby(slots, slotNames()); return; }
  const h = N.hostPeer(); if (!h) { if (hadHost) { hadHost = false; menu(); $('netNote').hidden = false; $('netNote').textContent = 'Oda sahibi ayrıldı.'; } return; }
  hadHost = true; const d = h.presence, sl = Array.isArray(d.sl) ? d.sl : []; my = sl.indexOf(N.me());
  if (d.st === 'game') { const v = F.unpack(d.s); if (!v) return; heard = performance.now(); v.skill = 1; if (mode !== 'client') { s = v; lastEv = v.ev.length ? v.ev.at(-1)[0] : 0; fx = []; pred = null; inp = { ...F.idle(), a: flip() > 0 ? -1.57 : 1.57 }; aimCam(); show('client'); } else if (v.round < s.round || (s.phase === 'over' && v.phase !== 'over')) { $('over').hidden = true; lastEv = 0; pred = null; } target = v; }
  else { if (mode !== 'lobby') lobbyUI(); $('lNote').textContent = my < 0 ? 'Oda dolu ya da yerin ayrılıyor…' : 'Oda sahibinin maçı başlatması bekleniyor.'; drawLobby(sl, Array.isArray(d.nm) ? d.nm.map(v => String(v).slice(0, 14)) : []); }
};
function lobbyUI() { show('lobby'); $('lCode').textContent = N.code(); $('begin').hidden = !N.isHost(); $('lNote').textContent = N.isHost() ? 'Arkadaşın bu sayfayı açıp kodu yazsın ya da odanı listeden seçsin. Boş yerlerde bot oynar.' : 'Odaya bağlanılıyor…'; }
async function enter(code) {
  $('netNote').hidden = true; try { if (code) { if (!N.good(code)) throw 0; hadHost = false; await N.join(code); N.send({ n: nick(), w: 0, i: inp }); lobbyUI(); N.onRoom(); setTimeout(() => { if (mode === 'lobby' && !N.isHost() && !hadHost) { menu(); $('netNote').hidden = false; $('netNote').textContent = 'Bu kodla açık bir oda bulunamadı.'; } }, 6000); }
    else { slots = Array(6).fill(null); swaps = {}; await N.host(); N.send({ n: nick(), st: 'lobby' }); lobbyUI(); N.onRoom(); } }
  catch { menu(); $('netNote').hidden = false; $('netNote').textContent = code && !N.good(code) ? 'Oda kodu 5 karakter olmalı.' : 'Odaya girilemedi, tekrar dene.'; }
}
let sent = 0; function net(now) {
  if (mode === 'host' && now - sent > 48) { sent = now; N.send({ h: 1, n: nick(), st: 'game', sl: slots, s: F.pack(s) }); }
  else if (mode === 'lobby' && N.isHost() && now - sent > 250) { sent = now; seat(); drawLobby(slots, slotNames()); N.send({ h: 1, n: nick(), st: 'lobby', sl: slots, nm: slotNames(), s: null }); }
  else if (mode === 'client' && now - sent > 32) { sent = now; N.send({ n: nick(), i: { ...inp, a: +inp.a.toFixed(3), mx: +inp.mx.toFixed(2), my: +inp.my.toFixed(2), d: Math.round(inp.d), f: fireNow() } }); }
}

// ---------- Girdi ----------
const keys = {}, mouse = { x: 0, y: 0, down: false }, L = { id: null }, R = { id: null }; let tapUntil = 0;
const fireNow = () => inp.f || performance.now() < tapUntil ? 1 : 0;
const stopInput = () => { for (const k in keys) keys[k] = false; mouse.down = false; L.id = R.id = null; inp.f = 0; inp.mx = inp.my = 0; };
const hasBall = () => my >= 0 && s.ball.by === my;
function control() {
  const p = meP(), u = flip(); if (!p || !$('over').hidden) { inp.mx = inp.my = 0; inp.f = 0; return; }
  let mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), my_ = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  if (L.id !== null) { const l = hyp(L.dx, L.dy) || 1, q = Math.min(1, l / 46); if (l > 7) { mx = L.dx / l * q; my_ = L.dy / l * q; } }
  const l = Math.max(1, hyp(mx, my_)); inp.mx = mx / l * u; inp.my = my_ / l * u;
  if (touch) {
    if (R.id !== null) { const l2 = hyp(R.dx, R.dy); if (l2 > 9) { let a = Math.atan2(R.dy * u, R.dx * u); if (!hasBall()) { let b = .17; for (const q of s.ps) if (q.team !== p.team && q.alive && q.seenNow) { const w = Math.atan2(q.y - p.y, q.x - p.x), o = Math.abs(F.wrap(w - a)); if (o < b) { b = o; inp.aim = w; } } if (b < .17) a = inp.aim; } inp.a = a; } inp.f = l2 > (hasBall() ? 14 : 34) ? 1 : 0; }
    else { inp.f = 0; if (hyp(inp.mx, inp.my) > .2) inp.a = Math.atan2(inp.my, inp.mx); } inp.d = 340;
  } else { const x = W / 2 + (p.x - cam.x) * u * sc, y = H / 2 + (p.y - cam.y) * u * sc; inp.a = Math.atan2((mouse.y - y) * u, (mouse.x - x) * u); inp.d = clamp(hyp(mouse.x - x, mouse.y - y) / sc, 60, 430); inp.f = mouse.down ? 1 : 0; }
}
const act = { t: () => inp.t++, r: () => inp.r++, g: k => { const p = meP(); if (p && p.inv[k]) inp.g = [inp.g[0] + 1, k]; } };
const buy = k => { wake(); inp.b = [inp.b[0] + 1, k]; }, ready = () => { inp.y = s.round; };
const setTouch = v => { if (touch !== v) { touch = v; document.body.classList.toggle('touch', v); } };
cv.addEventListener('pointerdown', e => { wake(); if (!playing()) return; setTouch(e.pointerType === 'touch'); try { cv.setPointerCapture(e.pointerId); } catch {}
  if (!touch) { mouse.x = e.clientX; mouse.y = e.clientY; if (e.button === 0) { mouse.down = true; tapUntil = performance.now() + 60; } return; }
  const q = e.clientX < W * .45 ? L : R; if (q.id === null) Object.assign(q, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }); });
cv.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { mouse.x = e.clientX; mouse.y = e.clientY; if (playing()) setTouch(false); return; } for (const q of [L, R]) if (q.id === e.pointerId) { q.dx = e.clientX - q.x; q.dy = e.clientY - q.y; const l = hyp(q.dx, q.dy); if (l > 58) { q.x += q.dx * (1 - 58 / l); q.y += q.dy * (1 - 58 / l); q.dx *= 58 / l; q.dy *= 58 / l; } } });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (e.pointerType !== 'touch') { mouse.down = false; return; } for (const q of [L, R]) if (q.id === e.pointerId) q.id = null; });
cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('blur', stopInput);
const SHOP = ['makineli', 'pompali', 'tufek', 'durbunlu', 'yelek', 'bomba', 'flas', 'sis'];
addEventListener('keydown', e => { if (!playing() || e.target.tagName === 'INPUT') return; if (e.code === 'Escape') { e.preventDefault(); if (s.phase !== 'over') $('over').hidden ? panel(false) : resume(); return; } if (!$('over').hidden) return;
  if (e.code === 'Tab') { e.preventDefault(); tab = true; return; } if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = true; wake();
  if (e.code === 'Space') act.t(); if (e.code === 'KeyR') act.r(); if (e.code === 'KeyG') act.g(0); if (e.code === 'KeyF') act.g(1); if (e.code === 'KeyC') act.g(2); if (e.code === 'Enter' && s.phase === 'buy') ready(); const n = /^Digit([1-8])$/.exec(e.code); if (n && s.phase === 'buy') buy(SHOP[n[1] - 1]); });
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Tab') tab = false; });
const resume = () => { $('over').hidden = true; paused = false; cv.focus(); };
const tap = (id, f) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); wake(); if (e.pointerType === 'touch') setTouch(true); f(); }); tap('aT', act.t); tap('aR', act.r); for (const k of [0, 1, 2]) tap('a' + k, () => act.g(k));
$('nick').value = save.nick; $('nick').oninput = e => { save.nick = e.target.value.slice(0, 14); store(); };
const skillUI = () => { for (const b of $('skill').children) b.setAttribute('aria-pressed', +b.dataset.k === save.skill); }; $('skill').onclick = e => { if (e.target.dataset.k) { save.skill = +e.target.dataset.k; store(); skillUI(); } }; skillUI();
$('solo').onclick = () => { wake(); solo(); }; $('mk').onclick = () => { wake(); enter(''); }; $('joinF').onsubmit = e => { e.preventDefault(); wake(); enter($('code').value.trim().toUpperCase()); }; $('rooms').onclick = e => { const b = e.target.closest('button'); if (b) { wake(); enter(b.dataset.c); } };
let wc = 0; $('swap').onclick = () => { if (N.isHost()) { swap(N.me()); my = slots.indexOf(N.me()); drawLobby(slots, slotNames()); } else N.send({ w: ++wc }); }; $('begin').onclick = () => { seat(); again2(); }; const again2 = () => { mode = 'host'; again(); cv.focus(); };
$('lBack').onclick = menu; $('quit').onclick = menu; $('again').onclick = again; $('resume').onclick = resume; $('menuB').onclick = () => panel(false); $('top').onclick = () => { tab = !tab; }; $('ready').onclick = ready; $('oSnd').onclick = () => { save.sound = !save.sound; store(); $('oSnd').textContent = save.sound ? 'Sesi kapat' : 'Sesi aç'; };
$('guns').onclick = e => { const b = e.target.closest('button'); if (b) buy(b.dataset.i); };

// ---------- Gösterge ----------
let sig = '';
function hud() {
  const p = meP(), t = Math.max(0, Math.ceil(s.t)), T = [s.score, t, s.phase, p && [Math.ceil(p.hp), Math.ceil(p.arm), p.gun, p.ammo, p.rel > 0, p.money, p.inv, p.ready, p.tcool > 0], tab, touch].join('|'); if (T === sig) return; sig = T;
  $('s0').textContent = s.score[0]; $('s1').textContent = s.score[1]; $('clock').firstChild.data = `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`; $('clock').lastChild.textContent = s.phase === 'buy' ? 'Alışveriş' : `Raund ${s.round}`;
  $('tab').hidden = !tab; if (tab) $('tab').innerHTML = table(); if (!p) return;
  $('hp').textContent = p.alive ? Math.ceil(p.hp) + (p.arm > 0 ? ` +${Math.ceil(p.arm)}` : '') : 'Dışarıda'; $('hp').classList.toggle('low', p.hp < 35); $('gun').textContent = `${F.GUNS[p.gun].name} ${p.rel > 0 ? 'dolduruluyor' : `${p.ammo}/${F.GUNS[p.gun].mag}`}`; $('money').textContent = `${p.money} ₺`;
  F.NADES.forEach((k, i) => { $('a' + i).innerHTML = `<kbd>${'GFC'[i]}</kbd>${F.GEAR[k].name} ${p.inv[i]}`; $('a' + i).hidden = !p.inv[i]; }); $('aT').disabled = p.tcool > 0; $('acts').hidden = s.phase === 'buy' || !p.alive;
  const b = s.phase === 'buy'; $('shop').hidden = !b; if (!b) return; $('cash').textContent = `${p.money} ₺`; $('ready').disabled = p.ready; $('ready').textContent = p.ready ? 'Bekleniyor' : 'Hazırım';
  $('guns').innerHTML = SHOP.map((k, i) => { const w = F.GUNS[k], q = w || F.GEAR[k], n = F.NADES.indexOf(k), own = w ? p.gun === k : k === 'yelek' ? p.arm >= 100 : p.inv[n] >= q.max; return `<button data-i="${k}" class="${own ? 'own' : ''}" ${own || p.money < q.cost ? 'disabled' : ''}>${w ? D.svg(k) : D.icon[k]}${q.name}<em>${own ? 'Sende' : q.cost + ' ₺'}</em></button>`; }).join('');
}

// ---------- Çizim ----------
new ResizeObserver(() => { W = innerWidth; H = innerHeight; const d = Math.min(2, devicePixelRatio || 1); cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); sc = clamp(Math.min(W / 620, H / 800), .45, 1.5); if (W > H * 1.2) sc = clamp(H / 780, .45, 1.6); }).observe(document.documentElement);
function draw(dt) {
  const u = flip(), p = meP(), alive = p && p.alive, foc = alive ? p : s.ball, look = alive ? (touch ? 70 : clamp(inp.d * .35, 0, p.gun === 'durbunlu' ? 260 : 130)) : 0, K = 1 - Math.exp(-dt * 8);
  let tx = foc.x + Math.cos(inp.a) * look, ty = foc.y + Math.sin(inp.a) * look; const hw = W / 2 / sc, hh = H / 2 / sc, m = 120; tx = hw * 2 > F.W + m * 2 ? F.W / 2 : clamp(tx, hw - m, F.W + m - hw); ty = hh * 2 > F.H + m * 2 ? F.H / 2 : clamp(ty, hh - m, F.H + m - hh); if (s.phase === 'buy' && p) ty = clamp(p.y + u * 150, hh - m - 200, F.H + m + 200 - hh); cam.x += (tx - cam.x) * K; cam.y += (ty - cam.y) * K;
  const sh = calm.matches ? 0 : shake; shake *= Math.exp(-dt * 10);
  g.fillStyle = '#c99a5b'; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2 + Math.sin(clock * 91) * sh, H / 2 + Math.cos(clock * 83) * sh); g.scale(sc * u, sc * u); g.translate(-cam.x, -cam.y);
  const bi = u > 0 ? 0 : 1; bg[bi] = bg[bi] || D.field(u); g.drawImage(bg[bi], -D.M, -D.M);
  // Takım görüşü: rakip ancak bir arkadaşın onu görüyorsa çizilir
  for (const q of s.ps) q.seenNow = my < 0 || q.team === my % 2 || s.phase !== 'live' || s.ball.by === q.id || s.ps.some(a => a.team === my % 2 && a.alive && a.blind < 1 && F.sees(s, a, q));
  for (const f of fx) if (f.k === 'card') { const k = f.t / f.d; g.save(); g.translate(f.x, f.y); g.scale(u, u); g.globalAlpha = clamp((1 - k) * 3, 0, 1); const z = k < .08 ? k / .08 * 1.25 : 1; g.translate(0, -26 * Math.min(1, k * 8)); g.rotate(.15); g.scale(z, z); D.bar(g, -13, -19, 26, 38, '#d42a2a', 3); D.bar(g, -13, -19, 7, 38, '#f0564e'); g.restore(); }
  for (const n of s.nades) { const k = Math.min(1, n.t / .75), h = Math.sin(k * Math.PI) * 55; D.el(g, n.x, n.y, 8, 6, '#1f3b1866'); D.el(g, n.x, n.y - h * u, 9, 9, ['#4c6b3c', '#dfe5ea', '#8fa6b5'][n.type], 3); if (n.type === 0 && n.t > .75) { g.strokeStyle = '#d42a2a'; g.lineWidth = 3; g.beginPath(); g.arc(n.x, n.y, 170, 0, 7); g.stroke(); } }
  if (s.ball.by < 0) D.ball(g, s.ball.x, s.ball.y, ballRot);
  if (alive && playing()) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, 29, 0, 7); g.stroke();
    if (s.phase !== 'buy') { const c = Math.cos(p.a), q = Math.sin(p.a), ln = F.ray(p.x, p.y, c, q, hasBall() ? 260 + p.charge * 420 : Math.min(620, F.GUNS[p.gun].range)); g.strokeStyle = hasBall() ? '#ffffffcc' : '#ffffff55'; g.lineWidth = hasBall() ? 5 : 2; g.setLineDash(hasBall() ? [14, 12] : [6, 10]); g.beginPath(); g.moveTo(p.x + c * 48, p.y + q * 48); g.lineTo(p.x + c * ln, p.y + q * ln); g.stroke(); g.setLineDash([]); } }
  for (const q of s.ps) if (q.alive && q.seenNow) { D.player(g, q, { t: clock, u, ball: s.ball.by === q.id, hit: clamp(1 - (clock - hitT[q.id]) / .12, 0, .8), kick: clamp(1 - (clock - kickT[q.id]) / .09, 0, 1) }); if (s.ball.by === q.id) D.ball(g, s.ball.x, s.ball.y, ballRot); }
  for (const f of fx) { const k = f.t / f.d; g.globalAlpha = 1 - k;
    if (f.k === 'shot') { g.strokeStyle = f.me ? '#fff7c2' : '#ffe08a'; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(f.x + (f.u - f.x) * k * .7, f.y + (f.v - f.y) * k * .7); g.lineTo(f.u, f.v); g.stroke(); if (k < .5) D.el(g, f.x + (f.u - f.x) * .01, f.y + (f.v - f.y) * .01, 9, 9, '#ffd84a'); }
    else if (f.k === 'p') D.el(g, f.x, f.y, f.r * (1 - k * .5), f.r * (1 - k * .5), f.c); else if (f.k === 'boom') { D.el(g, f.x, f.y, 60 + 120 * k, 60 + 120 * k, '#ffd84a'); D.el(g, f.x, f.y, 95 * k + 25, 95 * k + 25, '#fff4dc'); } else if (f.k === 'flash') D.el(g, f.x, f.y, 90 + 220 * k, 90 + 220 * k, '#fff'); }
  g.globalAlpha = 1;
  if (alive && s.phase === 'live') { poly = D.sight(p.x, p.y); g.fillStyle = '#1a2a1470'; g.beginPath(); g.rect(-D.M, -D.M, F.W + D.M * 2, F.H + D.M * 2); poly.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill('evenodd'); }
  for (const c of s.smokes) { const k = Math.min(1, c.t * 2.5) * (c.t > 9 ? clamp((11 - c.t) / 2, 0, 1) : 1); g.globalAlpha = .93 * k; for (let i = 0; i < 9; i++) { const a = i * .7 + clock * .12, r = i ? 62 : 0; D.el(g, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, 58 * k, 58 * k, i % 2 ? '#dfe3e0' : '#c9cfcb'); } g.globalAlpha = 1; }
  g.restore();

  const S = (x, y) => [W / 2 + (x - cam.x) * u * sc, H / 2 + (y - cam.y) * u * sc], txt = (t, x, y, c, z = 14) => { g.font = `800 ${z}px "Saira Semi Condensed","Arial Narrow",sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = D.INK; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };
  if (playing()) for (const q of s.ps) if (q.alive && q.seenNow) { const [x, y] = S(q.x, q.y); if (q.id !== my) txt(q.name, x, y - 34 * sc - 5, q.team ? '#ffc7a3' : '#b5d6ff'); if (q.hp < 100) { D.bar(g, x - 18, y - 34 * sc - 1, 36, 5, '#0008', 1); D.bar(g, x - 18, y - 34 * sc - 1, 36 * q.hp / 100, 5, q.hp < 35 ? '#ff5a4a' : '#9be36b'); } if (q.id === my && q.charge > 0) { g.strokeStyle = D.INK; g.lineWidth = 11; g.beginPath(); g.arc(x, y, 38 * sc + 5, -1.57, 4.72); g.stroke(); g.strokeStyle = q.charge > .95 ? '#ff5a4a' : '#ffd84a'; g.lineWidth = 7; g.beginPath(); g.arc(x, y, 38 * sc + 5, -1.57, -1.57 + 6.28 * q.charge); g.stroke(); } }
  for (const f of fx) if (f.k === 'conf' && !calm.matches) { const [x, y] = S(f.x, f.y); for (let i = 0; i < 46; i++) { const a = i * 2.4, v = 90 + i * 37 % 260, q = f.t; g.globalAlpha = clamp((f.d - q) * 2, 0, 1); g.fillStyle = ['#ffd84a', '#2f86ea', '#f47a2c', '#fff', '#d42a2a'][i % 5]; g.save(); g.translate(x + Math.cos(a) * v * q, y + Math.sin(a) * v * q + 170 * q * q); g.rotate(q * 8 + i); g.fillRect(-5, -3, 10, 6); g.restore(); } g.globalAlpha = 1; }
  if (playing()) {
    if (alive && s.ball.by !== my) { const [x, y] = S(s.ball.x, s.ball.y), q = 34; if (x < q || y < 70 || x > W - q || y > H - 60) { const X = clamp(x, q, W - q), Y = clamp(y, 130, H - 80), a = Math.atan2(y - Y, x - X); D.el(g, X, Y, 17, 17, '#fff', 3); g.save(); g.translate(X, Y); g.scale(.8, .8); D.ball(g, 0, 0, 0); g.rotate(a); g.fillStyle = '#ffd84a'; g.beginPath(); g.moveTo(34, 0); g.lineTo(24, -8); g.lineTo(24, 8); g.fill(); g.restore(); } }
    // Radar
    const rw = 62, rh = 99, X = 8, Y = 8; D.bar(g, X, Y, rw, rh, '#3f7d33', 2); g.fillStyle = '#e8c88d'; const rq = (x, y) => u > 0 ? [X + x / F.W * rw, Y + y / F.H * rh] : [X + rw - x / F.W * rw, Y + rh - y / F.H * rh]; for (const [a, b, c, d] of F.WALLS) { const [x, y] = rq(u > 0 ? a : a + c, u > 0 ? b : b + d); g.fillRect(x, y, c / F.W * rw, d / F.H * rh); } for (const q of s.ps) if (q.alive && q.seenNow) { const [x, y] = rq(q.x, q.y); D.el(g, x, y, q.id === my ? 4 : 3, q.id === my ? 4 : 3, D.TEAM[q.team][0], q.id === my ? 1.5 : .8); } { const [x, y] = rq(s.ball.x, clamp(s.ball.y, 0, F.H)); D.el(g, x, y, 3, 3, '#fff', 1); }
    if (touch && alive && s.phase !== 'buy') for (const [q, x, y, c] of [[L, 78, H - 112, '#fff'], [R, W - 78, H - 112, hasBall() ? '#ffd84a' : '#ff8b6b']]) { const a = q.id !== null, X = a ? q.x : x, Y = a ? q.y : y; g.globalAlpha = a ? .55 : .35; D.el(g, X, Y, 56, 56, '#26221c'); g.globalAlpha = a ? .9 : .6; D.el(g, X + (a ? q.dx : 0), Y + (a ? q.dy : 0), 25, 25, c, 2); g.globalAlpha = 1; }
    else if (!touch && alive) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(mouse.x, mouse.y, 9, 0, 7); g.moveTo(mouse.x - 14, mouse.y); g.lineTo(mouse.x - 5, mouse.y); g.moveTo(mouse.x + 5, mouse.y); g.lineTo(mouse.x + 14, mouse.y); g.stroke(); }
    if (alive && p.blind > 0) { g.fillStyle = calm.matches ? `rgba(225,225,215,${Math.min(.95, p.blind)})` : `rgba(255,255,255,${Math.min(1, p.blind)})`; g.fillRect(0, 0, W, H); }
    if (mode === 'client' && performance.now() - heard > 2500) { g.fillStyle = '#26221c99'; g.fillRect(0, 0, W, H); txt('Oda sahibinin bağlantısı bekleniyor…', W / 2, H / 2, '#fff', 20); }
  } else { g.fillStyle = '#26221c66'; g.fillRect(0, 0, W, H); }
}

// Misafirin ekranı: gelen görüntüye yumuşakça yaklaşır, kendi koşusunu beklemeden oynatır.
function follow(dt) {
  if (!target) return; const old = s, k = 1 - Math.exp(-dt * 17); s = target; if (s.ball.tx === undefined) { s.ps.forEach((p, i) => { const o = old.ps[i]; p.tx = p.x; p.ty = p.y; p.ta = p.a; if (o && o.alive && p.alive && hyp(o.x - p.x, o.y - p.y) < 160) { p.x = o.x; p.y = o.y; p.a = o.a; } }); s.ball.tx = s.ball.x; s.ball.ty = s.ball.y; if (hyp(old.ball.x - s.ball.x, old.ball.y - s.ball.y) < 300) { s.ball.x = old.ball.x; s.ball.y = old.ball.y; } }
  for (const p of s.ps) { if (p.id === my) continue; p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; p.a += F.wrap(p.ta - p.a) * k; }
  const b = s.ball, me = meP();
  if (me) { if (!pred || !me.alive || s.phase === 'buy' || me.tack || hyp(pred.x - me.tx, pred.y - me.ty) > 110) pred = { x: me.tx, y: me.ty, vx: me.vx, vy: me.vy, gun: me.gun, tack: 0 }; else { pred.gun = me.gun; F.moveStep(pred, inp, dt, b.by === my); const e = 1 - Math.exp(-dt * 5), still = hyp(inp.mx, inp.my) < .1 ? 2 : 1; pred.x += (me.tx - pred.x) * e * still * .6; pred.y += (me.ty - pred.y) * e * still * .6; } me.x = pred.x; me.y = pred.y; me.vx = pred.vx; me.vy = pred.vy; if (s.phase !== 'buy') me.a = inp.a; }
  if (b.by >= 0) { const p = s.ps[b.by]; b.x = p.x + Math.cos(p.a) * (F.PR + 8); b.y = p.y + Math.sin(p.a) * (F.PR + 8); } else { b.tx += b.vx * dt; b.ty += b.vy * dt; const q = 1 - Math.exp(-dt * 26); b.x += (b.tx - b.x) * q; b.y += (b.ty - b.y) * q; }
}
let last = performance.now(), acc = 0;
function tick(now, vis) {
  const real = clamp((now - last) / 1000, 0, 1); last = now; const dt = Math.min(real, .05); if (!paused) clock += dt;
  if (playing()) control();
  if (mode === 'client') follow(dt);
  else if (mode !== 'lobby' && !paused) { acc += mode === 'host' ? real : dt; const peers = mode === 'host' ? new Map(N.peers().map(p => [p.peer, p.presence.i])) : null;
    while (acc >= 1 / 60) { acc -= 1 / 60; const I = s.ps.map(p => p.id === my ? { ...inp, f: fireNow() } : p.bot ? Botlar.think(s, p, 1 / 60) : F.cleanInput(peers && peers.get(slots[p.id]))); F.step(s, I, 1 / 60); if (playing()) events(); else lastEv = s.evId; if (mode === 'menu' && s.phase === 'over') fresh(Botlar.NAMES); } }
  if (mode === 'client') events(); net(now); if (mode === 'menu') { fx.length = 0; }
  if (!vis) return; ballRot += hyp(s.ball.vx, s.ball.vy) * dt * .05; if (!paused) { for (const f of fx) { f.t += dt; if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; } } fx = fx.filter(f => f.t < f.d); }
  if (feed.length && clock - feed[0][0] > 6) { feed.shift(); $('feed').innerHTML = feed.map(f => `<div>${f[1]}</div>`).join(''); }
  draw(dt); if (playing()) hud();
}
const loop = n => { tick(n, true); requestAnimationFrame(loop); };
setInterval(() => { const n = performance.now(); if (mode === 'host' && n - last > 400) tick(n, false); }, 250); // oda sahibi sekmeyi gizlerse maç durmasın
document.addEventListener('visibilitychange', () => { if (document.hidden) { stopInput(); if (mode === 'solo' && $('over').hidden && s.phase !== 'over') panel(false); } });
// Yeni sürüm sayfayı yenilerse bot maçı kaldığı yerden sürer.
const hot = window.claude && window.claude.hot, boot = d => { const o = d && d.m; if (o && o.s && Array.isArray(o.s.ps) && mode === 'menu') { solo(); const r = s.rnd; Object.assign(s, o.s); lastEv = s.evId; s.ps[0].seen = F.idle(); panel(false); } };
if (hot && hot.snapshot) hot.snapshot(() => mode === 'solo' ? { m: { s } } : {}); menu(); if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
N.init().then(ok => { if (ok) N.onLobby(N.rooms()); else noNet(); });
requestAnimationFrame(loop);
}
