// Tarayıcı denemesi: node test/ui.js <ekran görüntüsü klasörü>
const { chromium } = require('playwright'), A = require('node:assert'), P = require('path');
const out = process.argv[2], url = 'file://' + P.resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async (w, h, save) => { const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', e => errs.push(e.message)); if (save) await p.addInitScript(v => localStorage.setItem('kedi.v1', v), JSON.stringify(save)); await p.route(/^https/, r => r.abort()); await p.goto(url); await p.waitForTimeout(500); return p; };
  const pull = async (p, dx, dy, up = true) => { await p.mouse.move(200, 400); await p.mouse.down(); await p.mouse.move(200 + dx, 400 + dy, { steps: 4 }); if (up) await p.mouse.up(); };
  const shot = (p, n) => p.screenshot({ path: `${out}/${n}.png` });
  const wide = async () => { const p = await open(720, 900, { total: 130, cat: 'gobek', best: 90 }); await shot(p, '6-genis'); await p.click('[data-c=duman]'); await pull(p, -90, 80); await p.waitForTimeout(450); await shot(p, '7-genis-ucus'); A.equal(await p.isVisible('#title'), false); };
  const small = async () => { const p = await open(360, 560); await shot(p, '8-kucuk'); await p.click('[data-c=zeytin]'); A.match(await p.textContent('#trait'), /250 balık/); A.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); };
  const key = async () => { const p = await open(390, 780); await p.focus('#game'); await p.keyboard.press('ArrowUp'); await p.keyboard.press(' '); await p.waitForTimeout(150); A.equal(await p.isVisible('#title'), false); await p.keyboard.press('p'); A.match(await p.textContent('#say'), /Mola/); const a = await p.textContent('#score'); await p.waitForTimeout(400); A.equal(await p.textContent('#score'), a); await p.keyboard.press('p'); A.equal(await p.getAttribute('#pause', 'aria-label'), 'Duraklat'); };
  const main = async () => {
    const p = await open(390, 780); await shot(p, '1-giris'); await pull(p, -75, 75, false); await p.waitForTimeout(250); await shot(p, '2-nisan'); await p.mouse.up(); await p.waitForTimeout(330); await shot(p, '3-ucus');
    const n = +await p.textContent('#fishN'); await pull(p, -70, 70, false); await p.waitForTimeout(120); await shot(p, '4-hava'); await p.mouse.up();
    let seen = 0; for (let i = 0; i < 60 && !(await p.isVisible('#res')); i++) { await p.waitForTimeout(300); if (!seen && i > 8) { seen = 1; await shot(p, '4b-kalabalik'); } }
    A.equal(await p.isVisible('#res'), true); await shot(p, '5-bitis'); const sv = await p.evaluate(() => JSON.parse(localStorage.getItem('kedi.v1'))); A.equal(sv.runs, 1); A.ok(sv.best > 0); await p.click('#again'); A.equal(await p.isVisible('#title'), true); A.equal(await p.textContent('#fishN'), '3');
  };
  await Promise.all([main(), wide(), small(), key()]); A.deepEqual(errs, []); await b.close(); console.log('arayüz tamam');
})().catch(e => { console.error(e); process.exit(1); });
