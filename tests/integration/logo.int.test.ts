import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { GET } from '@/app/simge/[ad]/route'
import { logoYaniti } from '@/lib/logo-yaniti'
import { logoDosyasi, uygulamaSimgesiDosyasi } from '@/lib/queries'
import { payloadAl, type Payload } from './yardimci'

// docs/02 → "/simge/[ad]": logo kendi alanımızdan sunulur; başlıklar, ölçü sınırı ve önbellek.

let payload: Payload
let ilkLogoKimligi: number | string

beforeAll(async () => {
  payload = await payloadAl()
  const g = (await payload.findGlobal({ slug: 'appearance', depth: 0, overrideAccess: true })) as { logo?: number | string | { id: number | string } }
  const logo = g.logo
  ilkLogoKimligi = typeof logo === 'object' && logo !== null ? logo.id : (logo as number | string)
})

afterAll(async () => {
  await logoyuAyarla(ilkLogoKimligi)
})

async function logoyuAyarla(kimlik: number | string) {
  await payload.updateGlobal({ slug: 'appearance', data: { logo: kimlik as never, _status: 'published' } as never, overrideAccess: true, context: { disableRevalidate: true, seed: true } })
}

const iste = (adres = '/simge/logo', ad = 'logo') => GET(new Request(`http://yerel.test${adres}`), { params: Promise.resolve({ ad }) })

describe('/simge/logo', () => {
  it('SVG olduğu gibi ve kısıtlayıcı başlıklarla gelir; sürüm eşleşirse immutable', async () => {
    const dosya = await logoDosyasi()
    expect(dosya).not.toBeNull()
    const yanit = await iste(`/simge/logo?v=${dosya?.version}`)
    expect(yanit.status).toBe(200)
    expect(yanit.headers.get('content-type')).toBe('image/svg+xml')
    expect(yanit.headers.get('x-content-type-options')).toBe('nosniff')
    expect(yanit.headers.get('content-security-policy')).toBe("default-src 'none'; style-src 'unsafe-inline'")
    expect(yanit.headers.get('cache-control')).toBe('public, max-age=31536000, immutable')
    expect(await yanit.text()).toContain('<svg')
  })

  it('sürüm eşleşmezse veya verilmezse kısa önbellek', async () => {
    expect((await iste('/simge/logo?v=eski')).headers.get('cache-control')).toBe('public, max-age=300')
    expect((await iste('/simge/logo')).headers.get('cache-control')).toBe('public, max-age=300')
  })

  it('taslak kipinde taslaktaki logo gelir ve yanıt önbelleğe alınmaz; yayındaki ziyaretçi yayındaki logoyu görür', async () => {
    const yayindaki = await logoDosyasi()
    const kirmizi = await sharp({ create: { width: 300, height: 300, channels: 3, background: { r: 200, g: 0, b: 0 } } }).png().toBuffer()
    const medya = (await payload.create({
      collection: 'media',
      data: { alt: 'Taslak logo denemesi', rulesConfirmed: true },
      file: { data: kirmizi, mimetype: 'image/png', name: 'taslak-logo.png', size: kirmizi.length },
      overrideAccess: true,
    })) as { id: number | string }
    // Yalnızca TASLAĞA yazılır (yayına girmez).
    await payload.updateGlobal({ slug: 'appearance', data: { logo: medya.id as never, _status: 'draft' } as never, draft: true, overrideAccess: true, context: { disableRevalidate: true, seed: true } })
    try {
      const taslakDosya = await logoDosyasi(true)
      expect(taslakDosya?.filename).toMatch(/^taslak-logo/)
      expect(taslakDosya?.version).not.toBe(yayindaki?.version)

      const taslakYanit = await logoYaniti(taslakDosya?.version ?? null, true)
      expect(taslakYanit.headers.get('cache-control')).toBe('private, no-store')
      expect(taslakYanit.headers.get('content-type')).toBe('image/png')

      const yayinYanit = await logoYaniti(yayindaki?.version ?? null, false)
      expect(yayinYanit.headers.get('cache-control')).toBe('public, max-age=31536000, immutable')
      expect((await logoDosyasi(false))?.filename).toBe(yayindaki?.filename)
    } finally {
      // Taslağı yayındaki logoya geri döndür.
      await payload.updateGlobal({ slug: 'appearance', data: { logo: ilkLogoKimligi as never, _status: 'draft' } as never, draft: true, overrideAccess: true, context: { disableRevalidate: true, seed: true } })
    }
  })

  it('tanınmayan ad 404 (klasör gezintisi dahil)', async () => {
    expect((await iste('/simge/64.png', '64.png')).status).toBe(404)
    expect((await iste('/simge/..%2Fx', '../x')).status).toBe(404)
    expect((await iste('/simge/constructor', 'constructor')).status).toBe(404)
  })

  it('bit eşlem logo en çok 512 px PNG olarak gelir', async () => {
    // (aşağıdaki "uygulama simgeleri" bloğu da aynı veritabanını kullanır; logo burada geçici değişir ve afterAll geri alır)
    const buyuk = await sharp({ create: { width: 1200, height: 800, channels: 3, background: { r: 200, g: 120, b: 40 } } }).png().toBuffer()
    const medya = (await payload.create({
      collection: 'media',
      data: { alt: 'Deneme logosu', rulesConfirmed: true },
      file: { data: buyuk, mimetype: 'image/png', name: 'deneme-logo.png', size: buyuk.length },
      overrideAccess: true,
    })) as { id: number | string }
    await logoyuAyarla(medya.id)
    const yanit = await iste()
    expect(yanit.headers.get('content-type')).toBe('image/png')
    const meta = await sharp(Buffer.from(await yanit.arrayBuffer())).metadata()
    expect(meta.width).toBe(512)
    expect(meta.height).toBe(341)
  })
})

