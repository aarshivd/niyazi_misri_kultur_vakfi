import { readFileSync } from 'node:fs'
import { NextIntlClientProvider } from 'next-intl'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { Dil } from '@/lib/diller'
import { DIZI_SINIRLARI, METIN_SINIRLARI } from '@/lib/icerik-sinirlari'
import { MedresePaneli } from '@/sections/medreseler/MedresePaneli'
import { MedreselerGovde, type GovdeProps } from '@/sections/medreseler/MedreselerIstemci'
import { VARSAYILAN_FILTRE, type MedreseKarti } from '@/sections/medreseler/medrese-verisi'
import tr from '../../src/messages/tr.json'
import { AN, ders, kart } from './medreseler-fixture'

// Panel adresten açılır (`?medrese=<kısa-ad>`); sunucu bağlamı olmadan `useSearchParams` taklit edilir.
const sorgu = vi.hoisted(() => ({ deger: 'medrese=merkez' }))
vi.mock('next/navigation', async (orijinal) => ({
  ...(await orijinal<typeof import('next/navigation')>()),
  useSearchParams: () => new URLSearchParams(sorgu.deger),
}))

// docs/10 → zorlama testi: Medreseler sayfası ve paneli boş veriyle, eksik görselle ve sınırların EN FAZLA değeriyle bozulmaz;
// koordinat ve açık adres çıktıda bulunmaz (altın kural 4).
// renderToStaticMarkup tırnak ve kesme işaretini kaçırır
const esc = (m: string) => m.replace(/&/g, '&amp;').replace(/'/g, '&#x27;').replace(/"/g, '&quot;')
const asiri = (alan: keyof typeof METIN_SINIRLARI, harf = 'Ğ') => harf.repeat(METIN_SINIRLARI[alan].enFazla)
const foto = (n: number) => ({ url: `/api/media/file/foto-${n}.webp`, alt: `Foto ${n}`, width: 1200, height: 800, focalX: 50, focalY: 50 })

function sarmala(ic: React.ReactNode, locale: Dil = 'tr') {
  return (
    <NextIntlClientProvider locale={locale} messages={tr}>
      {ic}
    </NextIntlClientProvider>
  )
}

function ciz(kartlar: MedreseKarti[], ek: Partial<GovdeProps> = {}, locale: Dil = 'tr') {
  const props: GovdeProps = { an: AN, kartlar, dersler: [], genelWa: '+905324445566', filtre: VARSAYILAN_FILTRE, girdi: '', ...ek }
  return renderToStaticMarkup(sarmala(<MedreselerGovde {...props} />, locale))
}

function cizPanel(kartlar: MedreseKarti[], dersler = [ders()], locale: Dil = 'tr') {
  return renderToStaticMarkup(sarmala(<MedresePaneli kartlar={kartlar} dersler={dersler} an={AN} />, locale))
}

const MERKEZ = kart({
  slug: 'merkez',
  district: 'battalgazi',
  districtName: 'Battalgazi',
  name: { text: 'Vakıf Merkezi', lang: 'tr' },
  neighborhood: 'Çavuşoğlu',
  hasLocation: true,
  cardTag: { text: 'Umumi ders', lang: 'tr' },
  cardTime: { text: 'Salı 20.00', lang: 'tr' },
  phone: '+905329998877',
  whatsapp: '+905329998877',
  contactName: 'Ahmet Yılmaz',
  visitingHours: { text: 'Her gün 09.00–17.00', lang: 'tr' },
  photos: [foto(1), foto(2), foto(3)],
  about: { text: 'Vakfın merkezi.', lang: 'tr' },
})
const DIGER = kart({ slug: 'darende', district: 'darende', districtName: 'Darende', name: { text: 'Darende Medresesi', lang: 'tr' } })

const ASIRI = kart({
  slug: 'asiri',
  district: 'hekimhan',
  districtName: 'Hekimhan',
  name: { text: asiri('madrasas.name'), lang: 'tr' },
  neighborhood: asiri('madrasas.neighborhood', 'Ş'),
  about: { text: asiri('madrasas.about', 'Ç'), lang: 'tr' },
  cardTag: { text: asiri('madrasas.cardTag', 'İ'), lang: 'tr' },
  cardTime: { text: asiri('madrasas.cardTime', 'Ö'), lang: 'tr' },
  services: Array.from({ length: DIZI_SINIRLARI['madrasas.services'].enFazla }, (_, i) => ({
    name: { text: asiri('madrasas.services.name', 'A') + i, lang: 'tr' as const },
    time: { text: asiri('madrasas.services.time', 'B'), lang: 'tr' as const },
  })),
  contactName: asiri('madrasas.contactName', 'Ü'),
  visitingHours: { text: asiri('madrasas.visitingHours', 'Z'), lang: 'tr' },
  phone: '[Telefon]',
  whatsapp: '[Telefon]',
  hasLocation: true,
  photos: Array.from({ length: DIZI_SINIRLARI['madrasas.photos'].enFazla }, (_, i) => foto(i)),
})

describe('Medreseler sayfası · temel', () => {
  it('araçlar, çipler, kartlar, harita, Bu hafta ve bilgi kutusu çizilir', () => {
    const m = ciz([MERKEZ, DIGER], { dersler: [ders()] })
    expect(m).toContain(`aria-label="${tr.madrasas.searchLabel}"`)
    expect(m).toContain(tr.madrasas.near)
    expect(m).toContain(`aria-label="${tr.districts.selection}"`)
    expect(m).toContain('Vakıf Merkezi')
    expect(m).toContain('Çavuşoğlu Mah. · Battalgazi')
    expect(m).toContain('Umumi ders')
    expect(m).toContain('Salı 20.00')
    expect(m).toContain(tr.madrasas.inspect)
    expect(m).toContain(tr.map.title)
    expect(m).toContain(tr.madrasas.thisWeek)
    expect(m).toContain(tr.madrasas.visitTitle)
    expect(m).toContain('href="/tr/kayit-ve-iletisim#iletisim"')
    for (const ilce of ['Akçadağ', 'Yeşilyurt']) expect(m).toContain(ilce)
  })

  it('Haritada aç yalnızca /api/harita/<kısa-ad> bağlantısı; konumsuz medresede yok', () => {
    const m = ciz([MERKEZ, DIGER])
    expect(m).toContain('href="/api/harita/merkez"')
    expect(m).not.toContain('/api/harita/darende')
    expect(m).toContain('rel="nofollow noopener"')
  })

  it('telefonda harita listeden önce gelir (order-first) ve Bu hafta satırı ders paneline gider', () => {
    const m = ciz([MERKEZ], { dersler: [ders({ slug: 'risale', title: { text: 'Risale Dersi' } })] })
    expect(m).toContain('order-first')
    expect(m).toContain('/tr/programlar?ders=risale')
    expect(m).toContain('Risale Dersi')
    expect(m).toContain('Vakıf Merkezi · 20.00')
  })

  it('Bu hafta: ilçe seçiliyse yalnızca o ilçe, "Tüm program" ?ilce=; boşsa açıklama', () => {
    const hekimhan = ders({ slug: 'hk', ilce: 'hekimhan', madrasaSlug: 'x', title: { text: 'Hekimhan Dersi' } })
    const m = ciz([MERKEZ], { dersler: [ders({ title: { text: 'Merkez Dersi' } }), hekimhan], filtre: { ...VARSAYILAN_FILTRE, ilce: 'hekimhan' } })
    expect(m).toContain('Hekimhan Dersi')
    expect(m).not.toContain('Merkez Dersi')
    expect(m).toContain('href="/tr/programlar?ilce=hekimhan"')
    expect(ciz([MERKEZ], { dersler: [ders()], filtre: { ...VARSAYILAN_FILTRE, ilce: 'hekimhan' } })).toContain(tr.madrasas.noWeek)
  })

  it('arama sonucu yoksa "eşleşen medrese bulunamadı"; ilçede medrese yoksa WhatsApp bağlantısı (genel hat)', () => {
    expect(ciz([MERKEZ], { girdi: 'zzzz' })).toContain(tr.madrasas.emptySearch)
    const m = ciz([MERKEZ], { filtre: { ...VARSAYILAN_FILTRE, ilce: 'kale' } })
    expect(m).toContain('Kale için ders programı hazırlanıyor')
    expect(m).toContain(esc(tr.madrasas.emptyDistrictAction))
    expect(m).toContain('https://wa.me/905324445566?text=')
    // numara yoksa bağlantı çizilmez, metin kalır
    const numarasiz = ciz([MERKEZ], { genelWa: null, filtre: { ...VARSAYILAN_FILTRE, ilce: 'kale' } })
    expect(numarasiz).toContain('Kale için ders programı hazırlanıyor')
    expect(numarasiz).not.toContain('wa.me')
  })

  it('arama Türkçe duyarsız süzer; seçili ilçe çipi aria-pressed', () => {
    const m = ciz([MERKEZ, DIGER], { girdi: 'DARENDE', filtre: { ...VARSAYILAN_FILTRE, ilce: 'darende' } })
    expect(m).toContain('Darende Medresesi')
    expect(m).not.toContain('Vakıf Merkezi')
    expect(m).toMatch(/aria-pressed="true"[^>]*>Darende</)
  })

  it('"Bana en yakın": etkinken aria-pressed, kartta ≈ km; 0 → "1 km\'den yakın"; konumsuzlar sonda mesafesiz', () => {
    const m = ciz([MERKEZ, DIGER], { yakin: 'etkin', filtre: { ...VARSAYILAN_FILTRE, yakin: true }, km: new Map([['darende', 0]]) })
    expect(m).toMatch(/aria-pressed="true"[^>]*>(<svg[^>]*>.*?<\/svg>)?Bana en yakın/)
    expect(m).toContain(esc("1 km'den yakın"))
    expect(m.indexOf('Darende Medresesi')).toBeLessThan(m.indexOf('Vakıf Merkezi'))
    const uc = ciz([MERKEZ], { km: new Map([['merkez', 3]]) })
    expect(uc).toContain('≈ 3 km')
  })

  it('konum hatası çiplerin üstünde canlı bölgede', () => {
    const m = ciz([MERKEZ], { yakinHatasi: true })
    expect(m).toContain('aria-live="polite"')
    expect(m).toContain(tr.madrasas.nearDenied)
    expect(ciz([MERKEZ])).not.toContain(tr.madrasas.nearDenied)
  })

  it('fiziksel yön sınıfı yok (yalnızca mantıksal yönler)', () => {
    const m = ciz([MERKEZ], { dersler: [ders()] }) + cizPanel([MERKEZ])
    expect(m).not.toMatch(/class="[^"]*(?:^|\s)(?:ml|mr|pl|pr|left|right)-/)
    expect(m).not.toMatch(/(?:^|\s)text-(?:left|right)(?:\s|")/)
  })
})

describe('Medreseler sayfası · zorlama', () => {
  it('en uzun ad, mahalle, etiket ve zaman kırılabilir kabın içinde; kart uzar, kırpılmaz', () => {
    const m = ciz([ASIRI], { dersler: [ders({ madrasaSlug: 'asiri' })] })
    expect(m).toContain('wrap-anywhere')
    expect(m).toContain('Ğ'.repeat(METIN_SINIRLARI['madrasas.name'].enFazla))
    expect(m).toContain('İ'.repeat(METIN_SINIRLARI['madrasas.cardTag'].enFazla))
    expect(m).toContain('Ö'.repeat(METIN_SINIRLARI['madrasas.cardTime'].enFazla))
    expect(m).not.toMatch(/\b(undefined|null|NaN)\b/)
    // kart başlığında satır kırpma yok
    expect(m.match(/<h3[^>]*>/g)?.some((h) => h.includes('line-clamp'))).toBeFalsy()
  })

  it('fotoğrafsız, etiketsiz, mahallesiz, numarasız medrese bozulmaz; "undefined" görünmez', () => {
    const bos = kart({ slug: 'bos', district: 'kale', districtName: 'Kale' }, { contact: { phone: '', whatsapp: '', email: '' } })
    const m = ciz([bos])
    expect(m).toContain('Medrese bos')
    expect(m).not.toMatch(/undefined|null|NaN/)
    expect(m).not.toContain('Mah.')
    // numara alanı tamamen boşsa Ara çizilmez, konum yoksa Haritada aç çizilmez
    expect(m).not.toMatch(/Ara<\/(?:a|span)>/)
    expect(m).not.toContain('/api/harita/')
  })

  it('boş veri: medrese ve ders yok; araçlar, harita ve bilgi kutusu çizilir', () => {
    const m = ciz([])
    expect(m).toContain(tr.madrasas.near)
    expect(m).toContain(tr.madrasas.noWeek)
    expect(m).toContain(tr.madrasas.visitTitle)
    expect(m).not.toMatch(/undefined|null|NaN/)
  })

  it('beş dilde de çizilir; Türkçeye düşen ad Arapçada ltr işaretlenir', () => {
    for (const dil of ['tr', 'en', 'ar', 'ku', 'zza'] as Dil[]) {
      expect(() => ciz([ASIRI, MERKEZ], { dersler: [ders()] }, dil)).not.toThrow()
      expect(() => cizPanel([MERKEZ], [ders()], dil)).not.toThrow()
    }
    expect(ciz([MERKEZ], {}, 'ar')).toContain('dir="ltr"')
  })
})

describe('Medrese paneli', () => {
  it('sıra: ilçe etiketi · ad · adres · tanıtım · eylemler · hizmetler · haftalık · fotoğraflar · iletişim · kayıt bağlantısı', () => {
    const m = cizPanel([MERKEZ])
    const sira = [
      '<h2',
      'Çavuşoğlu Mah. · Battalgazi',
      tr.madrasas.panel.locationNote,
      'Vakfın merkezi.',
      tr.actions.openInMapsTitle,
      tr.madrasas.panel.services,
      tr.madrasas.panel.weekly,
      tr.madrasas.panel.photos,
      tr.madrasas.panel.contact,
      tr.madrasas.panel.registerLink,
    ].map((p) => m.indexOf(esc(p)))
    expect(sira.every((i) => i >= 0)).toBe(true)
    expect([...sira].sort((a, b) => a - b)).toEqual(sira)
    expect(m).toContain(`${tr.madrasas.panel.label.replace('{name}', 'Vakıf Merkezi')}`)
    expect(m).toContain('role="dialog"')
  })

  it('4 eylem: Haritada Aç koyu, WhatsApp, Ara, Paylaş; haftalık program 7 gün', () => {
    const m = cizPanel([MERKEZ])
    expect(m).toContain('href="/api/harita/merkez"')
    expect(m).toContain('href="tel:+905329998877"')
    expect(m).toContain('https://wa.me/905329998877')
    expect(m).toContain(tr.actions.share)
    expect(m).toContain('bg-ink text-white')
    for (const g of Object.values(tr.days.long)) expect(m).toContain(g)
    expect(m).toContain(tr.madrasas.panel.noLesson)
    expect(m).toContain('20.00')
  })

  it('derslerden türetilmiş hizmet ve "Sohbet ve ziyaret · saatler"', () => {
    const m = cizPanel([MERKEZ])
    expect(m).toContain('Mahalle Dersi')
    expect(m).toContain('Salı 20.00')
    expect(m).toContain(tr.madrasas.panel.visitService)
    expect(m).toContain('Her gün 09.00–17.00')
  })

  it('aylık ve dönemlik bölümü yalnızca verisi varken çizilir', () => {
    expect(cizPanel([MERKEZ])).not.toContain(tr.madrasas.panel.monthly)
    const aylik = ders({ slug: 'aylik', title: { text: 'Aylık Umumi Ders' }, period: 'aylik', day: null, date: '2026-11-08', time: '14.00' })
    const m = cizPanel([MERKEZ], [ders(), aylik])
    expect(m).toContain(tr.madrasas.panel.monthly)
    expect(m).toContain('Aylık Umumi Ders')
    expect(m).toContain('Pazar · 14.00')
  })

  it('tek fotoğraf → galeri bölümü yok; fotoğrafsız → kapak nötr; 2+ → galeri', () => {
    const tek = kart({ slug: 'merkez', district: 'battalgazi', photos: [foto(1)] })
    expect(cizPanel([tek])).not.toContain(tr.madrasas.panel.photos)
    const yok = kart({ slug: 'merkez', district: 'battalgazi' })
    const m = cizPanel([yok], [])
    expect(m).not.toContain(tr.madrasas.panel.photos)
    expect(m).not.toMatch(/undefined|null|NaN/)
    expect(cizPanel([MERKEZ])).toContain(tr.madrasas.panel.photos)
  })

  it('numarasız ve konumsuz medrese: Haritada Aç, Ara ve WhatsApp yok (genel hatta düşmez); tanıtım yoksa varsayılan cümle', () => {
    const k = kart({ slug: 'merkez', district: 'battalgazi' }, { contact: { phone: '+905321112233', whatsapp: '+905324445566', email: '' } })
    const m = cizPanel([k], [])
    expect(m).not.toContain('/api/harita/')
    expect(m).not.toContain('tel:')
    expect(m).not.toContain('wa.me')
    expect(m).toContain(tr.madrasas.panel.defaultAbout)
    expect(m).toContain(tr.actions.share)
    // iletişim bölümü: hiçbir satır yok → bölüm yok
    expect(m).not.toContain(tr.madrasas.panel.contact)
  })

  it('yer tutucu iletişim değerleri olduğu gibi görünür, boş satır gizli', () => {
    const k = kart({ slug: 'merkez', district: 'battalgazi', contactName: '[Ad Soyad]', phone: '[Telefon]' })
    const m = cizPanel([k], [])
    expect(m).toContain('[Ad Soyad]')
    expect(m).toContain('[Telefon]')
    expect(m).not.toContain(tr.madrasas.panel.visit)
  })

  it('eski kısa ad paneli açar; bilinmeyen kısa adda panel yok', () => {
    const k = kart({ slug: 'merkez', previousSlugs: ['vakif-merkezi'], district: 'battalgazi', name: { text: 'Vakıf Merkezi', lang: 'tr' } })
    sorgu.deger = 'medrese=vakif-merkezi'
    try {
      expect(cizPanel([k])).toContain('<h2')
      sorgu.deger = 'medrese=yok'
      expect(cizPanel([k])).not.toContain('<h2')
    } finally {
      sorgu.deger = 'medrese=merkez'
    }
  })

  it('sınırların en fazla değeri: uzun ad, tanıtım, 8 hizmet, 8 fotoğraf, iletişim kırılabilir kabın içinde', () => {
    sorgu.deger = 'medrese=asiri'
    try {
      const m = cizPanel([ASIRI], [])
      expect(m).toContain('wrap-anywhere')
      expect(m).toContain('Ğ'.repeat(METIN_SINIRLARI['madrasas.name'].enFazla))
      expect(m).toContain('Ç'.repeat(METIN_SINIRLARI['madrasas.about'].enFazla))
      expect(m).toContain('Ü'.repeat(METIN_SINIRLARI['madrasas.contactName'].enFazla))
      expect(m).toContain('Z'.repeat(METIN_SINIRLARI['madrasas.visitingHours'].enFazla))
      expect(m.match(/<li class="grid grid-cols-\[18px/g)).toHaveLength(DIZI_SINIRLARI['madrasas.services'].enFazla)
      expect(m.match(/aria-haspopup="dialog"/g)).toHaveLength(DIZI_SINIRLARI['madrasas.photos'].enFazla)
      expect(m).not.toMatch(/undefined|null|NaN/)
    } finally {
      sorgu.deger = 'medrese=merkez'
    }
  })
})

describe('Konum gizliliği: çıktıda koordinat ve konum anahtarı yok', () => {
  const seed = JSON.parse(readFileSync('seed/medreseler.json', 'utf8')) as { items?: unknown[]; medreseler?: unknown[] } | unknown[]
  const sayilar = [...JSON.stringify(seed).matchAll(/"(?:lat|lng)":\s*(-?\d+\.\d+)/g)].map((e) => e[1] as string)

  it('seed koordinatları bulundu (test anlamlı)', () => {
    expect(sayilar.length).toBeGreaterThan(0)
  })

  it('sayfa ve panel HTML\'inde seed koordinatı, "lat"/"lng"/"location" anahtarı yok', () => {
    const kartlar = [MERKEZ, DIGER, ASIRI]
    const cikti = [ciz(kartlar, { dersler: [ders()] }), cizPanel(kartlar), ciz(kartlar, {}, 'ar'), JSON.stringify(kartlar)].join('\n')
    for (const s of sayilar) expect(cikti).not.toContain(s)
    expect(cikti).not.toMatch(/\b(lat|lng|latitude|longitude)\b/i)
    expect(cikti).not.toMatch(/location|coordinates|geo:/i)
  })
})
