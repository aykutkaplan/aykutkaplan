// Tarayıcı denemesi: node test/ui.js <ekran görüntüsü klasörü>
const { chromium } = require('playwright'), A = require('node:assert'), P = require('path'), G = require('../engine.js');
const out = process.argv[2], url = 'file://' + P.resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async (w, h, save) => { const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage();
    p.on('pageerror', e => errs.push(e.message)); if (save) await p.addInitScript(v => localStorage.getItem('nehir.v1') || localStorage.setItem('nehir.v1', v), JSON.stringify(save)); await p.route(/^https/, r => r.abort()); await p.goto(url); await p.waitForTimeout(300); return p; };
  const draw = async (p, path, up = true) => { const r = await p.locator('#board').boundingBox(), pad = r.width * .028, q = (r.width - 2 * pad) / 7, xy = c => [r.x + pad + (c % 7 + .5) * q, r.y + pad + ((c / 7 | 0) + .5) * q];
    await p.mouse.move(...xy(path[0])); await p.mouse.down(); for (const c of path.slice(1)) await p.mouse.move(...xy(c), { steps: 3 }); if (up) await p.mouse.up(); };
  const get = p => p.evaluate(() => JSON.parse(localStorage.getItem('nehir.v1')));
  const mk = (cells, tray, more = {}) => { const s = G.create(more.mode || 'endless', 5); s.log = []; const d = new Date(); s.day = d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); s.cells.fill(0); for (const [k, l] of Object.entries(cells)) l.forEach(c => s.cells[c] = +k); s.tray = tray; Object.assign(s, more); return { mode: s.mode, games: { [s.mode]: { s, undoTo: null } }, best: { endless: 0, day: 0, daily: 0 }, life: more.life || 0, sound: true, taught: true }; };

  let p = await open(390, 780); await p.waitForTimeout(700); await p.screenshot({ path: out + '/1-alistirma.png' });
  await draw(p, [25, 32, 31]); await p.waitForTimeout(450); await p.screenshot({ path: out + '/2-cicek.png' });
  await p.waitForTimeout(1700); let v = await get(p); A.equal(v.taught, true); A.equal(v.games.endless.s.moves, 0);

  const mid = mk({ 1: [8, 9, 10, 11, 12, 15, 22, 29, 30, 5], 2: [41], 3: [24] }, [4, 5, 3], { life: 60 }); mid.games.endless.s.green.fill(1, 28, 44); mid.games.endless.s.score = 640;
  p = await open(390, 780, mid); await draw(p, [19, 26, 33, 32, 31], false); await p.waitForTimeout(200); await p.screenshot({ path: out + '/3-onizleme.png' });
  await p.mouse.up(); await p.waitForTimeout(250); v = await get(p); let s = v.games.endless.s;
  A.equal(s.score, 640 + 5 + 10 * 6 * 6 + 30); A.equal(v.life, 60 + s.biggest);
  await p.click('#undo'); v = await get(p); A.equal(v.games.endless.s.score, 640); A.equal(v.life, 60); A.equal(await p.isDisabled('#undo'), true);
  await draw(p, [0, 1]); await p.waitForTimeout(100); A.match(await p.textContent('#toast'), /damlan yok/); A.equal((await get(p)).games.endless.s.moves, 0);
  await p.reload(); await p.waitForTimeout(200); A.equal(await p.textContent('#score'), '640');
  await p.focus('#board'); for (const k of [' ', 'ArrowRight', 'ArrowRight', ' ']) await p.keyboard.press(k); A.equal((await get(p)).games.endless.s.moves, 1);

  const last = mk({ 1: [9] }, [2, 3, 4], { mode: 'daily', moves: 23, log: Array.from({ length: 23 }, (_, i) => i % 3 === 2 ? 1 : 0), score: 700 });
  p = await open(390, 780, last); await draw(p, [40, 41]); await p.waitForTimeout(1200); A.equal(await p.isVisible('#over'), true); await p.screenshot({ path: out + '/4-bitis.png' });
  await p.click('#oUndo'); A.equal(await p.isVisible('#over'), false); A.equal((await get(p)).games.daily.s.moves, 23);

  const lv = mk({ 1: [8, 9, 10, 15, 17, 22] }, [2, 3, 4], {}); lv.games.endless.s.green.fill(1, 9, 49); lv.games.endless.s.green[48] = 0;
  p = await open(720, 900, lv); await draw(p, [23, 24]); await p.waitForTimeout(1300); A.equal((await get(p)).games.endless.s.level, 2); await p.screenshot({ path: out + '/5-vadi.png' });
  p = await open(360, 560, mid); await p.screenshot({ path: out + '/6-kucuk.png' });
  A.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('main').scrollHeight <= innerHeight), 'küçük ekranda taşma');
  A.deepEqual(errs, []); await b.close(); console.log('arayüz tamam');
})().catch(e => { console.error(e); process.exit(1); });