// --- Uygulama simgeleri (/simge/32.png … maskable-512.png) -----------------------------------------------------------------------

async function piksel(yanit: Response, x: number, y: number): Promise<{ r: number; g: number; b: number; boyut: number }> {
  // `clone()`: aynı yanıttan birden çok piksel okunur.
  const { data, info } = await sharp(Buffer.from(await yanit.clone().arrayBuffer())).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const i = (y * info.width + x) * 3
  return { r: data[i]!, g: data[i + 1]!, b: data[i + 2]!, boyut: info.width }
}

// 600×600, beş dikey şerit (kırmızı, yeşil, mavi, sarı, mor): ölçek ve güvenli alan kaymasını piksel konumundan ayırt etmek için.
const SERITLER = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff']
async function seritliGorsel(): Promise<Buffer> {
  return sharp({ create: { width: 600, height: 600, channels: 3, background: '#000000' } })
    .composite(SERITLER.map((renk, i) => ({ input: { create: { width: 120, height: 600, channels: 3 as const, background: renk } }, left: i * 120, top: 0 })))
    .png()
    .toBuffer()
}

describe('uygulama simgeleri', () => {
  let onceki: number | string | null = null

  beforeAll(async () => {
    const g = (await payload.findGlobal({ slug: 'appearance', depth: 0, overrideAccess: true })) as { appIcon?: number | string | { id: number | string } | null }
    const a = g.appIcon
    onceki = typeof a === 'object' && a !== null ? a.id : (a ?? null)
  })

  afterAll(async () => {
    await payload.updateGlobal({ slug: 'appearance', data: { appIcon: onceki as never, _status: 'published' } as never, overrideAccess: true, context: { disableRevalidate: true, seed: true } })
  })

  const simgeAyarla = async (png: Buffer | null) => {
    let kimlik: number | string | null = null
    if (png) {
      kimlik = ((await payload.create({
        collection: 'media',
        data: { alt: 'Deneme simgesi', rulesConfirmed: true },
        file: { data: png, mimetype: 'image/png', name: `deneme-simge-${Date.now()}.png`, size: png.length },
        overrideAccess: true,
      })) as { id: number | string }).id
    }
    await payload.updateGlobal({ slug: 'appearance', data: { appIcon: kimlik as never, _status: 'published' } as never, overrideAccess: true, context: { disableRevalidate: true, seed: true } })
  }

  it('simge yüklenmemişken paket simgesi beş boyutta gelir; ?v=0 immutable', async () => {
    await simgeAyarla(null)
    for (const [ad, boyut] of [['32.png', 32], ['180.png', 180], ['192.png', 192], ['512.png', 512], ['maskable-512.png', 512]] as const) {
      const yanit = await iste(`/simge/${ad}?v=0`, ad)
      expect(yanit.status).toBe(200)
      expect(yanit.headers.get('content-type')).toBe('image/png')
      expect(yanit.headers.get('cache-control')).toBe('public, max-age=31536000, immutable')
      expect((await piksel(yanit, 0, 0)).boyut).toBe(boyut)
    }
    expect((await iste('/simge/192.png', '192.png')).headers.get('cache-control')).toBe('public, max-age=300')
  })

  it('yüklenen simge boyutlandırılır; maskable içerik %80 güvenli alana küçülür, kenar yinelenir; sürüm eşleşirse immutable', async () => {
    await simgeAyarla(await seritliGorsel())
    const dosya = await uygulamaSimgesiDosyasi()
    expect(dosya).not.toBeNull()

    const normal = await iste(`/simge/512.png?v=${dosya?.version}`, '512.png')
    expect(normal.headers.get('cache-control')).toBe('public, max-age=31536000, immutable')
    // x=110 → kaynağın %21'i: ikinci şerit (yeşil).
    expect(await piksel(normal, 110, 256)).toMatchObject({ r: 0, g: 255, b: 0, boyut: 512 })

    const maskable = await iste(`/simge/maskable-512.png?v=${dosya?.version}`, 'maskable-512.png')
    // x=110 → (110-51)/410 = %14: birinci şerit (kırmızı); x=10 kenar boşluğu birinci şeridin yinelemesi.
    expect(await piksel(maskable, 110, 256)).toMatchObject({ r: 255, g: 0, b: 0, boyut: 512 })
    expect(await piksel(maskable, 10, 256)).toMatchObject({ r: 255, g: 0, b: 0 })
    expect(await piksel(maskable, 500, 256)).toMatchObject({ r: 255, g: 0, b: 255 })

    expect((await iste('/simge/192.png?v=eski', '192.png')).headers.get('cache-control')).toBe('public, max-age=300')
    expect((await piksel(await iste(`/simge/32.png?v=${dosya?.version}`, '32.png'), 0, 0)).boyut).toBe(32)
  })

  it('simge değişince sürüm (adres) değişir', async () => {
    await simgeAyarla(await seritliGorsel())
    const ilk = await uygulamaSimgesiDosyasi()
    await new Promise((coz) => setTimeout(coz, 20))
    await simgeAyarla(await seritliGorsel())
    const ikinci = await uygulamaSimgesiDosyasi()
    expect(ikinci?.version).not.toBe(ilk?.version)
  })
})
