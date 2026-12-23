// Saha, oyuncular ve efektler.
const Cizim = (F => {
  const INK = '#26221c', TAU = Math.PI * 2, M = 170, TEAM = [['#2f86ea', '#1a58a8'], ['#f47a2c', '#b8480f']], SK = ['#f0c097', '#c98a5e', '#ffd6b0', '#8f5a3a', '#e2a878', '#b57a50'], HAIR = ['#2b1d17', '#6b3d1e', '#15131a', '#1c1614', '#c98b3b', '#3a2620'];
  const el = (g, x, y, a, b, f, line = 0, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); if (line) { g.lineWidth = line * 2; g.strokeStyle = INK; g.stroke(); } g.fillStyle = f; g.fill(); };
  const bar = (g, x, y, w, h, f, line = 0) => { if (line) { g.fillStyle = INK; g.fillRect(x - line, y - line, w + line * 2, h + line * 2); } g.fillStyle = f; g.fillRect(x, y, w, h); };
  // Zemin bir kez çizilir. u, ters çevrilen görünümde gölgeyi hep aşağıya düşürür.
  function field(u) {
    const c = document.createElement('canvas'); c.width = F.W + M * 2; c.height = F.H + M * 2; const g = c.getContext('2d'); let r = 5; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
    g.fillStyle = '#c99a5b'; g.fillRect(0, 0, c.width, c.height);
    // Tribün
    const crowd = (x, y, w, h) => { bar(g, x, y, w, h, '#8a6a45'); const up = w > h; for (let a = 0; a < (up ? h : w) / 24 | 0; a++) for (let b = 0; b < (up ? w : h) / 21 | 0; b++) { const X = x + 11 + (up ? b * 21 : a * 24), Y = y + 12 + (up ? a * 24 : b * 21); if (rnd() < .13) continue; el(g, X, Y, 8.5, 7, ['#2f86ea', '#f47a2c', '#fff4dc', '#d42a2a', '#ecc98d'][rnd() * 5 | 0]); el(g, X, Y - u * 2, 5, 5, SK[rnd() * 6 | 0]); } };
    crowd(18, 20, 96, c.height - 40); crowd(c.width - 114, 20, 96, c.height - 40); crowd(130, 14, F.W + 80, 74); crowd(130, c.height - 88, F.W + 80, 74);
    g.translate(M, M); bar(g, -34, -34, F.W + 68, F.H + 68, '#d8ac6b'); bar(g, -12, -12, F.W + 24, F.H + 24, INK);
    for (let i = 0; i < 16; i++) bar(g, 0, i * 100, F.W, 100, i % 2 ? '#4f9a3f' : '#5aa848');
    for (let i = 0; i < 900; i++) { const x = rnd() * F.W, y = rnd() * F.H; g.strokeStyle = rnd() < .5 ? '#6cb857' : '#438735'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 6 - 3, y - u * 7); g.stroke(); }
    g.globalAlpha = .4; for (const [x, y, a] of [[500, 800, 70], [500, 110, 90], [500, 1490, 90], [290, 700, 50], [710, 900, 50], [250, 1130, 45], [750, 470, 45]]) el(g, x, y, a, a * .6, '#b98d4e', 0, rnd()); g.globalAlpha = 1;
    g.strokeStyle = '#f6fbe8'; g.lineWidth = 6; g.strokeRect(8, 8, F.W - 16, F.H - 16); g.beginPath(); g.moveTo(8, 800); g.lineTo(F.W - 8, 800); g.stroke(); g.beginPath(); g.arc(500, 800, 120, 0, TAU); g.stroke(); el(g, 500, 800, 8, 8, '#f6fbe8');
    for (const s of [0, 1]) { const Y = v => s ? F.H - v : v; g.beginPath(); g.moveTo(230, Y(8)); g.lineTo(230, Y(225)); g.lineTo(770, Y(225)); g.lineTo(770, Y(8)); g.moveTo(330, Y(8)); g.lineTo(330, Y(85)); g.lineTo(670, Y(85)); g.lineTo(670, Y(8)); g.stroke();
      const y = s ? F.H : -58; bar(g, 380, y, 240, 58, s ? '#1a58a8' : '#b8480f', 6); g.strokeStyle = '#ffffff99'; g.lineWidth = 2; g.beginPath(); for (let x = 392; x < 620; x += 13) { g.moveTo(x, y); g.lineTo(x, y + 58); } for (let q = 8; q < 58; q += 12) { g.moveTo(380, y + q); g.lineTo(620, y + q); } g.stroke(); bar(g, 372, s ? F.H - 6 : -6, 12, 12, '#fff', 3); bar(g, 616, s ? F.H - 6 : -6, 12, 12, '#fff', 3); }
    for (const [x, y, w, h] of F.WALLS) { g.fillStyle = '#1f3b1866'; g.fillRect(x + u * 9, y + u * 14, w, h); }
    F.WALLS.forEach(([x, y, w, h], i) => {
      const crate = w === h; bar(g, x, y, w, h, crate ? '#b9803f' : '#c9a468', 4); const lip = 11; g.fillStyle = crate ? '#7d5223' : '#94743f'; g.fillRect(x, u > 0 ? y + h - lip : y, w, lip);
      const ty = u > 0 ? y : y + lip, th = h - lip; bar(g, x, ty, w, th, crate ? '#d49a52' : '#e8c88d'); g.strokeStyle = crate ? '#8d5e2a' : '#b8935a'; g.lineWidth = 3;
      if (crate) { g.strokeRect(x + 6, ty + 6, w - 12, th - 12); g.beginPath(); g.moveTo(x + 8, ty + 8); g.lineTo(x + w - 8, ty + th - 8); g.moveTo(x + w - 8, ty + 8); g.lineTo(x + 8, ty + th - 8); g.stroke(); }
      else { g.beginPath(); if (w > h) for (let q = 38; q < w - 10; q += 38) { g.moveTo(x + q, ty); g.lineTo(x + q, ty + th); } else for (let q = 34; q < th - 8; q += 34) { g.moveTo(x, ty + q); g.lineTo(x + w, ty + q); } g.stroke(); g.fillStyle = '#fff6dd88'; g.fillRect(x, u > 0 ? ty : ty + th - 4, w, 4); }
    });
    return c;
  }
  const GL = { tabanca: [17, 6], makineli: [25, 8], pompali: [33, 8], tufek: [36, 7], durbunlu: [48, 6] };
  function gun(g, k, x, y) { const [l, w] = GL[k]; bar(g, x, y - w / 2, l, w, '#4a4d52', 2.5); if (k !== 'tabanca') bar(g, x - 7, y - w / 2 + 1, 9, w - 2, k === 'pompali' || k === 'durbunlu' ? '#9c6630' : '#2f3236', 2); if (k === 'tufek') bar(g, x + 9, y + 2, 7, 9, '#9c6630', 2); if (k === 'makineli') bar(g, x + 8, y + 3, 5, 10, '#2f3236', 2); if (k === 'durbunlu') bar(g, x + 6, y - 7, 15, 5, '#1d1f22', 1.5); bar(g, x + l - 4, y - 1.5, 4, 3, '#1d1f22'); }
  function ball(g, x, y, rot) { el(g, x + 3, y + 5, 13, 11, '#1f3b1866'); el(g, x, y, F.BR, F.BR, '#fff', 3); g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = INK; g.beginPath(); for (let i = 0; i < 5; i++) g[i ? 'lineTo' : 'moveTo'](Math.cos(i * 1.257) * 5, Math.sin(i * 1.257) * 5); g.fill(); for (let i = 0; i < 5; i++) el(g, Math.cos(i * 1.257) * 11, Math.sin(i * 1.257) * 11, 2.6, 2.6, INK); g.restore(); el(g, x, y, 3, 3, '#d42a2a'); }
  function player(g, p, o) {
    const tk = p.tack > 0, [c, d] = TEAM[p.team], run = Math.min(1, Math.hypot(p.vx, p.vy) / 200), f = Math.sin(o.t * 13 + p.id) * 11 * run, va = Math.atan2(p.vy, p.vx);
    el(g, p.x + o.u * 5, p.y + o.u * 8, 23, 18, '#1f3b1866'); g.save(); g.translate(p.x, p.y); g.save(); g.rotate(tk ? va : p.a);
    if (tk) { el(g, 20, -5, 15, 5, '#fff', 2.5); el(g, 16, 6, 14, 5, '#fff', 2.5); }
    else { el(g, f, -8, 9, 5, INK); el(g, -f, 8, 9, 5, INK); }
    if (o.ball) { el(g, 6, -21, 8, 5.500, SK[p.id], 2.5, -.6); el(g, 6, 21, 8, 5.500, SK[p.id], 2.5, .6); g.save(); g.rotate(1.2); gun(g, p.gun, -16, 9); g.restore(); }
    else if (!tk) { gun(g, p.gun, 15 - o.kick * 6, 7); }
    el(g, -2, 0, 13, 21, d, 3); el(g, -1, 0, 11, 19, c); if (p.arm > 0) { el(g, -2, 0, 9, 13, '#5c6350', 2); bar(g, -7, -8, 9, 3, '#8a937a'); bar(g, -7, 5, 9, 3, '#8a937a'); }
    if (!o.ball && !tk) { el(g, 13, 15, 6, 4.500, SK[p.id], 2.5, -.3); el(g, 21, 6, 5, 4.500, SK[p.id], 2.5); }
    el(g, 2, 0, 11, 11, SK[p.id], 3); g.fillStyle = HAIR[p.id]; g.beginPath(); g.arc(1, 0, 11, 1.1, 5.18); g.quadraticCurveTo(-1, 0, 6, 9.800); g.fill(); el(g, 11, -3.5, 1.6, 1.8, INK); el(g, 11, 3.5, 1.6, 1.8, INK); g.restore();
    if (o.hit > 0) { g.globalAlpha = o.hit; el(g, 0, 0, 24, 24, '#fff'); g.globalAlpha = 1; } g.restore();
  }
  // Oyuncunun gördüğü alanın çokgeni
  const CORN = [[0, 0], [F.W, 0], [0, F.H], [F.W, F.H]]; for (const [x, y, w, h] of F.WALLS) CORN.push([x, y], [x + w, y], [x, y + h], [x + w, y + h]);
  function sight(x, y) { const a = []; for (const [u, v] of CORN) { const t = Math.atan2(v - y, u - x); a.push(t - .0008, t, t + .0008); } return a.sort((p, q) => p - q).map(t => { const c = Math.cos(t), s = Math.sin(t), d = F.ray(x, y, c, s, 2200); return [x + c * d, y + s * d]; }); }
  const svg = k => { const [l] = GL[k], w = l * 1.25 + 14, x = (72 - w) / 2; return `<svg viewBox="0 0 72 30" aria-hidden="true" fill="currentColor"><rect x="${x + 12}" y="9" width="${w - 12}" height="6"/><rect x="${x + 8}" y="7" width="${w * .45}" height="10"/>${k === 'tabanca' ? `<path d="M${x + 9} 14h9l-3 13h-9z"/>` : `<path d="M${x - 2} 9h13v7l-13 7z"/><path d="M${x + 14} 16h7l-2 9h-7z"/>`}${k === 'tufek' ? `<path d="M${x + 27} 16h8q0 8 5 12h-8q-5-5-5-12z"/>` : ''}${k === 'makineli' ? `<rect x="${x + 25}" y="16" width="6" height="13"/>` : ''}${k === 'durbunlu' ? `<rect x="${x + 16}" y="1" width="20" height="5"/>` : ''}</svg>`; };
  const icon = { yelek: '<svg viewBox="0 0 72 30" aria-hidden="true" fill="currentColor"><path d="M23 2l6 0q7 7 14 0l6 0 3 9-4 3v14H24V14l-4-3z"/></svg>', bomba: '<svg viewBox="0 0 72 30" aria-hidden="true" fill="currentColor"><circle cx="35" cy="18" r="11"/><path d="M31 3h9v5h-9zM41 3l8 6-2 3-8-6z"/></svg>', flas: '<svg viewBox="0 0 72 30" aria-hidden="true" fill="currentColor"><path d="M29 7h14v21H29zM32 1h8v5h-8z"/><path d="M18 9l7 4M17 17h7M54 9l-7 4M55 17h-7" stroke="currentColor" stroke-width="3"/></svg>', sis: '<svg viewBox="0 0 72 30" aria-hidden="true" fill="currentColor"><circle cx="26" cy="18" r="9"/><circle cx="37" cy="12" r="10"/><circle cx="47" cy="19" r="8"/><path d="M24 18h24v9H24z"/></svg>' };
  return { M, TEAM, INK, el, bar, field, ball, player, sight, svg, icon };
})(Funye);
