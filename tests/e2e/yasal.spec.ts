import { expect, test, type Page } from '@playwright/test'
import ar from '../../src/messages/ar.json' with { type: 'json' }
import en from '../../src/messages/en.json' with { type: 'json' }
import ku from '../../src/messages/ku.json' with { type: 'json' }
import tr from '../../src/messages/tr.json' with { type: 'json' }
import zza from '../../src/messages/zza.json' with { type: 'json' }

// Yasal sayfalar, 404 ve hata (docs/04-sayfalar/08-yasal-ve-hata-sayfalari.md). Başlıklar "yasal" ile başlar (`pnpm test:e2e --grep yasal`).
// Sunucu: `pnpm start:test` (APP_ENV=development, sabit an, seed). Salt okunur: seed'de yalnızca Türkçe yasal metin vardır ve yalnızca Türkçe
// çevirisi `tamam`dır; öteki dillerde Türkçe metin + "Bu içerik henüz çevrilmedi" notu beklenir.
const SABIT_AN = new Date('2026-10-27T16:28:00+03:00')
const MESAJLAR = { tr, en, ar, ku, zza } as const
const DILLER = ['tr', 'en', 'ar', 'ku', 'zza'] as const
const SAYFALAR = [
  { yol: 'kvkk', anahtar: 'kvkk' },
  { yol: 'cerez-politikasi', anahtar: 'cookies' },
  { yol: 'kunye', anahtar: 'imprint' },
] as const

test.describe.configure({ timeout: 90_000 })
expect.configure({ timeout: 15_000 })

async function ac(page: Page, adres: string) {
  await page.clock.setFixedTime(SABIT_AN)
  const yanit = await page.goto(adres)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  return yanit
}

test.describe('yasal · sayfalar', () => {
  for (const dil of DILLER) {
    for (const s of SAYFALAR) {
      test(`yasal: /${dil}/${s.yol} açılır, taslak notu ve çeviri durumu doğru`, async ({ page }) => {
        const m = MESAJLAR[dil]
        const yanit = await ac(page, `/${dil}/${s.yol}`)
        expect(yanit?.status()).toBe(200)
        await expect(page.locator('html')).toHaveAttribute('lang', dil)
        await expect(page.locator('html')).toHaveAttribute('dir', dil === 'ar' ? 'rtl' : 'ltr')
        await expect(page.getByRole('heading', { level: 1, name: m.meta.pages[s.anahtar] })).toBeVisible()

        // Seed'deki taslak metin görünür (başında "[Taslak …]" notu).
        await expect(page.getByText('[Taslak', { exact: false }).first()).toBeVisible()

        // Çevirisi tamam olmayan dilde Türkçe metin + not; Türkçe metin lang="tr" ile işaretlenir.
        const not = page.getByText(m.common.untranslated, { exact: true })
        if (dil === 'tr') {
          await expect(not).toHaveCount(0)
        } else {
          await expect(not).toBeVisible()
          await expect(page.locator('main [lang="tr"]').filter({ hasText: '[Taslak' }).first()).toBeVisible()
        }

        // Ham Lexical sayfaya gitmez: ne görünür HTML'e ne de (kaçışlı) RSC verisine. `textFormat` ve `"root"` yalnızca Lexical düğümünde vardır.
        const html = await page.content()
        expect(html).not.toMatch(/textFormat/)
        expect(html).not.toMatch(/\\*"root\\*":/)
        expect(html).not.toMatch(/\\*"type\\*":\\*"paragraph/)
      })
    }
  }

  test('yasal: "Son güncelleme" satırı ve ekmek kırıntısı', async ({ page }) => {
    await ac(page, '/tr/kvkk')
    await expect(page.getByText('Son güncelleme: 27 Ekim 2026', { exact: true })).toBeVisible()
    const ekmek = page.getByRole('navigation', { name: tr.nav.breadcrumb })
    await expect(ekmek.getByRole('link', { name: tr.nav.home })).toBeVisible()
    await expect(ekmek.getByText(tr.meta.pages.kvkk)).toHaveAttribute('aria-current', 'page')
    await ac(page, '/en/kunye')
    await expect(page.getByText('Last updated: 27 October 2026', { exact: true })).toBeVisible()
  })

  test('yasal: alt bilgi bağlantıları doğru adreslere gider, "Açık Rıza" bağlantısı yok', async ({ page }) => {
    await ac(page, '/tr')
    const yasal = page.getByRole('navigation', { name: tr.footer.legal })
    await expect(yasal.getByRole('link')).toHaveCount(3)
    await expect(page.getByRole('link', { name: /açık rıza/i })).toHaveCount(0)
    for (const s of SAYFALAR) {
      await expect(yasal.getByRole('link', { name: tr.footer[s.anahtar] })).toHaveAttribute('href', `/tr/${s.yol}`)
    }
    // Bir bağlantıya tıklanınca sayfa açılır (istemci bağlanmadan tıklama tam sayfa gezinmesine düşse de sonuç aynıdır).
    await yasal.getByRole('link', { name: tr.footer.cookies }).click()
    await expect(page).toHaveURL(/\/tr\/cerez-politikasi$/)
    await expect(page.getByRole('heading', { level: 1, name: tr.meta.pages.cookies })).toBeVisible()
  })

  test('yasal: sayfa başlığı sekme adına yansır ve dizine alınabilir', async ({ page }) => {
    await ac(page, '/tr/kunye')
    await expect(page).toHaveTitle(tr.meta.titleTemplate.replace('{page}', tr.meta.pages.imprint))
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0)
  })

  test('yasal: yatay taşma yok (her genişlikte, en uzun metinli sayfalar)', async ({ page }) => {
    for (const adres of ['/ar/kvkk', '/zza/kvkk', '/tr/cerez-politikasi', '/en/kunye']) {
      await ac(page, adres)
      const tasma = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(tasma, adres).toBeLessThanOrEqual(0)
    }
  })

  test('yasal: Arapçada Türkçeye düşen metin lang="tr" dir="ltr" ile işaretlenir', async ({ page }) => {
    await ac(page, '/ar/kvkk')
    await expect(page.locator('main div[lang="tr"][dir="ltr"]').filter({ hasText: '[Taslak' })).toBeVisible()
  })
})

