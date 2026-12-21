import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { arayuzDegisiklikleri } from '@/lib/queries'
import { kullaniciAl, kullaniciIle, payloadAl, type Payload, type TestKullanicisi } from './yardimci'

// Arayüz metinleri (docs/12 → "Arayüz metinleri"): geçerli değişiklik yayınlanır ve sitedeki birleşik mesajlarda görünür; yer tutucusu veya etiketi bozuk metin yayınlanamaz
// (her dilin metni denetlenir); `defaultAtSave` kaydedildiği andaki öntanımlı metni dil dil tutar; taslak yayına girmez.
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

let payload: Payload
let yonetici: TestKullanicisi
const olusturulan: (number | string)[] = []

async function olustur(anahtar: string, deger: string, durum: 'draft' | 'published', dil = 'tr') {
  const kayit = (await payload.create({
    collection: 'ui-texts',
    data: { key: anahtar, value: deger, _status: durum } as never,
    draft: durum === 'draft',
    locale: dil as never,
    context: { disableRevalidate: true },
    ...kullaniciIle(yonetici),
  })) as { id: number | string }
  olusturulan.push(kayit.id)
  return kayit
}

// Payload doğrulama hatasının ayrıntısı `data.errors` içindedir (üst ileti genel "geçersiz alan" der); panel bu iletileri gösterir.
async function ileti(is: Promise<unknown>): Promise<string> {
  try {
    await is
  } catch (hata) {
    const veri = (hata as { data?: { errors?: { message: string }[] } }).data
    return (veri?.errors ?? []).map((x) => x.message).join(' | ') || String((hata as Error).message)
  }
  throw new Error('Beklenen red gerçekleşmedi: kayıt yayınlandı.')
}

beforeAll(async () => {
  payload = await payloadAl()
  yonetici = await kullaniciAl(payload, 'admin')
})

afterAll(async () => {
  for (const id of olusturulan) {
    await payload.delete({ collection: 'ui-texts', id, trash: true, overrideAccess: true, context: { seed: true, disableRevalidate: true } }).catch(() => undefined)
  }
})

describe('arayüz metni yayını', () => {
  it('geçerli değişiklik yayınlanır, birleşik mesajlarda görünür ve defaultAtSave öntanımlıyı tutar', async () => {
    const kayit = await olustur('nav.home', 'Başlangıç', 'published')
    const okunan = (await payload.findByID({ collection: 'ui-texts', id: kayit.id, depth: 0, locale: 'all', overrideAccess: true })) as { defaultAtSave?: Record<string, string> }
    expect(okunan.defaultAtSave?.tr).toBe('Ana Sayfa')

    const yayinda = await arayuzDegisiklikleri(['tr'], { taslak: false })
    expect((yayinda.tr as { nav?: { home?: string } }).nav?.home).toBe('Başlangıç')
  })

  it('taslak yayındaki sitede görünmez, taslak kipinde görünür', async () => {
    await olustur('nav.madrasas', 'Dersanelerimiz', 'draft')
    const yayinda = await arayuzDegisiklikleri(['tr'], { taslak: false })
    expect((yayinda.tr as { nav?: { madrasas?: string } }).nav?.madrasas).toBeUndefined()
    const taslak = await arayuzDegisiklikleri(['tr'], { taslak: true })
    expect((taslak.tr as { nav?: { madrasas?: string } }).nav?.madrasas).toBe('Dersanelerimiz')
  })

  it('eksik yer tutucu yayında reddedilir; ileti yer tutucuyu söyler', async () => {
    expect(await ileti(olustur('header.nextPrayerLabel', 'Sıradaki vakit: {name}', 'published'))).toContain('{time}')
  })

  it('fazla yer tutucu, bozuk biçim, eksik etiket, uzun ve boşluklu metin yayında reddedilir', async () => {
    expect(await ileti(olustur('header.nextPrayerLabel', 'Sıradaki: {name} {time} {ek}', 'published'))).toContain('{ek}')
    expect(await ileti(olustur('header.nextPrayerLabel', 'Sıradaki: {name {time}', 'published'))).toContain('biçimi geçersiz')
    expect(await ileti(olustur('prayer.remainingMinutes', '{name} namazına {minutes} dk kaldı', 'published'))).toContain('biçimlendirmesi')
    expect(await ileti(olustur('nav.programs', 'x'.repeat(100), 'published'))).toContain('en fazla')
    expect(await ileti(olustur('nav.risale', ' Risale ', 'published'))).toContain('boşluk')
  })

  it('bozuk taslak kaydedilebilir (taslakta doğrulama yok) ama yayınlanamaz', async () => {
    const kayit = await olustur('actions.callLabel', 'Ara', 'draft')
    expect(
      await ileti(payload.update({ collection: 'ui-texts', id: kayit.id, data: { _status: 'published' } as never, locale: 'tr', context: { disableRevalidate: true }, ...kullaniciIle(yonetici) })),
    ).toContain('{name}')
  })

  it('başka dildeki bozuk metin tüm dillerin yayınını durdurur', async () => {
    const kayit = await olustur('actions.whatsappLabel', '{name} ile WhatsApp üzerinden yaz', 'draft')
    await payload.update({ collection: 'ui-texts', id: kayit.id, data: { value: 'Write on WhatsApp' } as never, draft: true, locale: 'en', context: { disableRevalidate: true }, ...kullaniciIle(yonetici) })
    const mesaj = await ileti(payload.update({ collection: 'ui-texts', id: kayit.id, data: { _status: 'published' } as never, locale: 'tr', context: { disableRevalidate: true }, ...kullaniciIle(yonetici) }))
    expect(mesaj).toContain('{name}')
    expect(mesaj).toContain('English')
  })

  it('uygun uzunlukta ve yer tutucuları koruyan çeviri yayınlanır; iki dilin öntanımlısı ayrı saklanır', async () => {
    const kayit = await olustur('language.button', 'Dili seçin: {name}', 'draft')
    await payload.update({ collection: 'ui-texts', id: kayit.id, data: { value: 'Pick language: {name}' } as never, draft: true, locale: 'en', context: { disableRevalidate: true }, ...kullaniciIle(yonetici) })
    await payload.update({ collection: 'ui-texts', id: kayit.id, data: { _status: 'published' } as never, locale: 'tr', context: { disableRevalidate: true }, ...kullaniciIle(yonetici) })
    const okunan = (await payload.findByID({ collection: 'ui-texts', id: kayit.id, depth: 0, locale: 'all', overrideAccess: true })) as { defaultAtSave?: Record<string, string> }
    expect(okunan.defaultAtSave?.tr).toBe('Dil seçin: {name}')
    expect(okunan.defaultAtSave?.en).toMatch(/\{name\}/)
    expect(okunan.defaultAtSave?.en).not.toBe(okunan.defaultAtSave?.tr)
  })

  it('anahtar var olmayan bir metne atanamaz ve oluşturulduktan sonra değiştirilemez', async () => {
    await expect(olustur('yok.boyle.anahtar', 'x', 'published')).rejects.toThrow()
    const kayit = await olustur('nav.announcements', 'Haberler', 'draft')
    await payload.update({ collection: 'ui-texts', id: kayit.id, data: { key: 'nav.home' } as never, draft: true, locale: 'tr', context: { disableRevalidate: true }, ...kullaniciIle(yonetici) })
    const okunan = (await payload.findByID({ collection: 'ui-texts', id: kayit.id, depth: 0, locale: 'tr', draft: true, overrideAccess: true })) as { key?: string }
    expect(okunan.key).toBe('nav.announcements')
  })
})
