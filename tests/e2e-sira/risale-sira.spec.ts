import { existsSync, readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

// Eser ve başlangıç kartları panelden yönetilir; sıra değişince sayfa yenilenir (docs/04-sayfalar/03-risale-i-nur.md → Kabul ölçütleri).
// Eser kaydını geçici olarak değiştirdiği için öteki uçtan uca testlerle aynı anda çalışmaz: `sira` projesi onlar bittikten sonra başlar.
// Yönetici oturumu `pnpm test:yonetici`'den (git dışı tests/.yonetici.json).
const KIMLIK = 'tests/.yonetici.json'

test.describe('risale · eser sırası', () => {
  test.skip(!process.env.CI && !existsSync(KIMLIK), 'test yöneticisi yok: pnpm test:yonetici')

  test('risale: ilk eserin sırası değişince sayfa yenilenir, geri alınınca eski sıraya döner', async ({ request }) => {
    const { email, password } = JSON.parse(readFileSync(KIMLIK, 'utf8')) as { email: string; password: string }
    const oturum = await request.post('/api/users/login', { data: { email, password } })
    expect(oturum.ok()).toBe(true)
    const { token } = (await oturum.json()) as { token: string }
    const yetki = { Authorization: `JWT ${token}` }

    const bul = await request.get('/api/works?where[seedKey][equals]=eser-1&depth=0&limit=1', { headers: yetki })
    expect(bul.ok()).toBe(true)
    const eser = ((await bul.json()) as { docs: { id: number; order: number }[] }).docs[0]
    expect(eser, 'seed eseri (eser-1) bulunamadı').toBeDefined()

    const yaz = (order: number) => request.patch(`/api/works/${eser!.id}`, { headers: yetki, data: { order, _status: 'published' } })
    // Eserler bölümündeki kart başlıkları sırasıyla (kaçışlı kesme işaretleri çözülür).
    const adlar = async () => {
      const html = await (await request.get('/tr/risale-i-nur')).text()
      const bolum = /<section id="eserler"[\s\S]*?<\/section>/.exec(html)?.[0] ?? ''
      return [...bolum.matchAll(/<h3[^>]*>([^<]*)<\/h3>/g)].map((m) => m[1]!.replaceAll('&#x27;', "'"))
    }

    const onceki = await adlar()
    expect(onceki).toHaveLength(9)
    expect(onceki[0]).toBe('Sözler')
    try {
      expect((await yaz(100)).ok()).toBe(true)
      await expect.poll(async () => (await adlar()).at(-1), { timeout: 20_000 }).toBe('Sözler')
      expect((await adlar())[0]).toBe('Mektubat')
    } finally {
      expect((await yaz(eser!.order)).ok()).toBe(true)
    }
    await expect.poll(adlar, { timeout: 20_000 }).toEqual(onceki)
  })
})
