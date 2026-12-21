import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { GET } from '@/app/api/ara/route'
import * as q from '@/lib/queries'
import { hizSiniriniSifirla } from '@/lib/rate-limit'
import { siteHaritasiGirdileri } from '@/lib/site-haritasi'
import { payloadAl, type Payload } from './yardimci'

// Kapatılmış (yayında olmayan) dil: arama Türkçe sonuç döner, site haritasında o dilin adresi yok (docs/07 → "Çeviri politikası").
// `admin-settings` kaydı testin sonunda eski değerine döner.
const BAGLAM = { disableRevalidate: true, seed: true }
const KOK = 'https://niyazimisri.org.tr'

let payload: Payload

async function dilleriAyarla(en: boolean) {
  await payload.updateGlobal({
    slug: 'admin-settings',
    data: { languages: { en }, _status: 'published' } as never,
    locale: 'tr',
    overrideAccess: true,
    context: BAGLAM,
  })
}

beforeAll(async () => {
  payload = await payloadAl()
  hizSiniriniSifirla()
  await dilleriAyarla(false)
})

afterAll(async () => {
  await dilleriAyarla(true)
})

describe('İngilizce kapalıyken', () => {
  it('yayındaki diller İngilizceyi içermez', async () => {
    expect(await q.yayindakiDillerOku()).toEqual(['tr', 'ar', 'ku', 'zza'])
  })

  it('/api/ara?dil=en Türkçe aranır ve Türkçe sonuç döner (başlık lang="tr")', async () => {
    const yanit = await GET(new Request('http://localhost/api/ara?q=kuran&dil=en'))
    expect(yanit.status).toBe(200)
    const { sonuclar } = (await yanit.json()) as {
      sonuclar: { baslik: { text: string; lang: string } }[]
    }
    expect(sonuclar.length).toBeGreaterThan(0)
    for (const s of sonuclar) expect(s.baslik.lang).toBe('tr')
  })

  it('site haritasında /en/ adresi hiç yok; diğer açık diller var', async () => {
    const veri = await q.siteHaritasiVerisi()
    const adresler = siteHaritasiGirdileri(KOK, veri).map((g) => g.url)
    expect(adresler.filter((a) => a.startsWith(`${KOK}/en`))).toEqual([])
    expect(adresler).toContain(`${KOK}/ar/programlar`)
    // x-default ve dil karşılıkları da kapalı dili bildirmez.
    const metin = JSON.stringify(siteHaritasiGirdileri(KOK, veri))
    expect(metin).not.toContain(`${KOK}/en`)
  })
})
