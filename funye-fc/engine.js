// Fünye FC kuralları: saha, silahlar, top, ekonomi, raundlar. Ekran ve ağ bilmez.
// Takım 0 aşağıda başlar, yukarıdaki kaleye (y=0) atar. Takım 1 tam tersi.
const Funye = (() => {
  const W = 1000, H = 1600, PR = 20, BR = 13, GOAL = [380, 620], SPEED = 235, WIN = 7, MAXM = 9000;
  const T = { buy: 12, live: 75, end: 4 };
  const GUNS = {
    tabanca: { name: 'Tabanca', cost: 0, dmg: 15, rate: 4.5, mag: 12, rel: 1.3, spread: .035, range: 700, mv: 1 },
    makineli: { name: 'Makineli', cost: 1200, dmg: 9.5, rate: 11, mag: 30, rel: 1.9, spread: .07, range: 540, mv: 1 },
    pompali: { name: 'Pompalı', cost: 1500, dmg: 9, rate: 1.25, mag: 6, rel: 2.2, spread: .17, range: 360, mv: .97, n: 8 },
    tufek: { name: 'Tüfek', cost: 2700, dmg: 15, rate: 8, mag: 30, rel: 2.3, spread: .035, range: 950, mv: .95 },
    durbunlu: { name: 'Dürbünlü', cost: 4200, dmg: 80, rate: .8, mag: 5, rel: 2.8, spread: .006, range: 1600, mv: .86 },
  };
  const GEAR = { yelek: { name: 'Yelek', cost: 650 }, bomba: { name: 'Bomba', cost: 300, max: 1 }, flas: { name: 'Flaş', cost: 200, max: 2 }, sis: { name: 'Sis', cost: 300, max: 1 } };
  const NADES = ['bomba', 'flas', 'sis'], SMOKE_R = 115;

  const half = [[170, 250, 150, 48], [715, 200, 56, 150], [430, 335, 140, 44], [50, 520, 170, 46], [770, 520, 62, 62], [832, 582, 62, 62], [360, 590, 48, 130], [600, 545, 48, 130], [170, 740, 56, 120]];
  const WALLS = [...half, ...half.map(([x, y, w, h]) => [W - x - w, H - y - h, w, h])];

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // Işının ilk engele uzaklığı
  function ray(x, y, dx, dy, max, pad = 0) {
    let best = max;
    const slab = (a, b, c, d) => {
      let t0 = 0, t1 = best;
      for (const [o, v, lo, hi] of [[x, dx, a, c], [y, dy, b, d]]) {
        if (Math.abs(v) < 1e-9) { if (o < lo || o > hi) return; continue; }
        let p = (lo - o) / v, q = (hi - o) / v; if (p > q) [p, q] = [q, p];
        t0 = Math.max(t0, p); t1 = Math.min(t1, q); if (t0 > t1) return;
      }
      best = t0;
    };
    for (const [a, b, w, h] of WALLS) slab(a - pad, b - pad, a + w + pad, b + h + pad);
    if (dx > 0) best = Math.min(best, (W - x) / dx); if (dx < 0) best = Math.min(best, -x / dx);
    if (dy > 0) best = Math.min(best, (H - y) / dy); if (dy < 0) best = Math.min(best, -y / dy);
    return Math.max(0, best);
  }
  const segDist = (px, py, x, y, u, v) => { const dx = u - x, dy = v - y, l = dx * dx + dy * dy || 1, t = clamp(((px - x) * dx + (py - y) * dy) / l, 0, 1); return hyp(px - x - dx * t, py - y - dy * t); };
  const clear = (x, y, u, v, pad = 0) => { const d = hyp(u - x, v - y); return d < 1 || ray(x, y, (u - x) / d, (v - y) / d, d, pad) >= d - .5; };
  const sees = (s, a, b) => clear(a.x, a.y, b.x, b.y) && !s.smokes.some(m => m.t < 10 && hyp(a.x - b.x, a.y - b.y) > 55 && segDist(m.x, m.y, a.x, a.y, b.x, b.y) < SMOKE_R * .85);

  // Daireyi duvarlardan ve saha kenarından dışarı iter; çarpma yönünü döndürür.
  function push(o, r, mouth) {
    let n = null;
    for (const [a, b, w, h] of WALLS) {
      const cx = clamp(o.x, a, a + w), cy = clamp(o.y, b, b + h); let dx = o.x - cx, dy = o.y - cy, d = hyp(dx, dy);
      if (d >= r) continue;
      if (d < .001) { const e = [[o.x - a, -1, 0], [a + w - o.x, 1, 0], [o.y - b, 0, -1], [b + h - o.y, 0, 1]].sort((p, q) => p[0] - q[0])[0]; o.x += e[1] * (e[0] + r); o.y += e[2] * (e[0] + r); n = [e[1], e[2]]; continue; }
      dx /= d; dy /= d; o.x = cx + dx * r; o.y = cy + dy * r; n = [dx, dy];
    }
    if (o.x < r) { o.x = r; n = [1, 0]; } if (o.x > W - r) { o.x = W - r; n = [-1, 0]; }
    if (!(mouth && o.x > GOAL[0] + r && o.x < GOAL[1] - r)) { if (o.y < r) { o.y = r; n = [0, 1]; } if (o.y > H - r) { o.y = H - r; n = [0, -1]; } }
    return n;
  }

  const idle = () => ({ mx: 0, my: 0, a: 0, f: 0, d: 340, r: 0, t: 0, g: [0, 0], b: [0, ''], y: 0 });
  function create({ skill = 1, names = [], rnd = Math.random } = {}) {
    const s = { phase: 'buy', t: T.buy, time: 0, round: 1, score: [0, 0], loss: [0, 0], last: null, winner: -1, skill, ps: [], ball: {}, nades: [], smokes: [], ev: [], evId: 0, field: {} };
    Object.defineProperty(s, 'rnd', { value: rnd, enumerable: false });
    for (let i = 0; i < 6; i++) s.ps.push({ id: i, team: i % 2, name: names[i] || '', bot: true, money: 800, k: 0, dth: 0, g: 0, gun: 'tabanca', arm: 0, inv: [0, 0, 0], hp: 100, alive: true, seen: idle(), ai: {} });
    reset(s); return s;
  }
  const ev = (s, ...e) => s.ev.push([++s.evId, s.time, ...e]);
  function reset(s) {
    for (const p of s.ps) {
      const i = p.id >> 1, u = p.team ? -1 : 1;
      if (!p.alive) { p.gun = 'tabanca'; p.arm = 0; p.inv = [0, 0, 0]; }
      Object.assign(p, { x: W / 2 + u * (i - 1) * 110, y: p.team ? 90 : H - 90, vx: 0, vy: 0, a: p.team ? Math.PI / 2 : -Math.PI / 2, hp: 100, alive: true, ammo: GUNS[p.gun].mag, rel: 0, cool: 0, heat: 0, charge: 0, hold: true, blind: 0, tack: 0, tcool: 0, ready: false, grab: 0, ai: {} });
    }
    s.ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, by: -1, last: -1, prev: -1 };
    s.nades = []; s.smokes = []; s.wipe = 0; s.phase = 'buy'; s.t = T.buy;
  }

  function buy(p, item) {
    const gun = GUNS[item], gear = GEAR[item], c = gun || gear;
    if (!c || p.money < c.cost) return false;
    if (gun) { if (p.gun === item || !gun.cost) return false; p.gun = item; p.ammo = gun.mag; }
    else if (item === 'yelek') { if (p.arm >= 100) return false; p.arm = 100; }
    else { const k = NADES.indexOf(item); if (p.inv[k] >= gear.max) return false; p.inv[k]++; }
    p.money -= c.cost; return true;
  }
  const pay = (p, n) => { p.money = Math.min(MAXM, p.money + n); };
  function finish(s, win, why, who = -1) {
    if (s.phase !== 'live') return;
    s.phase = 'end'; s.t = T.end; s.last = { win, why, who };
    for (const p of s.ps) pay(p, p.team === win ? 2700 : Math.min(2700, 1500 + 400 * s.loss[p.team]));
    for (const t of [0, 1]) s.loss[t] = t === win ? 0 : s.loss[t] + 1;
    if (win >= 0) s.score[win]++;
    ev(s, 'round', win, why, who);
  }
  function hurt(s, v, dmg, by, how) {
    if (!v.alive || s.phase !== 'live') return;
    if (v.arm > 0) { const a = Math.min(v.arm, dmg * .4); v.arm -= a; dmg -= a; }
    v.hp -= dmg; v.ai.hit = by; ev(s, 'hit', v.id, by, Math.round(v.x), Math.round(v.y));
    if (v.hp > 0) return;
    v.hp = 0; v.alive = false; v.dth++; v.charge = 0;
    if (s.ball.by === v.id) { s.ball.by = -1; s.ball.vx = v.vx * .5; s.ball.vy = v.vy * .5; }
    const k = s.ps[by]; if (k && k.team !== v.team) { k.k++; pay(k, 300); }
    ev(s, 'kill', by, v.id, how);
  }

  function shoot(s, p) {
    const g = GUNS[p.gun], moving = hyp(p.vx, p.vy) / SPEED, n = g.n || 1;
    p.cool = 1 / g.rate; p.ammo--; const sp = g.spread + p.heat + moving * (p.gun === 'durbunlu' ? .13 : .03);
    p.heat = Math.min(.13, p.heat + (g.n ? 0 : .013));
    for (let i = 0; i < n; i++) {
      const a = p.a + (s.rnd() + s.rnd() - 1) * sp, dx = Math.cos(a), dy = Math.sin(a), x = p.x, y = p.y;
      let d = ray(x, y, dx, dy, g.range), hit = null;
      const test = (o, r) => { const t = (o.x - x) * dx + (o.y - y) * dy; if (t < 0) return -1; const q = Math.abs((o.x - x) * dy - (o.y - y) * dx); return q < r ? t - Math.sqrt(r * r - q * q) : -1; };
      for (const v of s.ps) if (v.alive && v.team !== p.team) { const t = test(v, PR); if (t >= 0 && t < d) { d = t; hit = v; } }
      if (s.ball.by < 0) { const t = test(s.ball, BR + 4); if (t >= 0 && t < d) { d = t; hit = s.ball; } }
      if (hit === s.ball) { const f = g.dmg * 13; s.ball.vx += dx * f; s.ball.vy += dy * f; touchBall(s, p.id); }
      else if (hit) hurt(s, hit, g.dmg * (1 - .5 * clamp((d / g.range - .5) * 2, 0, 1)), p.id, p.gun);
      ev(s, 'shot', p.id, Math.round(x + dx * 26), Math.round(y + dy * 26), Math.round(x + dx * d), Math.round(y + dy * d), hit ? 1 : 0);
    }
    if (!p.ammo) p.rel = g.rel;
  }
  function touchBall(s, id) { const b = s.ball; if (b.last !== id) { b.prev = b.last; b.last = id; } }
  function kick(s, p, power) {
    const b = s.ball, v = 420 + 720 * power; b.by = -1; b.x = p.x + Math.cos(p.a) * (PR + BR); b.y = p.y + Math.sin(p.a) * (PR + BR); push(b, BR, true);
    b.vx = Math.cos(p.a) * v + p.vx * .3; b.vy = Math.sin(p.a) * v + p.vy * .3; p.grab = .35; touchBall(s, p.id); ev(s, 'kick', p.id, Math.round(b.x), Math.round(b.y), +power.toFixed(2));
  }

  function moveStep(p, inp, h, carry) {
    let l = hyp(inp.mx, inp.my), mx = inp.mx, my = inp.my; if (l > 1) { mx /= l; my /= l; }
    const v = SPEED * GUNS[p.gun].mv * (carry ? .93 : 1), k = 1 - Math.exp(-h * 14);
    if (p.tack > 0) { p.vx = Math.cos(p.ta) * 560; p.vy = Math.sin(p.ta) * 560; } else { p.vx += (mx * v - p.vx) * k; p.vy += (my * v - p.vy) * k; }
    p.x += p.vx * h; p.y += p.vy * h; push(p, PR);
  }

  function boom(s, n) {
    if (n.type === 0) { ev(s, 'boom', Math.round(n.x), Math.round(n.y));
      for (const v of s.ps) { const d = hyp(v.x - n.x, v.y - n.y); if (v.alive && d < 175 && clear(n.x, n.y, v.x, v.y) && (v.team !== s.ps[n.by].team || v.id === n.by)) hurt(s, v, 80 * (1 - d / 215), n.by, 'bomba'); }
      const b = s.ball, d = hyp(b.x - n.x, b.y - n.y) || 1; if (b.by < 0 && d < 200) { b.vx += (b.x - n.x) / d * 950; b.vy += (b.y - n.y) / d * 950; touchBall(s, n.by); }
    } else if (n.type === 1) { ev(s, 'flash', Math.round(n.x), Math.round(n.y));
      for (const v of s.ps) { const d = hyp(v.x - n.x, v.y - n.y); if (v.alive && d < 460 && sees(s, v, n)) { const off = Math.abs(wrap(Math.atan2(n.y - v.y, n.x - v.x) - v.a)); v.blind = Math.max(v.blind, (off < 1.2 ? 2.4 : .8) * (1 - d / 900)); } }
    } else { s.smokes.push({ x: n.x, y: n.y, t: 0 }); ev(s, 'smoke', Math.round(n.x), Math.round(n.y)); }
  }

  function step(s, inputs, h) {
    s.time += h; s.t -= h;
    while (s.ev.length && s.ev[0][1] < s.time - .5) s.ev.shift();
    if (s.phase === 'over') return;
    if (s.phase === 'buy') { if (s.t > 1 && s.ps.every(p => p.bot || p.ready)) s.t = 1; if (s.t <= 0) { s.phase = 'live'; s.t = T.live; ev(s, 'whistle'); } }
    else if (s.phase === 'end' && s.t <= 0) {
      const w = s.score.findIndex(n => n >= WIN); if (w >= 0) { s.phase = 'over'; s.winner = w; ev(s, 'over', w); return; }
      s.round++; reset(s);
    }
    const live = s.phase === 'live', b = s.ball;
    for (const p of s.ps) {
      const i = inputs[p.id] || idle(), o = p.seen;
      if (i.b[0] !== o.b[0] && s.phase === 'buy' && buy(p, i.b[1])) ev(s, 'buy', p.id);
      if (i.y === s.round) p.ready = true;
      if (p.alive && s.phase !== 'buy') {
        p.a = i.a; p.cool -= h; p.tcool -= h; p.tack -= h; p.grab -= h; p.blind = Math.max(0, p.blind - h); p.heat = Math.max(0, p.heat - h * .16);
        const has = b.by === p.id;
        if (i.t !== o.t && p.tcool <= 0 && !has) { p.tack = .24; p.tcool = 2.4; const m = hyp(i.mx, i.my); p.ta = m > .2 ? Math.atan2(i.my, i.mx) : p.a; p.tk = 0; ev(s, 'tackle', p.id, Math.round(p.x), Math.round(p.y)); }
        moveStep(p, i, h, has);
        if (p.tack > 0) for (const v of s.ps) if (v.alive && v.team !== p.team && !(p.tk >> v.id & 1) && hyp(v.x - p.x, v.y - p.y) < PR * 2 + 10) {
          p.tk |= 1 << v.id; if (b.by === v.id) { b.by = -1; b.vx = Math.cos(p.ta) * 260; b.vy = Math.sin(p.ta) * 260; v.grab = .7; touchBall(s, p.id); } hurt(s, v, 34, p.id, 'kayma');
        }
        if (p.rel > 0) { p.rel -= h; if (p.rel <= 0) p.ammo = GUNS[p.gun].mag; }
        if (i.r !== o.r && p.rel <= 0 && p.ammo < GUNS[p.gun].mag) p.rel = GUNS[p.gun].rel;
        if (i.g[0] !== o.g[0] && live && p.inv[i.g[1]] > 0) { p.inv[i.g[1]]--; const d = clamp(i.d, 60, 430); s.nades.push({ type: i.g[1], by: p.id, x: p.x, y: p.y, x0: p.x, y0: p.y, x1: clamp(p.x + Math.cos(p.a) * d, 10, W - 10), y1: clamp(p.y + Math.sin(p.a) * d, 10, H - 10), t: 0 }); ev(s, 'throw', p.id); }
        // Aynı düğme: topla şut, topsuz ateş. Top değişince önce parmağı kaldırmak gerekir.
        if (!i.f) { if (has && p.charge > 0 && !p.hold) kick(s, p, Math.min(1, p.charge)); p.charge = 0; p.hold = false; }
        else if (!p.hold) { if (b.by === p.id) p.charge = Math.min(1, p.charge + h / .75); else if (p.charge > 0) { p.charge = 0; p.hold = true; } else if (live && p.cool <= 0 && p.rel <= 0 && p.tack <= 0 && p.ammo > 0) shoot(s, p); }
      }
      p.seen = { r: i.r, t: i.t, g: [i.g[0], i.g[1]], b: [i.b[0], i.b[1]] };
    }
    for (const p of s.ps) for (const q of s.ps) if (p.id < q.id && p.alive && q.alive && s.phase !== 'buy') { const dx = q.x - p.x, dy = q.y - p.y, d = hyp(dx, dy) || 1, o = PR * 2 - d; if (o > 0) { p.x -= dx / d * o / 2; p.y -= dy / d * o / 2; q.x += dx / d * o / 2; q.y += dy / d * o / 2; push(p, PR); push(q, PR); } }

    for (const n of s.nades) { n.t += h; const k = Math.min(1, n.t / .75); n.x = n.x0 + (n.x1 - n.x0) * k; n.y = n.y0 + (n.y1 - n.y0) * k; if (n.t > .95) { n.done = true; boom(s, n); } }
    s.nades = s.nades.filter(n => !n.done); for (const m of s.smokes) m.t += h; s.smokes = s.smokes.filter(m => m.t < 11);

    if (s.phase === 'buy') return;
    if (b.by >= 0) { const p = s.ps[b.by]; b.x = p.x + Math.cos(p.a) * (PR + 8); b.y = p.y + Math.sin(p.a) * (PR + 8); push(b, BR); b.vx = p.vx; b.vy = p.vy; }
    else {
      const v = hyp(b.vx, b.vy); if (v > 1500) { b.vx *= 1500 / v; b.vy *= 1500 / v; }
      const n = Math.ceil(v * h / 8) || 1;
      for (let i = 0; i < n; i++) { b.x += b.vx * h / n; b.y += b.vy * h / n; const q = push(b, BR, true); if (q) { const d = b.vx * q[0] + b.vy * q[1]; if (d < 0) { b.vx -= 1.7 * d * q[0]; b.vy -= 1.7 * d * q[1]; if (d < -140) ev(s, 'bounce', Math.round(b.x), Math.round(b.y)); } } if (b.y < -BR || b.y > H + BR) break; }
      const f = Math.exp(-h * .95); b.vx *= f; b.vy *= f;
      if (b.y < -BR || b.y > H + BR) {
        const t = b.y < 0 ? 0 : 1; b.vx = b.vy = 0; b.y = b.y < 0 ? -BR - 12 : H + BR + 12;
        if (live) { const k = s.ps[b.last]; if (k && k.team === t) { k.g++; pay(k, 500); } ev(s, 'goal', t, b.last); finish(s, t, 'gol', b.last); }
      } else if (s.phase === 'live') for (const p of s.ps) if (p.alive && p.grab <= 0 && hyp(p.x - b.x, p.y - b.y) < PR + BR + 5) {
        const sp = hyp(b.vx, b.vy), l = s.ps[b.last];
        if (sp > 720 && l && l.team !== p.team) { hurt(s, p, 18, l.id, 'top'); const d = hyp(p.x - b.x, p.y - b.y) || 1, nx = (b.x - p.x) / d, ny = (b.y - p.y) / d, dot = b.vx * nx + b.vy * ny; b.vx = (b.vx - 2 * dot * nx) * .5; b.vy = (b.vy - 2 * dot * ny) * .5; p.grab = .2; ev(s, 'block', p.id); touchBall(s, p.id); }
        else { b.by = p.id; p.hold = true; p.charge = 0; touchBall(s, p.id); ev(s, 'pick', p.id); }
        break;
      }
    }
    if (live) {
      const n = [0, 1].map(t => s.ps.filter(p => p.team === t && p.alive).length);
      // Son adam düşse bile yoldaki şut sayılır.
      if (!n[0] || !n[1]) { s.wipe += h; if (s.wipe > 1.6 || b.by >= 0 || hyp(b.vx, b.vy) < 160) finish(s, n[0] ? 0 : n[1] ? 1 : -1, n[0] || n[1] ? 'saf' : 'berabere'); }
      else if (s.t <= 0) { const d = b.y - H / 2; finish(s, Math.abs(d) < 25 ? -1 : d < 0 ? 0 : 1, Math.abs(d) < 25 ? 'berabere' : 'sure'); }
    }
  }

  // Ağ görüntüsü: oda sahibinden diğerlerine, 4 KB sınırının altında.
  const r0 = Math.round, GK = Object.keys(GUNS);
  const pack = s => ({ f: s.phase, t: +s.t.toFixed(1), c: +s.time.toFixed(2), r: s.round, sc: s.score, l: s.last, w: s.winner,
    p: s.ps.map(p => [r0(p.x), r0(p.y), +p.a.toFixed(2), r0(p.hp), r0(p.arm), GK.indexOf(p.gun), p.ammo, +Math.max(0, p.rel).toFixed(1), (p.alive ? 1 : 0) | (p.bot ? 2 : 0) | (p.tack > 0 ? 4 : 0) | (p.ready ? 8 : 0), p.money, p.k, p.dth, p.g, ...p.inv, +p.blind.toFixed(1), +p.charge.toFixed(2), +Math.max(0, p.tcool).toFixed(1), p.name, r0(p.vx), r0(p.vy)]),
    b: [r0(s.ball.x), r0(s.ball.y), r0(s.ball.vx), r0(s.ball.vy), s.ball.by], n: s.nades.map(n => [n.type, r0(n.x), r0(n.y), +n.t.toFixed(2)]), m: s.smokes.map(m => [r0(m.x), r0(m.y), +m.t.toFixed(1)]),
    e: s.ev.slice(-34).map(e => [e[0], ...e.slice(2)]) });
  const num = (v, a = -1e5, b = 1e5) => Number.isFinite(v) ? clamp(v, a, b) : 0;
  function unpack(d) {
    if (!d || !Array.isArray(d.p) || d.p.length !== 6 || !Array.isArray(d.b)) return null;
    const list = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []).filter(Array.isArray);
    return { phase: ['buy', 'live', 'end', 'over'].includes(d.f) ? d.f : 'buy', t: num(d.t), time: num(d.c), round: num(d.r), score: [num(d.sc && d.sc[0]), num(d.sc && d.sc[1])], last: d.l && typeof d.l === 'object' ? { win: num(d.l.win), why: String(d.l.why), who: num(d.l.who) } : null, winner: num(d.w),
      ps: d.p.map((p, id) => { const n = p.map(v => num(v)), fl = n[8]; return { id, team: id % 2, x: n[0], y: n[1], a: n[2], hp: n[3], arm: n[4], gun: GK[n[5]] || GK[0], ammo: n[6], rel: n[7], alive: !!(fl & 1), bot: !!(fl & 2), tack: fl & 4 ? 1 : 0, ready: !!(fl & 8), money: n[9], k: n[10], dth: n[11], g: n[12], inv: n.slice(13, 16), blind: n[16], charge: n[17], tcool: n[18], name: String(p[19]).slice(0, 14), vx: n[20], vy: n[21] }; }),
      ball: { x: num(d.b[0]), y: num(d.b[1]), vx: num(d.b[2]), vy: num(d.b[3]), by: num(d.b[4], -1, 5) }, nades: list(d.n, 12).map(n => ({ type: num(n[0], 0, 2), x: num(n[1]), y: num(n[2]), t: num(n[3]) })), smokes: list(d.m, 8).map(m => ({ x: num(m[0]), y: num(m[1]), t: num(m[2]) })), ev: list(d.e, 34).map(e => [num(e[0], 0, 1e9), 0, ...e.slice(1).map(v => typeof v === 'string' ? v.slice(0, 12) : num(v))]) };
  }
  function cleanInput(i) {
    const o = idle(); if (!i || typeof i !== 'object') return o; const pair = v => Array.isArray(v) ? v : [0, 0];
    return { mx: num(i.mx, -1, 1), my: num(i.my, -1, 1), a: num(i.a, -7, 7), f: i.f ? 1 : 0, d: num(i.d, 60, 430), r: num(i.r), t: num(i.t), g: [num(pair(i.g)[0]), clamp(r0(num(pair(i.g)[1])), 0, 2)], b: [num(pair(i.b)[0]), String(pair(i.b)[1]).slice(0, 12)], y: num(i.y) };
  }
  return { W, H, PR, BR, GOAL, SPEED, WIN, T, GUNS, GEAR, NADES, SMOKE_R, WALLS, clamp, wrap, ray, clear, sees, push, idle, create, reset, step, buy, moveStep, pack, unpack, cleanInput };
})();
if (typeof module !== 'undefined') module.exports = Funye;
