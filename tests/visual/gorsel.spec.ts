import { test } from '@playwright/test'
import { karsilastir } from './compare'
import { argumanlariAyristir, ekranSec, type Secenekler } from './secim'

// Seçim scripts/test-gorsel.mjs'ten GORSEL_SECENEKLER ile gelir (doğrudan çalıştırılırsa hazır olan tüm ekranlar).
const secenekler: Secenekler = process.env.GORSEL_SECENEKLER
  ? (JSON.parse(process.env.GORSEL_SECENEKLER) as Secenekler)
  : argumanlariAyristir([])

for (const { ekran, genislik } of ekranSec(secenekler)) {
  test(`${ekran.ad} · ${genislik}`, async ({ browser, baseURL }) => {
    test.setTimeout(240_000)
    const sonuc = await karsilastir(browser, ekran, genislik, {
      kabuk: secenekler.kabuk,
      baseURL: baseURL ?? 'http://127.0.0.1:3100',
    })
    console.log(`${ekran.ad} · ${genislik}: ${sonuc.durum} → ${sonuc.klasor}`)
    // Atlanan ekran "geçti" sayılmaz: Playwright bunu atlandı olarak raporlar.
    test.skip(sonuc.durum === 'atlandi', sonuc.ozet)
    if (sonuc.durum === 'kaldi')
      throw new Error(`${ekran.ad} · ${genislik}\n${sonuc.ozet}\nRapor: ${sonuc.klasor}`)
  })
}
