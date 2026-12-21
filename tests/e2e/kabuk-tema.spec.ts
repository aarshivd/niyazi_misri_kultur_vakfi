import { existsSync, readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

// Kabul ölçütü: Görünüm ve düzen'de tema `lacivert` yayınlanınca kabuk ve sayfalar Lacivert tonlarıyla çizilir (ISR önbelleği tazelenir);
// `zumrut`'a dönünce Zümrüt'e. Yönetici oturumu `pnpm test:yonetici` ile kurulan test hesabından (git dışı tests/.yonetici.json).
const KIMLIK = 'tests/.yonetici.json'

test.describe('kabuk · tema', () => {
  test.skip(!process.env.CI && !existsSync(KIMLIK), 'test yöneticisi yok: pnpm test:yonetici')

  test('kabuk: tema yayınlanınca sayfa önbelleği tazelenir (lacivert → zumrut)', async ({ request, page }, testInfo) => {
    test.skip(testInfo.project.name !== 'masaustu', 'bir kez yeterli')
    const { email, password } = JSON.parse(readFileSync(KIMLIK, 'utf8')) as { email: string; password: string }

    const oturum = await request.post('/api/users/login', { data: { email, password } })
    expect(oturum.ok()).toBe(true)
    const { token } = (await oturum.json()) as { token: string }
    const yayinla = (theme: 'lacivert' | 'zumrut') =>
      request.post('/api/globals/appearance', { headers: { Authorization: `JWT ${token}` }, data: { theme, _status: 'published' } })
    const kokTema = async () => /<html[^>]*data-tema="([a-z]+)"/.exec(await (await request.get('/tr/vakfimiz')).text())?.[1]

    // Önbelleğe alınmış sayfa Zümrüt.
    expect(await kokTema()).toBe('zumrut')
    try {
      expect((await yayinla('lacivert')).ok()).toBe(true)
      await expect.poll(kokTema, { timeout: 15_000 }).toBe('lacivert')

      await page.goto('/tr/vakfimiz')
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-night').trim().toUpperCase())).toBe('#0B1520')
      const alt = await page.locator('[data-kabuk="alt-bilgi"]').evaluate((e) => getComputedStyle(e).backgroundColor)
      expect(alt).toBe('rgb(16, 29, 43)') // Lacivert --color-night-2 #101D2B
    } finally {
      expect((await yayinla('zumrut')).ok()).toBe(true)
    }
    // Başka işçilerin aynı anda açtığı sayfalar eski temayla önbelleğe girebilir; hepsi Zümrüt görünene kadar yeniden yayınlanır.
    const hepsi = async () => {
      const temalar = await Promise.all(['/tr', '/tr/vakfimiz', '/en', '/ar'].map(async (y) => /data-tema="([a-z]+)"/.exec(await (await request.get(y)).text())?.[1]))
      if (temalar.some((t) => t !== 'zumrut')) await yayinla('zumrut')
      return temalar.every((t) => t === 'zumrut')
    }
    await expect.poll(hepsi, { timeout: 20_000 }).toBe(true)
  })
})
