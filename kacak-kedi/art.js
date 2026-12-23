// Bütün çizimler. Her işlev verilen 2B bağlama dünya birimiyle çizer.
const Art = (() => {
  const INK = '#2b1a33', TAU = Math.PI * 2;
  const COATS = {
    tekir: { a: '#ff9a3c', b: '#d9621b', w: '#fff1dc', eye: '#2f9e5b', fat: 1 },
    gobek: { a: '#9b97a8', b: '#686279', w: '#f4f1f6', eye: '#e0a21b', fat: 1.32 },
    duman: { a: '#f6e6cd', b: '#6b4636', w: '#fff8ec', eye: '#2e8fe0', fat: .88, mask: true },
    zeytin: { a: '#453a55', b: '#2f2640', w: '#6d6082', eye: '#ffd84a', fat: 1 },
  };
  const el = (g, x, y, a, b, r, f, line = 3) => { g.beginPath(); g.ellipse(x, y, a, b, r || 0, 0, TAU); g.fillStyle = f; if (line) { g.lineWidth = line * 2; g.strokeStyle = INK; g.stroke(); } g.fill(); };
  const poly = (g, p, f, line = 3) => { g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.lineJoin = 'round'; if (line) { g.lineWidth = line * 2; g.strokeStyle = INK; g.stroke(); } g.fillStyle = f; g.fill(); };
  const limb = (g, p, w, f) => { for (const [c, k] of [[INK, w + 6], [f, w]]) { g.beginPath(); g.moveTo(p[0], p[1]); p.length > 4 ? g.quadraticCurveTo(p[2], p[3], p[4], p[5]) : g.lineTo(p[2], p[3]); g.lineWidth = k; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); } };
  const box = (g, x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };

  function fish(g, x, y, k = 1, t = 0) {
    g.save(); g.translate(x, y); g.scale(k, k); g.rotate(-.25 + Math.sin(t * 5 + x) * .13);
    poly(g, [[9, 0], [21, -9], [18, 0], [21, 9]], '#4fb7d3', 2.5); el(g, 0, 0, 14, 8, 0, '#8fe3f2', 2.5);
    g.fillStyle = '#e9fcff'; g.beginPath(); g.ellipse(-1, 3, 10, 3.5, 0, 0, TAU); g.fill(); el(g, -8, -1.5, 1.8, 1.8, 0, INK, 0); g.restore();
  }
  function head(g, x, y, C, o = {}) {
    g.save(); g.translate(x, y); g.rotate(o.r || 0);
    poly(g, [[-14, -6], [-13, -24], [-2, -13]], C.mask ? C.b : C.a); poly(g, [[14, -6], [13, -24], [2, -13]], C.mask ? C.b : C.a);
    poly(g, [[-11, -11], [-11, -18], [-6, -13]], '#ff9db0', 0); poly(g, [[11, -11], [11, -18], [6, -13]], '#ff9db0', 0);
    el(g, 0, 0, 18, 15, 0, C.a);
    if (o.back) { g.strokeStyle = C.b; g.lineWidth = 4; g.beginPath(); for (const i of [-6, 0, 6]) { g.moveTo(i, -13); g.lineTo(i, -5); } g.stroke(); g.restore(); return; }
    if (C.mask) el(g, 1, 3, 12, 9, 0, C.b, 0); else { g.strokeStyle = C.b; g.lineWidth = 3; g.beginPath(); for (const i of [-5, 0, 5]) { g.moveTo(i, -13); g.lineTo(i * .9, -8); } g.stroke(); }
    el(g, 3, 6, 9, 5.5, 0, C.mask ? '#8a6250' : C.w, 0);
    const big = o.scared ? 1.3 : 1;
    for (const i of [-6, 8]) if (o.dizzy) { g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(i - 3, -5); g.lineTo(i + 3, 1); g.moveTo(i + 3, -5); g.lineTo(i - 3, 1); g.stroke(); }
      else { el(g, i, -2, 4.6 * big, 5.2 * big, 0, '#fff', 1); el(g, i + 1, -2, 3.2, 3.8, 0, C.eye, 0); el(g, i + 1.500, -2, 1.7 * big, 3, 0, INK, 0); }
    el(g, 3, 3, 2.4, 1.8, 0, '#e5506a', 0);
    g.strokeStyle = o.scared ? '#fff' : INK; g.strokeStyle = INK; g.lineWidth = 1.4; g.beginPath(); for (const d of [-1, 1]) for (const k of [0, 3]) { g.moveTo(3 + d * 9, 5 + k); g.lineTo(3 + d * 20, 3 + k * 1.8); } g.stroke();
    if (o.scared) el(g, 3, 9, 3.5, 4, 0, '#8c2140', 1); else if (o.fish) fish(g, 6, 9, .72);
    g.restore();
  }
  // pose: sit | fly | cling | slide
  function cat(g, id, x, y, o = {}) {
    const C = COATS[id], F = C.fat, t = o.t || 0; g.save(); g.translate(x, y);
    if (o.pose === 'fly') {
      const st = 1 + (o.stretch || 0) * .28; g.rotate(o.ang || 0); if (Math.cos(o.ang || 0) < 0) g.scale(1, -1); g.scale(st, 1 / Math.sqrt(st));
      limb(g, [-24, 0, -44, -12 + Math.sin(t * 14) * 6, -58, Math.sin(t * 14 + 1) * 10], 8, C.b);
      limb(g, [-16, 6, -34, 13], 8, C.b); limb(g, [14, 8, 38, 8], 8, C.b);
      el(g, -2, 0, 27, 13 * F, 0, C.a); el(g, 0, 7 * F, 19, 5 * F, 0, C.w, 0);
      g.strokeStyle = C.b; g.lineWidth = 5; g.beginPath(); for (const i of [-16, -7, 2]) { g.moveTo(i, -11 * F); g.lineTo(i - 2, -2); } if (!C.mask) g.stroke();
      limb(g, [-15, 10, -33, 19], 8, C.a); limb(g, [15, 11, 37, 17], 8, C.a); head(g, 26, -8, C, { r: .05, fish: o.fish, scared: o.scared });
    } else if (o.pose === 'cling') {
      const d = o.side || 1; g.rotate(d * .06); const q = 1 + (o.squash || 0) * .35; g.scale(q, 1 / q);
      limb(g, [0, 18, -d * 12, 36, -d * 6 + Math.sin(t * 9) * 8, 46], 8, C.b);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) limb(g, [a * 8, b * 9, a * 25, b * 19], 9, C.a);
      el(g, 0, 3, 14 * F, 21, 0, C.a); g.strokeStyle = C.b; g.lineWidth = 5; g.beginPath(); for (const i of [-3, 6, 15]) { g.moveTo(-7, i); g.lineTo(7, i); } if (!C.mask) g.stroke(); head(g, 0, -17, C, { back: true });
    } else {
      const sq = o.squash || 0, pull = o.pull || 0; g.translate(0, 22); g.scale(1 + sq * .35 + pull * .25, 1 - sq * .35 - pull * .22); g.translate(0, -22);
      if (o.pose === 'slide') g.rotate(.4);
      limb(g, [-14, 14, -36, 16, -32, -8 + Math.sin(t * 3) * 7], 8, C.b);
      el(g, -6, 9, 18 * F, 13, 0, C.a); el(g, 4, 2, 13 * F, 18, .15, C.a); el(g, 9 * F, 6, 6, 11, .1, C.w, 0);
      g.strokeStyle = C.b; g.lineWidth = 5; g.beginPath(); for (const i of [-17, -9, -1]) { g.moveTo(i, -1 - i * -.2); g.lineTo(i - 1, 7); } if (!C.mask) g.stroke();
      limb(g, [7, 11, 9, 19], 8, C.a); limb(g, [-10, 18, -2, 19], 7, C.a); head(g, 9, -17, C, { r: pull * -.2, fish: o.fish, scared: o.pose === 'slide' });
    }
    g.restore();
  }

  const WALLS = [['#ef6f6c', '#c94c52'], ['#ffc64b', '#df9a2b'], ['#5fc7b0', '#389c8a'], ['#f3a1bd', '#d3759a'], ['#6fa8ef', '#4a7fca'], ['#fbeeda', '#dcc7a8'], ['#e88a4d', '#c0652f']];
  function building(g, b, S) {
    const [f, d] = WALLS[(b.id * 3 + (b.k * 3 | 0)) % 7], h = S - b.top, n = Math.max(1, Math.floor((b.w - 26) / 66)), sp = (b.w - 14) / n;
    box(g, b.x - 3, b.top + 6, b.w + 6, h, INK); box(g, b.x, b.top + 6, b.w, h, f); box(g, b.x + b.w - 14, b.top + 6, 14, h, d); box(g, b.x, b.top + 22, b.w, 14, d);
    for (let r = 0; b.top + 62 + r * 98 < S - 60; r++) for (let i = 0; i < n; i++) {
      const x = b.x + sp * (i + .5) - 14, y = b.top + 62 + r * 98, v = (b.id * 7 + r * 5 + i * 3) % 9;
      box(g, x - 3, y - 3, 34, 52, INK); box(g, x, y, 28, 46, v === 2 ? '#ffe28a' : '#356f8f'); if (v !== 2) { g.fillStyle = '#7fc6da'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20, y); g.lineTo(x, y + 28); g.fill(); }
      box(g, x + 12.5, y, 3, 46, '#fff'); box(g, x, y + 20, 28, 3, '#fff'); box(g, x - 6, y + 48, 40, 7, '#fff');
      if (v === 4 || v === 7) { box(g, x - 3, y + 40, 34, 11, '#b3502c'); for (let k = 0; k < 4; k++) { el(g, x + 1 + k * 9, y + 37, 5, 5, 0, '#2f9e5b', 0); el(g, x + 1 + k * 9, y + 33, 3, 3, 0, k % 2 ? '#e5382c' : '#ffd84a', 0); } }
      if (v === 2) { el(g, x + 14, y + 27, 8, 9, 0, '#7a4a2e', 0); box(g, x + 5, y + 34, 18, 12, '#b0436e'); }
    }
    // Baca, çanak ve kiremit
    if (b.k > .45) { const x = b.x + b.w * (b.k - .25); box(g, x - 3, b.top - 45, 30, 50, INK); box(g, x, b.top - 42, 24, 47, '#c9704a'); box(g, x + 17, b.top - 42, 7, 47, '#9c4c30'); box(g, x - 6, b.top - 49, 36, 10, INK); box(g, x - 3, b.top - 46, 30, 4, '#f0b08c'); }
    else { const x = b.x + b.w * (.3 + b.k); g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(x, b.top); g.lineTo(x, b.top - 26); g.stroke(); el(g, x + 3, b.top - 32, 8, 17, .6, '#eef4f6', 2.5); }
    box(g, b.x - 13, b.top - 3, b.w + 26, 28, INK); box(g, b.x - 10, b.top, b.w + 20, 22, '#d9502f'); box(g, b.x - 10, b.top, b.w + 20, 6, '#ff8158');
    g.strokeStyle = '#a53620'; g.lineWidth = 2.5; g.beginPath(); for (let x = b.x + 4; x < b.x + b.w + 6; x += 15) { g.moveTo(x, b.top + 7); g.lineTo(x, b.top + 22); } g.stroke();
  }
  function line(g, l, t) {
    const age = t - l.hit, sag = 14 + (age < .5 ? Math.sin(age * 26) * 22 * (1 - age * 2) : 0), w = l.x2 - l.x, at = u => l.y + 4 * sag * u * (1 - u);
    g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); for (let i = 0; i <= 12; i++) g[i ? 'lineTo' : 'moveTo'](l.x + w * i / 12, at(i / 12)); g.stroke();
    const n = Math.max(2, Math.floor(w / 42)), col = ['#fff', '#e5382c', '#ffd84a', '#fff', '#4a7fca'];
    for (let i = 0; i < n; i++) { const u = (i + .6) / (n + .2), x = l.x + w * u, y = at(u), k = Math.sin(t * 2.5 + i + l.x) * .07, c = col[(i + (l.x | 0)) % 5]; g.save(); g.translate(x, y); g.rotate(k);
      if (i % 3 === 0) poly(g, [[-8, 0], [8, 0], [17, 9], [11, 15], [9, 13], [9, 34], [-9, 34], [-9, 13], [-11, 15], [-17, 9]], c, 2.5);
      else if (i % 3 === 1) poly(g, [[-11, 0], [11, 0], [13, 36], [3, 36], [0, 14], [-3, 36], [-13, 36]], c, 2.5); else poly(g, [[-13, 0], [13, 0], [13, 26], [-13, 26]], c, 2.5); g.restore(); }
  }
  function awning(g, a, t) {
    const dip = Math.max(0, .3 - (t - a.hit)) * 26, n = 5, X = i => a.x + (a.x2 - a.x) * i / n, Y = i => a.y + (a.y2 - a.y) * i / n + dip * i / n;
    poly(g, [[a.x, a.y], [a.x2, a.y2 + dip], [a.x2, a.y2 + 17 + dip], [a.x, a.y + 17]], '#fff');
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#fff' : '#e5382c'; g.beginPath(); g.moveTo(X(i), Y(i)); g.lineTo(X(i + 1), Y(i + 1)); g.lineTo(X(i + 1), Y(i + 1) + 17); g.arc((X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2 + 17, (X(1) - X(0)) / 2, 0, Math.PI); g.closePath(); g.fill(); }
    g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(a.x, a.y + 58); g.lineTo(a.x2 - 4, a.y2 + 18 + dip); g.stroke();
  }
  function gull(g, x, y, t) {
    const f = Math.sin(t * 9 + x) * 16; g.save(); g.translate(x, y); fish(g, -20, 13, .65, t);
    poly(g, [[-2, -4], [-14, -14 - f], [-38, -10 - f * 1.5], [-12, 6]], '#dfe8ee', 2.5); el(g, 0, 0, 20, 10, 0, '#fff', 2.5); poly(g, [[4, -5], [20, -16 - f], [42, -8 - f * 1.5], [16, 6]], '#fff', 2.5); poly(g, [[-32, -4], [-23, -3], [-24, 4]], '#ffb02e', 2); el(g, -17, -5, 9, 8, 0, '#fff', 2.5); el(g, -19, -6, 2, 2, 0, INK, 0); g.restore();
  }
  function dog(g, d, t) {
    const x = d.x, y = d.y, a = d.awake; g.save(); g.translate(x, y);
    if (!a) { el(g, 0, -12, 32, 14, 0, '#a86a3d'); el(g, 26, -10, 15, 11, .1, '#c68a55'); el(g, 18, -14, 6, 11, .5, '#6f4022', 2); g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(28, -13); g.lineTo(35, -13); g.stroke(); el(g, 40, -11, 3.5, 3, 0, INK, 0);
      g.fillStyle = INK; g.font = '20px "Lilita One",sans-serif'; const k = t * .7 % 1; g.globalAlpha = 1 - k; g.fillText('z', 38 + k * 12, -28 - k * 26); g.fillText('Z', 46 + k * 16, -40 - k * 30); }
    else { const j = Math.abs(Math.sin(t * 13)) * 9; g.translate(0, -j); for (const i of [-20, -10, 8, 18]) limb(g, [i, -20, i + Math.sin(t * 16 + i) * 7, -3 + j * .6], 7, '#a86a3d'); limb(g, [-24, -32, -42, -48 + Math.sin(t * 22) * 8], 7, '#a86a3d'); el(g, 0, -28, 28, 14, 0, '#a86a3d'); el(g, 28, -42, 15, 13, 0, '#c68a55'); el(g, 16, -46, 6, 12, .5, '#6f4022', 2); poly(g, [[34, -40], [52, -46], [48, -32]], '#8c2140', 2.5); el(g, 30, -47, 3, 3.5, 0, '#fff', 1); el(g, 44, -48, 4, 3, 0, INK, 0); }
    g.restore();
  }

  const SKIN = ['#f2bf94', '#d99a6c', '#ffd2ac', '#c4855a'], TOP = ['#e5382c', '#4a7fca', '#ffd84a', '#2f9e5b', '#b0436e', '#f08a3c'];
  function person(g, i, t) {
    const a = Math.sin(t * 11 + i * 2), c = TOP[i % 6], s = SKIN[i % 4];
    limb(g, [-9, 18, -10 - a * 11, 38], 10, '#3d4668'); limb(g, [9, 18, 10 + a * 11, 38], 10, '#3d4668');
    const hx = 27, hy = -42 + a * 8; limb(g, [14, -8, 26, -16, hx, hy], 9, c);
    g.save(); g.translate(hx, hy); g.rotate(a * .3);
    if (i % 4 === 0) { limb(g, [0, 26, 0, -34], 4, '#d8a25c'); poly(g, [[-11, -34], [11, -34], [15, -56], [-15, -56]], '#ffd84a', 2.5); }
    else if (i % 4 === 1) { el(g, 2, -12, 8, 17, .3, '#4a7fca', 2.5); el(g, 0, -4, 6, 3, .3, '#fff', 0); }
    else if (i % 4 === 2) { limb(g, [0, 4, 0, -16], 5, '#8b8f9c'); el(g, 0, -26, 13, 13, 0, '#5b6070', 2.5); }
    else { el(g, 0, -11, 13, 13, 0, '#d98a3a', 2.5); el(g, 0, -11, 5, 5, 0, '#e9c49a', 2); }
    g.restore();
    el(g, 0, 4, 20, 24, 0, c); if (i % 4 === 2) { poly(g, [[-11, -4], [11, -4], [15, 24], [-15, 24]], '#fff', 0); }
    limb(g, [-14, -6, -28, 6 + a * 6], 9, c);
    el(g, 2, -30, 17, 17, 0, s);
    if (i % 3 === 0) { g.fillStyle = '#b0436e'; g.beginPath(); g.arc(1, -32, 18, 2.4, 6.1); g.quadraticCurveTo(0, -36, -12, -19); g.fill(); }
    else if (i % 3 === 1) { g.fillStyle = '#5a5f70'; g.beginPath(); g.arc(1, -36, 17, Math.PI, 0); g.lineTo(26, -35); g.lineTo(-16, -33); g.fill(); }
    else { g.fillStyle = '#3a2620'; g.beginPath(); g.arc(1, -34, 17, 3, 6); g.fill(); }
    g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(1, -36); g.lineTo(7, -33); g.moveTo(17, -36); g.lineTo(12, -33); g.stroke(); el(g, 5, -30, 2, 2.4, 0, INK, 0); el(g, 14, -30, 2, 2.4, 0, INK, 0);
    el(g, 10, -20, 5, 3.500 + a * 1.5, 0, '#8c2140', 0); if (i % 3 === 1) { g.lineWidth = 5; g.beginPath(); g.moveTo(3, -24); g.lineTo(17, -24); g.stroke(); }
  }
  // Kalabalık insan kulesi gibi üst üste yığılır, süre uzadıkça büyür.
  function mob(g, x, S, t, sec, calm) {
    const rows = Math.min(8, 5 + (sec / 18 | 0)), cols = Math.min(5, 2 + (sec / 14 | 0));
    for (let r = rows - 1; r >= 0; r--) for (let c = cols - 1; c >= 0; c--) { const i = r * 5 + c, q = calm ? 0 : t; g.save(); g.translate(x - 34 - c * 58 - r * 13 + Math.sin(q * 6 + i) * 5, S - 40 - r * 60 + Math.abs(Math.sin(q * 9 + i * 1.7)) * -13); person(g, i, q); g.restore(); }
    for (let i = 0; i < 7; i++) el(g, x + 6 - i * 46, S + 6 - Math.abs(Math.sin(t * 7 + i)) * 12, 32, 22, 0, '#f5e6cf', 0);
  }
  function sky(g, W, H, cx, t) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#38b6d4'); gr.addColorStop(.7, '#bdeee4'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    el(g, W * .78, H * .2, 58, 58, 0, '#fff3b8', 0);
    const wrap = (x, n) => ((x % n) + n) % n;
    g.fillStyle = '#ffffffd9'; for (let i = 0; i < 5; i++) { const x = wrap(i * 330 - cx * .05 - t * 6, W + 400) - 200, y = H * (.12 + .07 * (i * 3 % 5)); g.beginPath(); g.ellipse(x, y, 70, 15, 0, 0, TAU); g.ellipse(x - 14, y - 14, 30, 22, 0, 0, TAU); g.ellipse(x + 22, y - 9, 26, 17, 0, 0, TAU); g.fill(); }
    // Karşı kıyı
    const y = H - 470; g.fillStyle = '#7fcfd4';
    for (let k = -1; k < W / 760 + 1; k++) { const x = k * 760 - wrap(cx * .12, 760); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 190, y - 95, x + 380, y - 40); g.quadraticCurveTo(x + 570, y - 105, x + 760, y); g.lineTo(x + 760, y + 40); g.lineTo(x, y + 40); g.fill();
      g.fillStyle = '#5fb9c4'; g.fillRect(x + 150, y - 190, 40, 130); g.beginPath(); g.moveTo(x + 143, y - 190); g.lineTo(x + 170, y - 262); g.lineTo(x + 197, y - 190); g.fill(); g.fillRect(x + 142, y - 172, 56, 9);
      g.beginPath(); g.arc(x + 570, y - 100, 54, Math.PI, 0); g.arc(x + 516, y - 82, 28, Math.PI, 0); g.arc(x + 624, y - 82, 28, Math.PI, 0); g.fill(); g.fillRect(x + 490, y - 100, 160, 60);
      for (const q of [474, 660]) { g.fillRect(x + q, y - 205, 9, 160); g.beginPath(); g.moveTo(x + q - 3, y - 205); g.lineTo(x + q + 4.5, y - 238); g.lineTo(x + q + 12, y - 205); g.fill(); } g.fillStyle = '#7fcfd4'; }
    g.fillStyle = '#1f93b8'; g.fillRect(0, y + 28, W, H); g.fillStyle = '#5fc3dc'; for (let i = 0; i < 12; i++) g.fillRect(wrap(i * 173 - cx * .17, W + 120) - 60, y + 50 + i * 37 % 110, 46, 4);
    const f = wrap(700 - cx * .2 - t * 14, W + 500) - 250; poly(g, [[f - 95, y + 58], [f + 95, y + 58], [f + 78, y + 84], [f - 78, y + 84]], '#fff', 0); box(g, f - 66, y + 36, 128, 22, '#fff'); box(g, f - 42, y + 18, 74, 18, '#ffd84a'); box(g, f - 5, y - 8, 17, 27, '#e5382c'); for (let i = 0; i < 6; i++) box(g, f - 56 + i * 20, y + 42, 11, 9, '#1f6f92');
    // Uzak evler
    for (let i = Math.floor(cx * .4 / 92) - 1; i < (cx * .4 + W) / 92 + 1; i++) { const q = Math.abs(i * 7919 % 97), x = i * 92 - cx * .4, h = 210 + q * 1.35; box(g, x, H - h, 93, h, ['#8ccfc6', '#a5d8c4', '#79c0c4'][q % 3]); poly(g, [[x - 5, H - h], [x + 46, H - h - 32], [x + 98, H - h]], '#e79b7d', 0); for (let r = 0; r < 4; r++) for (const c of [18, 56]) box(g, x + c, H - h + 26 + r * 46, 17, 24, '#5aa7b2'); }
  }
  return { INK, COATS, el, poly, limb, box, fish, cat, building, line, awning, gull, dog, mob, sky, person };
})();
