import { existsSync, readFileSync } from 'node:fs'
import { expect, test, type APIRequestContext } from '@playwright/test'
import sharp from 'sharp'

// Görünüm ve düzen'de uygulama simgesi değişince manifest ve <head> yeni sürümlü adresleri verir. Başlık "pwa" içerir
// (`pnpm test:e2e --grep pwa`). Görünüm ve düzen kaydı geçici değiştiği için öteki testlerle aynı anda çalışmaz: `sira` projesi.
// Yönetici oturumu `pnpm test:yonetici`'den (git dışı tests/.yonetici.json). Koşu sonunda simge eski hâline döner.
const KIMLIK = 'tests/.yonetici.json'

test.describe.configure({ mode: 'serial', timeout: 120_000 })
expect.configure({ timeout: 30_000 })

type Medya = { id: number }
type Gorunum = { appIcon?: number | { id: number } | null }

test.describe('pwa · uygulama simgesi', () => {
  test.skip(!process.env.CI && !existsSync(KIMLIK), 'test yöneticisi yok: pnpm test:yonetici')

  let yonetici!: APIRequestContext
  let ziyaretci!: APIRequestContext
  let yetki!: Record<string, string>
  let eskiSimge: number | null = null
  let yukleneniKimligi: number | undefined
  let simgeDegisti = false

  const surum = async (): Promise<{ manifest: string | null; head: string | null; apple: string | null }> => {
    const m = (await (await ziyaretci.get('/manifest.webmanifest', { headers: { 'Cache-Control': 'no-cache' } })).json()) as { icons: { src: string }[] }
    const html = await (await ziyaretci.get('/tr', { headers: { 'Cache-Control': 'no-cache' } })).text()
    const v = (adres: string | undefined | null) => (adres ? new URL(adres, 'http://x').searchParams.get('v') : null)
    return {
      manifest: v(m.icons[0]?.src),
      head: v(/<link[^>]*rel="icon"[^>]*href="([^"]+)"/.exec(html)?.[1] ?? /<link[^>]*href="([^"]+)"[^>]*rel="icon"/.exec(html)?.[1]),
      apple: v(/<link[^>]*rel="apple-touch-icon"[^>]*href="([^"]+)"/.exec(html)?.[1] ?? /<link[^>]*href="([^"]+)"[^>]*rel="apple-touch-icon"/.exec(html)?.[1]),
    }
  }

  test.beforeAll(async ({ playwright, baseURL }) => {
    const kok = baseURL ?? 'http://127.0.0.1:3100'
    yonetici = await playwright.request.newContext({ baseURL: kok })
    ziyaretci = await playwright.request.newContext({ baseURL: kok })
    const { email, password } = JSON.parse(readFileSync(KIMLIK, 'utf8')) as { email: string; password: string }
    const oturum = await yonetici.post('/api/users/login', { data: { email, password } })
    expect(oturum.ok(), 'yönetici girişi').toBe(true)
    yetki = { Authorization: `JWT ${((await oturum.json()) as { token: string }).token}` }

    const gorunum = (await (await yonetici.get('/api/globals/appearance?depth=0&draft=false', { headers: yetki })).json()) as Gorunum
    const simge = gorunum.appIcon
    eskiSimge = typeof simge === 'object' && simge !== null ? simge.id : (simge ?? null)
  })

  test.afterAll(async () => {
    try {
      if (simgeDegisti) {
        await yonetici.post('/api/globals/appearance', { headers: yetki, data: { appIcon: eskiSimge, _status: 'published' } })
        // ISR önbelleği diske yazılır ve sunucu yeniden başlayınca geçersizleştirme kaybolur: geri alınan simgeyle sayfa yeniden üretilmezse sonraki
        // koşuya deneme simgeli `/tr` kalır. Sayfa yeniden üretilene kadar beklenir.
        await expect.poll(async () => (await surum()).head === (await surum()).manifest, { timeout: 30_000 }).toBe(true)
      }
      if (yukleneniKimligi !== undefined) await yonetici.delete(`/api/media/${yukleneniKimligi}`, { headers: yetki })
    } finally {
      await yonetici.dispose()
      await ziyaretci.dispose()
    }
  })

  test('pwa: simge değişince manifest ve <head> yeni sürümlü simge adreslerini verir', async () => {
    // Önceki koşudan kalan diskteki ISR girdisi bayat olabilir (yukarıdaki not): başlangıçta yalnızca sürümlü olmaları beklenir, eşitlik değişimden sonra.
    const once = await surum()
    expect(once.head, 'başlangıçta <head> simgesi sürümlü').not.toBeNull()
    expect(once.manifest, 'başlangıçta manifest simgesi sürümlü').not.toBeNull()

    // 600×600 deneme simgesi yüklenir ve Görünüm ve düzen'de uygulama simgesi yapılır.
    const png = await sharp({ create: { width: 600, height: 600, channels: 3, background: '#7A5719' } }).png().toBuffer()
    const yukleme = await yonetici.post('/api/media', {
      headers: yetki,
      multipart: {
        file: { name: `e2e-simge-${Date.now()}.png`, mimeType: 'image/png', buffer: png },
        _payload: JSON.stringify({ alt: 'Deneme uygulama simgesi', rulesConfirmed: true }),
      },
    })
    expect(yukleme.ok(), `medya yükleme: ${yukleme.status()} ${await yukleme.text()}`).toBe(true)
    yukleneniKimligi = ((await yukleme.json()) as { doc: Medya }).doc.id

    const yayin = await yonetici.post('/api/globals/appearance', { headers: yetki, data: { appIcon: yukleneniKimligi, _status: 'published' } })
    expect(yayin.ok(), `görünüm yayını: ${yayin.status()} ${await yayin.text()}`).toBe(true)
    simgeDegisti = true

    await expect
      .poll(async () => {
        const s = await surum()
        return s.head !== null && s.head !== once.head && s.manifest === s.head && s.apple === s.head
      })
      .toBe(true)

    // Yeni sürümlü adres sunulur ve boyutlandırılmış simgeyi (mavi kareyi değil, yüklenen rengi) verir.
    const yeni = await surum()
    const yanit = await ziyaretci.get(`/simge/192.png?v=${yeni.head}`)
    expect(yanit.status()).toBe(200)
    expect(yanit.headers()['cache-control']).toBe('public, max-age=31536000, immutable')
    const { data, info } = await sharp(await yanit.body()).removeAlpha().raw().toBuffer({ resolveWithObject: true })
    expect({ w: info.width, h: info.height }).toEqual({ w: 192, h: 192 })
    const orta = (96 * 192 + 96) * 3
    expect([data[orta], data[orta + 1], data[orta + 2]]).toEqual([0x7a, 0x57, 0x19])
  })
})
