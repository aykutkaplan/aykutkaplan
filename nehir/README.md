# Nehir

Tek parmakla oynanan bulmaca prototipi. `index.html` dosyasını tarayıcıda açmak yeterli, derleme adımı yok.

- `engine.js`: kurallar, zorluk ve puan (ekrandan bağımsız)
- `game.js`: çizim, girdi, ses, kayıt

```
node --test test/engine.test.js      # kural testleri
node test/ui.js /tmp                 # tarayıcı akışı (Playwright ister)
node test/sim.js 10 endless orta     # botla denge ölçümü
```
