# Fünye FC

Futbol + taktik nişancı, 3'e 3, yukarıdan görünüm. Botlarla oynamak için `index.html` yeterli, derleme adımı yok.

- `engine.js`: kurallar, silahlar, ekonomi, top fiziği, ağ görüntüsü
- `bots.js`: bot beyni
- `net.js`: online odalar (claude.ai `room` özelliği; oda sahibi maçı yürütür)
- `draw.js`, `game.js`: çizim, girdi, ses, ekranlar

```
node --test test/engine.test.js   # kural testleri
node test/ui.js /tmp              # tarayıcı + taklit odayla iki oyunculu deneme (Playwright ister)
node test/sim.js 8 2 1            # bot maçlarıyla denge ölçümü
```
