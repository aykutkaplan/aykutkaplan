# Kaçak Kedi

İstanbul çatılarında geçen, tek parmakla oynanan sapan-koşu oyunu prototipi. `index.html` dosyasını tarayıcıda açmak yeterli, derleme adımı yok.

- `engine.js`: fizik, şehir üretimi, kalabalığın hızı, kedilerin huyları
- `art.js`: çizimler
- `game.js`: girdi, kamera, ses, kayıt

```
node --test test/engine.test.js   # kural testleri
node test/ui.js /tmp              # tarayıcı akışı (Playwright ister)
node test/sim.js 10 orta gobek    # botla tempo ölçümü
```
