import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import * as q from '@/lib/queries'
import { siteHaritasiGirdileri } from '@/lib/site-haritasi'
import { payloadAl, type Payload } from './yardimci'

// Site haritası verisi (docs/04-sayfalar/00 → "SEO ve paylaşım"): yalnızca yayımlanmış kayıtlar, çeviri durumu kayıt başına,
// taslak ve çöp kutusu yok. Deneme kayıtlarının kısa adları "haritatest" ile başlar; bitince silinir.
const BAGLAM = { disableRevalidate: true, seed: true }
const KOK = 'https://niyazimisri.org.tr'

let payload: Payload
const olusturulan: { koleksiyon: 'announcements' | 'pages'; id: number | string }[] = []

async function olustur(koleksiyon: 'announcements' | 'pages', veri: Record<string, unknown>, yayinla: boolean) {
  const kayit = await payload.create({
    collection: koleksiyon,
    data: { ...veri, ...(yayinla ? { _status: 'published' } : {}) } as never,
    draft: !yayinla,
    locale: 'tr',
    overrideAccess: true,
    context: BAGLAM,
  })
  olusturulan.push({ koleksiyon, id: kayit.id })
  return kayit as unknown as { id: number | string; slug: string }
}

const sayfaBlogu = (baslik: string) => ({ blockType: 'pageHero', title: baslik, background: 'pattern' })

beforeAll(async () => {
  payload = await payloadAl()
  const yayinda = await olustur('announcements', { title: 'Haritatest Yayinda', category: 'duyuru' }, true)
  // İngilizce çeviri `tamam`, Arapça `taslak`: yalnızca tr ve en listelenmeli.
  await payload.update({ collection: 'announcements', id: yayinda.id, data: { title: 'Haritatest Published', translationStatus: 'tamam' } as never, locale: 'en', overrideAccess: true, context: BAGLAM })
  await payload.update({ collection: 'announcements', id: yayinda.id, data: { title: 'Haritatest Arabic', translationStatus: 'taslak' } as never, locale: 'ar', overrideAccess: true, context: BAGLAM })
  await olustur('announcements', { title: 'Haritatest Taslak', category: 'duyuru' }, false)
  const cop = await olustur('announcements', { title: 'Haritatest Cop', category: 'duyuru' }, true)
  await payload.delete({ collection: 'announcements', id: cop.id, trash: true, overrideAccess: true, context: BAGLAM })
  await olustur('pages', { title: 'Haritatest Sayfa', slug: 'haritatest-sayfa', layout: [sayfaBlogu('Haritatest Sayfa')] }, true)
  await olustur('pages', { title: 'Haritatest Taslaksayfa', slug: 'haritatest-taslaksayfa', layout: [sayfaBlogu('Haritatest Taslaksayfa')] }, false)
})

afterAll(async () => {
  for (const { koleksiyon, id } of olusturulan) {
    // Çöpteki kayıt için ikinci çağrı kalıcı silmedir.
    await payload.delete({ collection: koleksiyon, id, trash: true, overrideAccess: true, context: BAGLAM }).catch(() => null)
    await payload.delete({ collection: koleksiyon, id, trash: true, overrideAccess: true, context: BAGLAM }).catch(() => null)
  }
})

describe('siteHaritasiVerisi', () => {
  it('yayımlı duyuru ve sayfa listelenir; taslak, çöp kutusu ve taslak sayfa yok', async () => {
    const veri = await q.siteHaritasiVerisi()
    const duyuruAdlari = veri.duyurular.map((d) => d.slug)
    expect(duyuruAdlari).toContain('haritatest-yayinda')
    expect(duyuruAdlari).not.toContain('haritatest-taslak')
    expect(duyuruAdlari).not.toContain('haritatest-cop')
    const sayfaAdlari = veri.sayfalar.map((s) => s.slug)
    expect(sayfaAdlari).toContain('haritatest-sayfa')
    expect(sayfaAdlari).not.toContain('haritatest-taslaksayfa')
    expect(sayfaAdlari).not.toContain('ornek-yaz-okulu')
  })

  it('çeviri durumu kayıt başına: yalnızca tamam olan diller (boş ve taslak dil yok)', async () => {
    const veri = await q.siteHaritasiVerisi()
    const kayit = veri.duyurular.find((d) => d.slug === 'haritatest-yayinda')!
    expect([...kayit.tamam].sort()).toEqual(['en', 'tr'])
    expect(veri.sayfalar.find((s) => s.slug === 'haritatest-sayfa')?.tamam).toEqual(['tr'])
  })

  it('tohum tekil kayıtları yalnızca Türkçe tamam; yayındaki diller beş dil', async () => {
    const veri = await q.siteHaritasiVerisi()
    expect(veri.vakfimiz.tamam).toEqual(['tr'])
    expect(veri.risale.tamam).toEqual(['tr'])
    expect(veri.yasal.tamam).toEqual(['tr'])
    expect(veri.yayindaDiller).toEqual(['tr', 'en', 'ar', 'ku', 'zza'])
  })

  it('adresler: çevirisi tamam diller, sorgusuz, taslak adresi yok', async () => {
    const adresler = siteHaritasiGirdileri(KOK, await q.siteHaritasiVerisi()).map((g) => g.url)
    expect(adresler).toContain(`${KOK}/tr/duyurular/haritatest-yayinda`)
    expect(adresler).toContain(`${KOK}/en/duyurular/haritatest-yayinda`)
    expect(adresler).not.toContain(`${KOK}/ar/duyurular/haritatest-yayinda`)
    expect(adresler).toContain(`${KOK}/tr/haritatest-sayfa`)
    for (const slug of ['haritatest-taslak', 'haritatest-cop', 'haritatest-taslaksayfa']) expect(adresler.some((a) => a.endsWith(`/${slug}`)), slug).toBe(false)
    expect(adresler.some((a) => a.includes('?') || a.includes('medrese='))).toBe(false)
    // Hiçbir sayfa için ayrı medrese/ders adresi yoktur (docs/00 karar 5-6).
    expect(adresler.every((a) => !/\/(medreseler|programlar)\//.test(a))).toBe(true)
    expect(new Set(adresler).size).toBe(adresler.length)
  })

  it('yanıtta konum alanı ve koordinat yok', async () => {
    const metin = JSON.stringify(siteHaritasiGirdileri(KOK, await q.siteHaritasiVerisi()))
    expect(metin).not.toMatch(/"(location|lat|lng)"/)
    expect(metin).not.toMatch(/\b38\.\d{3,}/)
  })
})