test.describe('yasal · 404 ve hata', () => {
  for (const adres of ['/tr/yok-boyle', '/yok-boyle']) {
    test(`yasal: ${adres} 404 sayfasını üst çubuk ve alt bilgiyle gösterir`, async ({ page }) => {
      const yanit = await ac(page, adres)
      expect(yanit?.status()).toBe(404)
      expect(new URL(page.url()).pathname).toBe('/tr/yok-boyle')
      await expect(page.getByRole('heading', { level: 1, name: tr.common.notFoundTitle })).toBeVisible()
      await expect(page.getByText(tr.common.notFoundText)).toBeVisible()
      await expect(page.locator('header[data-kabuk="ust-cubuk"]')).toBeVisible()
      await expect(page.locator('footer[data-kabuk="alt-bilgi"]')).toBeVisible()
      await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(1)

      const duzgun = page.locator('main').getByRole('link')
      await expect(duzgun.filter({ hasText: tr.nav.home }).first()).toHaveAttribute('href', '/tr')
      await expect(page.locator('main').getByRole('link', { name: tr.nav.programs })).toHaveAttribute('href', '/tr/programlar')
      await expect(page.locator('main').getByRole('link', { name: tr.nav.madrasas })).toHaveAttribute('href', '/tr/medreseler')
    })
  }

  test('yasal: 404 sayfası Arapçada sağdan sola ve Arapça metinli', async ({ page }) => {
    const yanit = await ac(page, '/ar/yok-boyle')
    expect(yanit?.status()).toBe(404)
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.getByRole('heading', { level: 1, name: ar.common.notFoundTitle })).toBeVisible()
  })

  test('yasal: hata sayfası ayrıntı göstermez, "Yeniden dene" ile toparlanır', async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: 'hata-fikstur', value: '1', url: baseURL! }])
    await ac(page, '/tr/bilesenler/hata')
    await expect(page.getByRole('heading', { level: 1, name: tr.common.errorTitle })).toBeVisible()
    await expect(page.getByText(tr.common.errorText)).toBeVisible()
    await expect(page.locator('header[data-kabuk="ust-cubuk"]')).toBeVisible()
    await expect(page.locator('footer[data-kabuk="alt-bilgi"]')).toBeVisible()
    await expect(page.getByRole('link', { name: tr.nav.home }).first()).toBeVisible()
    // Hata iletisi ziyaretçiye sızmaz.
    expect(await page.content()).not.toContain('HATA-FIKSTURU-AYRINTISI')

    // Sorun giderilir (çerez silinir) ve düğmeye basılır: sayfa toparlanır. İstemci bağlanmadan tıklama kaybolabilir: yeniden denenir.
    await context.clearCookies()
    await expect(async () => {
      await page.getByRole('button', { name: tr.actions.retry }).click({ timeout: 2_000 })
      await expect(page.getByRole('heading', { level: 1, name: 'Hata fikstürü toparlandı' })).toBeVisible({ timeout: 3_000 })
    }).toPass({ timeout: 20_000, intervals: [250, 500, 1_000] })
  })
})
