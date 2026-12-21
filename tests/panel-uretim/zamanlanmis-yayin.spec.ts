import { expect, test } from '@playwright/test'
import { BASE_URL, duyuruOlustur, duzenlemeEkraniAc, otomatikKaydet, rolBaglami } from '../panel/yardimci'

// Zamanlanmış yayın GERÇEK saatle (docs/12 → "Zamanlanmış yayın"): iş kuyruğu dakikada bir döner (`autoRun`), yalnızca üretim derlemesinde çalışır.
// Sunucu saatindeki sabit an (`SITE_NOW`) işin zamanlamasını etkilemez; yalnızca sayfalardaki "şimdi"yi sabitler.
test.setTimeout(6 * 60_000)

// "AA/GG/YYYY ss:dd ÖÖ" biçimini panelin tarih alanı kabul eder; saat dilimi bağlamdaki Europe/Istanbul.
function istanbulZamani(ekleSaniye: number): string {
  const parcalar = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: true })
      .formatToParts(new Date(Date.now() + ekleSaniye * 1000))
      .map((p) => [p.type, p.value]),
  ) as Record<string, string>
  return `${parcalar.month}/${parcalar.day}/${parcalar.year} ${parcalar.hour}:${parcalar.minute} ${parcalar.dayPeriod}`
}

test('zamanlanan yayın zamanı gelince 1–2 dakika içinde sayfaya yansır', async ({ browser }) => {
  const editor = await rolBaglami(browser, 'editor')
  // Oturumsuz ziyaretçi: yayındaki (önbellekli) sayfayı görür.
  const ziyaretci = await browser.newContext({ baseURL: BASE_URL })
  try {
    const eski = 'Zamanlanmış yayın eski başlık'
    const yeni = 'Zamanlanmış yayın yeni başlık'
    const d = await duyuruOlustur(editor, eski)
    const sayfaAdresi = `/tr/duyurular/${d.slug}`
    // Sayfayı önbelleğe al: eski başlık görünür.
    const ilk = await ziyaretci.request.get(sayfaAdresi)
    expect(ilk.status()).toBe(200)
    expect(await ilk.text()).toContain(eski)

    await otomatikKaydet(editor, d.id, { title: yeni })
    const sayfa = await editor.newPage()
    await duzenlemeEkraniAc(sayfa, `/admin/collections/announcements/${d.id}`)
    await expect(sayfa.locator('#action-save')).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
    await sayfa.locator('#action-save-popup .popup-button').click()
    await sayfa.locator('#schedule-publish').click()
    await sayfa.locator('.schedule-publish__type').getByText('Yayınla', { exact: true }).click()
    const girdi = sayfa.locator('#time input').first()
    await girdi.click()
    await sayfa.keyboard.type(istanbulZamani(75))
    await sayfa.keyboard.press('Enter')
    await sayfa.locator('#scheduled-publish-save').click()
    await expect(sayfa.getByText('Başarıyla planlandı.').first()).toBeVisible({ timeout: 15_000 })

    // Zamanlanana kadar yayındaki başlık eskidir.
    const yayindakiBaslik = async () => {
      const y = await editor.request.get(`/api/announcements/${d.id}?draft=false&depth=0&locale=tr&fallback-locale=none`)
      return ((await y.json()) as { title?: string }).title ?? ''
    }
    expect(await yayindakiBaslik()).toBe(eski)

    // Zaman gelince iş çalışır; yayın ve sayfa yenilemesi 1–2 dakikada (+ iş kuyruğunun dakikalık dönüşü) tamamlanır.
    await expect.poll(yayindakiBaslik, { timeout: 4 * 60_000, intervals: [5_000] }).toBe(yeni)
    await expect
      .poll(async () => (await ziyaretci.request.get(`${sayfaAdresi}`, { failOnStatusCode: false })).text(), { timeout: 60_000, intervals: [3_000] })
      .toContain(yeni)
  } finally {
    await ziyaretci.close()
    await editor.close()
  }
})
