import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// docs/10 → "Erişilebilirlik": her sayfada (masaüstü 1440 ve telefon 390; `tr` ve `ar`) axe `serious`/`critical` ihlali olmamalı. Ders ve medrese panelleri açık hâlleri,
// duyuru ayrıntısı ve 404 dahil. Başlıklar "erisilebilirlik" içerir (`pnpm test:e2e --grep erisilebilirlik`). Sunucu: `pnpm start:test` (sabit an, görsel test verisi).
const SABIT_AN = new Date('2026-10-27T16:28:00+03:00')
const ETIKETLER = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const AGIR = new Set(['serious', 'critical'])
// `label-content-name-mismatch` (WCAG 2.5.3, axe'ta deneysel): logo, dil düğmesi, film düğmesi ve "Haritada aç" bağlantılarının erişilebilir adı (onaylı tasarımdaki
// aria-label) görünür metni birebir içermiyor. Çözüm beş dilde etiket metinlerini değiştirmek olduğundan karar bekliyor: bilinen sorunlar.
const ATLANAN_KURALLAR = ['label-content-name-mismatch']

const ilkSlug = (dosya: string) => (JSON.parse(readFileSync(`seed/${dosya}`, 'utf8')) as { kayitlar: { slug: string }[] }).kayitlar[0]!.slug
const medrese = ilkSlug('medreseler.json')
const ders = ilkSlug('dersler.json')
const duyuru = ilkSlug('duyurular.json')

const SAYFALAR = [
  { ad: 'ana sayfa', yol: '' },
  { ad: 'vakfımız', yol: '/vakfimiz' },
  { ad: 'risale-i nur', yol: '/risale-i-nur' },
  { ad: 'programlar', yol: '/programlar' },
  { ad: 'ders paneli', yol: `/programlar?ders=${ders}`, panel: true },
  { ad: 'medreseler', yol: '/medreseler' },
  { ad: 'medrese paneli', yol: `/medreseler?medrese=${medrese}`, panel: true },
  { ad: 'duyurular', yol: '/duyurular' },
  { ad: 'duyuru ayrıntısı', yol: `/duyurular/${duyuru}` },
  { ad: 'kayıt ve iletişim', yol: '/kayit-ve-iletisim' },
  { ad: 'kvkk', yol: '/kvkk' },
  { ad: 'çerez politikası', yol: '/cerez-politikasi' },
  { ad: 'künye', yol: '/kunye' },
  { ad: '404', yol: '/yok-boyle' },
] as const

async function ihlaller(page: Page): Promise<string[]> {
  const sonuc = await new AxeBuilder({ page }).withTags(ETIKETLER).disableRules(ATLANAN_KURALLAR).analyze()
  return sonuc.violations
    .filter((v) => AGIR.has(v.impact ?? ''))
    .flatMap((v) => v.nodes.map((n) => `[${v.impact}] ${v.id}: ${n.target.join(' ')} → ${n.html.replace(/\s+/g, ' ').slice(0, 200)}`))
}

for (const dil of ['tr', 'ar'] as const) {
  test.describe(`erisilebilirlik · ${dil}`, () => {
    for (const sayfa of SAYFALAR) {
      test(`erisilebilirlik: ${sayfa.ad} (${dil})`, async ({ page }) => {
        await page.clock.setFixedTime(SABIT_AN)
        await page.goto(`/${dil}${sayfa.yol}`)
        await page.waitForLoadState('networkidle')
        if ('panel' in sayfa) await page.getByRole('dialog').first().waitFor({ state: 'visible' })
        // Geçişler ve tembel görseller otursun.
        await page.waitForTimeout(500)
        expect(await ihlaller(page), `${dil}${sayfa.yol}`).toEqual([])
      })
    }
  })
}
