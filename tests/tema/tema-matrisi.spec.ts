import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// Tema matrisi (docs/10 → "Tema matrisi"): 3 renk teması × 2 ana gösterim tonu için ana sayfa, Vakfımız ve medrese paneli açık Medreseler sayfalarında 1440 ve 390 px'te axe `color-contrast`
// ihlali olmamalı. Temalar yalnızca CSS belirteçlerini değiştirdiğinden tema, sayfa yüklendikten sonra `<html data-tema data-ton>` yazılarak uygulanır (yayındaki kayıt değişmez).
// Ekran görüntüleri `test-results/tema/<tema>-<ton>/` altına yazılır ve `design/goruntuler/temalar/` ile aynı havada olup olmadığı gözle incelenir.
const TEMALAR = ['zumrut', 'lacivert', 'komur'] as const
const TONLAR = ['gunbatimi', 'mavisaat'] as const
const GENISLIKLER = [1440, 390] as const

const medrese = (JSON.parse(readFileSync('seed/medreseler.json', 'utf8')) as { kayitlar: { slug: string }[] }).kayitlar[0]!.slug
const SAYFALAR = [
  { ad: 'ana-sayfa', yol: '/tr', panel: false },
  { ad: 'vakfimiz', yol: '/tr/vakfimiz', panel: false },
  { ad: 'medrese-paneli', yol: `/tr/medreseler?medrese=${medrese}`, panel: true },
] as const

test.describe.configure({ mode: 'serial' })

for (const tema of TEMALAR) {
  for (const ton of TONLAR) {
    test.describe(`tema matrisi · ${tema} · ${ton}`, () => {
      for (const genislik of GENISLIKLER) {
        for (const sayfa of SAYFALAR) {
          test(`${sayfa.ad} · ${genislik}px renk kontrastı`, async ({ page }) => {
            await page.setViewportSize({ width: genislik, height: genislik === 390 ? 844 : 900 })
            await page.goto(sayfa.yol, { waitUntil: 'load' })
            if (sayfa.panel) await page.getByRole('dialog').first().waitFor({ state: 'visible' })
            await page.evaluate(
              ([t, o]) => {
                document.documentElement.dataset.tema = t
                document.documentElement.dataset.ton = o
              },
              [tema, ton] as const,
            )
            // Geçişler ve tembel görseller otursun.
            await page.waitForTimeout(500)
            await page.screenshot({ path: `test-results/tema/${tema}-${ton}/${sayfa.ad}-${genislik}.png`, fullPage: false })
            const sonuc = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze()
            const ozet = sonuc.violations.flatMap((v) => v.nodes.map((n) => `${n.target.join(' ')} → ${n.any[0]?.message ?? v.help}`))
            expect(ozet, `${tema}/${ton} ${sayfa.ad} ${genislik}px`).toEqual([])
          })
        }
      }
    })
  }
}
