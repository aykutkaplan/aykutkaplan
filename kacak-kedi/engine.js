// Kaçak Kedi kuralları ve fiziği. Ekran ve ses bilmez; durum düz JSON'dur.
// Birim: dünya pikseli. y aşağı doğru artar, sokak STREET yüksekliğindedir.
const Kedi = (() => {
  const STREET = 940, GRAV = 1500, VMAX = 1000, R = 22, DT = 1 / 120, FISH_PTS = 5, MAX_LAG = 560;
  const CATS = {
    tekir: { name: 'Tekir', trait: 'Dengeli', need: 0, power: 1, fall: 1, reach: 34 },
    gobek: { name: 'Göbek', trait: 'Balığı uzaktan kapar, biraz ağırdır', need: 40, power: .94, fall: 1, reach: 95 },
    duman: { name: 'Duman', trait: 'Düşerken süzülür', need: 120, power: 1, fall: .62, reach: 34 },
    zeytin: { name: 'Zeytin', trait: 'Her uçuşta bir hava fırlayışı bedava', need: 250, power: 1, fall: 1, reach: 34, free: true },
  };

  function rand(s) {
    s.rng = (s.rng + 0x6D2B79F5) | 0;
    let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function grow(s) {
    const p = s.b[s.b.length - 1], r = () => rand(s), px = p.x + p.w;
    const d = clamp(px / 14000, 0, 1), easy = px < 1300;
    const gap = easy ? 110 + r() * 40 : 100 + r() * (110 + 150 * d);
    const w = (easy ? 260 : 230 - 90 * d) + r() * 110;
    const top = clamp(p.top + (r() - .5) * 2 * (easy ? 50 : 90 + 110 * d), 500, 750);
    const n = { id: p.id + 1, x: px + gap, w, top, k: r() };
    s.b.push(n);
    const low = Math.max(p.top, top), high = Math.min(p.top, top), mx = px + gap / 2, f = r();
    if (f < .36) s.lines.push({ x: px, y: low + 45, x2: n.x, y2: low + 45, hit: -9 });
    else if (f < .66 && gap > 125) s.awn.push({ x: px, y: p.top + 95, x2: px + 88, y2: p.top + 135, hit: -9 });
    if (r() < .5) { const c = 2 + (r() * 2 | 0), lift = 90 + r() * 120;
      for (let i = 0; i < c; i++) { const u = (i + .5) / c; s.fishes.push({ x: px - 30 + u * (gap + 60), y: high - 40 - lift * 4 * u * (1 - u) }); } }
    else if (r() < .4) s.fishes.push({ x: n.x + w * .5, y: top - 34 });
    if (!easy && r() < .38) s.gulls.push({ x: mx, y: high - 210 - r() * 110, p: r() * 6 });
    if (px > 2200 && w > 170 && r() < .2 + .25 * d) s.dogs.push({ x: n.x + w * (.35 + r() * .4), y: top, b: n.id, awake: 0 });
  }

  function create(seed, cat = 'tekir') {
    const s = { rng: seed | 0, cat, t: 0, x: 130, y: 640 - R, vx: 0, vy: 0, st: 'roof', on: 0, side: 1, stT: 0,
      b: [{ id: 0, x: -500, w: 780, top: 640, k: .3 }], lines: [], awn: [], fishes: [], gulls: [], dogs: [],
      fish: 3, got: 0, far: 130, chain: 0, bestChain: 0, freeUsed: false, saves: 0,
      mob: { x: -330, rage: 0, stun: 0 }, started: false, over: null, ev: [] };
    s.fishes.push({ x: 340, y: 520 }, { x: 390, y: 500 }, { x: 440, y: 520 });
    while (s.b[s.b.length - 1].x < 1800) grow(s);
    return s;
  }

  const metres = s => Math.floor((s.far - 130) / 50);
  const score = s => metres(s) + s.fish * FISH_PTS;
  const saveCost = s => 3 * 2 ** s.saves;
  const airFree = s => !!CATS[s.cat].free && !s.freeUsed;
  const canLaunch = s => !s.over && (s.st !== 'air' || s.fish > 0 || airFree(s));

  // (dx, dy): 0–1 uzunluğunda yön ve güç.
  function velocity(s, dx, dy) {
    const l = Math.hypot(dx, dy) || 1, v = VMAX * CATS[s.cat].power * (.35 + .65 * Math.min(1, l));
    return [dx / l * v, dy / l * v];
  }
  function launch(s, dx, dy) {
    if (!canLaunch(s)) return false;
    const air = s.st === 'air';
    if (air) { if (airFree(s)) s.freeUsed = true; else s.fish--; s.chain++; }
    [s.vx, s.vy] = velocity(s, dx, dy);
    if (s.st === 'roof' && s.vy > -120) s.vy = -120;
    s.st = 'air'; s.stT = 0; s.started = true;
    s.ev.push({ k: air ? 'air' : 'launch', x: s.x, y: s.y });
    return true;
  }
  // Nişan noktaları; çarpışmayı hesaba katmaz.
  function aim(s, dx, dy, n = 11, gap = .075) {
    let [vx, vy] = velocity(s, dx, dy), x = s.x, y = s.y; const out = [];
    for (let i = 0; i < n; i++) { for (let k = 0; k < 9; k++) { const h = gap / 9; vy += GRAV * (vy > 0 ? CATS[s.cat].fall : 1) * h; x += vx * h; y += vy * h; } out.push([x, y]); }
    return out;
  }

  function touch(s) { s.freeUsed = false; }
  function land(s, b) {
    s.st = 'roof'; s.on = b.id; s.y = b.top - R; s.stT = 0; s.x = clamp(s.x, b.x + 6, b.x + b.w - 6);
    const hard = s.vy; s.vy = 0; touch(s);
    const bonus = s.chain >= 2 ? s.chain - 1 : 0;
    s.bestChain = Math.max(s.bestChain, s.chain);
    if (bonus) { s.fish += bonus; s.got += bonus; s.ev.push({ k: 'chain', n: s.chain, bonus, x: s.x, y: s.y }); }
    s.chain = 0;
    s.ev.push({ k: 'land', hard, x: s.x, y: s.y + R });
  }
  const segY = (l, x) => l.y + (l.y2 - l.y) * (x - l.x) / (l.x2 - l.x);

  function caught(s, why) {
    const c = saveCost(s);
    if (s.fish >= c) {
      s.fish -= c; s.saves++; s.st = 'air'; s.stT = 0; s.chain = 0; touch(s);
      s.vx = 380; s.vy = why === 'street' ? -1230 : -900; s.y = Math.min(s.y, STREET - R);
      s.mob.x = Math.min(s.mob.x, s.x - 430); s.mob.stun = 1.4;
      s.ev.push({ k: 'save', n: c, x: s.x, y: s.y });
    } else { s.over = why; s.ev.push({ k: 'over', why, x: s.x, y: s.y }); }
  }

  function step(s, h = DT) {
    if (s.over) return;
    const C = CATS[s.cat]; s.stT += h; if (s.started) s.t += h;
    const py = s.y;
    if (s.st === 'air') {
      s.vy = Math.min(1100, s.vy + GRAV * (s.vy > 0 ? C.fall : 1) * h);
      s.x += s.vx * h; s.y += s.vy * h;
      for (const b of s.b) {
        if (s.x < b.x - R || s.x > b.x + b.w + R) continue;
        if (s.vy >= 0 && py + R <= b.top + 1 && s.y + R >= b.top) { land(s, b); break; }
        if (s.y + R <= b.top + 1) continue;
        const left = s.x < b.x + b.w / 2;
        if (s.vy >= 0 && s.y - b.top < 24) { land(s, b); break; } // kıl payı kenara tutunur
        s.x = left ? b.x - R : b.x + b.w + R;
        if (s.vy >= 0 && (left ? s.vx > 0 : s.vx < 0)) {
          s.st = 'cling'; s.side = left ? 1 : -1; s.stT = 0; s.ev.push({ k: 'splat', v: Math.abs(s.vx), x: s.x, y: s.y });
          s.vx = s.vy = 0; touch(s); break;
        }
      }
      if (s.st === 'air' && s.vy > 0) {
        for (const l of s.lines) if (s.x > l.x && s.x < l.x2 && py + R <= l.y + 2 && s.y + R >= l.y) {
          s.y = l.y - R; s.vy = -880; s.vx = clamp(s.vx, 200, 620); l.hit = s.t; s.chain++; touch(s);
          s.ev.push({ k: 'bounce', x: s.x, y: l.y }); break;
        }
        for (const [i, a] of s.awn.entries()) if (s.x > a.x && s.x < a.x2 && py + R <= segY(a, s.x) + 6 && s.y + R >= segY(a, s.x)) {
          s.st = 'slide'; s.on = i; s.stT = 0; s.vy = 0; a.hit = s.t; s.chain++; touch(s); s.ev.push({ k: 'slide', x: s.x, y: s.y }); break;
        }
      }
      if (s.st === 'air') for (const g of s.gulls) if (!g.gone && Math.hypot(g.x - s.x, g.y + Math.sin(s.t * 2 + g.p) * 14 - s.y) < 46) {
        g.gone = true; s.vy = -780; s.vx = clamp(s.vx, 260, 700); s.fish += 2; s.got += 2; s.chain++; touch(s);
        s.ev.push({ k: 'gull', x: s.x, y: s.y });
      }
    } else if (s.st === 'roof') {
      const b = s.b.find(q => q.id === s.on);
      s.vx -= clamp(s.vx, -2400 * h, 2400 * h); s.x = clamp(s.x + s.vx * h, b.x + 6, b.x + b.w - 6);
      for (const g of s.dogs) if (!g.awake && g.b === b.id && Math.abs(g.x - s.x) < 62) { g.awake = s.t || .01; s.mob.rage = 5; s.ev.push({ k: 'dog', x: g.x, y: g.y }); }
    } else if (s.st === 'cling') {
      if (s.stT > .35) s.y += Math.min(230, (s.stT - .35) * 210) * h;
    } else if (s.st === 'slide') {
      const a = s.awn[s.on]; s.x += (330 + 500 * s.stT) * h; s.y = segY(a, s.x) - R;
      if (s.x >= a.x2) { s.st = 'air'; s.stT = 0; s.vx = 500; s.vy = -700; s.ev.push({ k: 'bounce', x: s.x, y: s.y + R }); }
    }
    for (const f of s.fishes) if (!f.got && Math.hypot(f.x - s.x, f.y - s.y) < C.reach + 8) { f.got = true; s.fish++; s.got++; s.ev.push({ k: 'fish', x: f.x, y: f.y }); }
    s.far = Math.max(s.far, s.x);

    if (s.started) {
      const m = s.mob;
      m.rage = Math.max(0, m.rage - h); m.stun = Math.max(0, m.stun - h);
      if (!m.stun) m.x += Math.min(900, 185 + s.t * 7) * (m.rage ? 1.35 : 1) * h;
      m.x = Math.max(m.x, s.far - MAX_LAG);
    }
    if (s.y + R >= STREET) caught(s, 'street');
    else if (s.mob.x > s.x - 26) caught(s, 'mob');

    while (s.b[s.b.length - 1].x < s.x + 1700) grow(s);
    if (s.b.length > 14 && s.st !== 'slide') {
      const cut = s.x - 1500, keep = o => (o.x2 || o.x) > cut;
      s.b = s.b.filter(b => b.x + b.w > cut || b.id === s.on);
      for (const k of ['lines', 'awn', 'fishes', 'gulls', 'dogs']) s[k] = s[k].filter(keep);
    }
  }
  return { STREET, R, DT, FISH_PTS, CATS, MAX_LAG, create, step, launch, aim, canLaunch, airFree, metres, score, saveCost, segY };
})();
if (typeof module !== 'undefined') module.exports = Kedi;
