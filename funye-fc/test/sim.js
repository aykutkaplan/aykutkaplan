// Bot maçları: node test/sim.js [maç] [takım0 becerisi] [takım1 becerisi]
const F = require('../engine.js'), B = require('../bots.js'), [, , n = 8, a = 1, b = a] = process.argv;
const why = {}, len = [], win = [0, 0]; let picks = 0, kicks = 0, kills = 0, rounds = 0, mt = 0;
for (let g = 0; g < +n; g++) { const s = F.create(); let l = 0, t0 = 0;
  while (s.phase !== 'over' && s.time < 1800) { F.step(s, s.ps.map(p => { s.skill = p.team ? +b : +a; return B.think(s, p, 1 / 60); }), 1 / 60);
    for (const e of s.ev) if (e[0] > l) { l = e[0]; if (e[2] === 'whistle') t0 = s.time; if (e[2] === 'round') { rounds++; why[e[4]] = (why[e[4]] || 0) + 1; len.push(s.time - t0); } if (e[2] === 'pick') picks++; if (e[2] === 'kick') kicks++; if (e[2] === 'kill') kills++; } }
  win[Math.max(0, s.winner)]++; mt += s.time / n; }
len.sort((x, y) => x - y); console.log(`beceri ${a}-${b}`, 'galibiyet', win, 'raund sonu', why, 'raund sn', len.map(x => x | 0)[len.length >> 1], '-', len[len.length * .9 | 0] | 0, 'raund başına top alma', (picks / rounds).toFixed(1), 'şut/pas', (kicks / rounds).toFixed(1), 'saf dışı', (kills / rounds).toFixed(1), 'maç dk', (mt / 60).toFixed(1));
