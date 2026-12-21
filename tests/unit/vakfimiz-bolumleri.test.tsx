import { NextIntlClientProvider } from 'next-intl'
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { VakfimizAmaclar } from '@/sections/vakfimiz/VakfimizAmaclar'
import { VakfimizHizmetler } from '@/sections/vakfimiz/VakfimizHizmetler'
import { VakfimizKurul } from '@/sections/vakfimiz/VakfimizKurul'
import { VakfimizTarihce } from '@/sections/vakfimiz/VakfimizTarihce'
import type { Dil } from '@/lib/diller'
import { METIN_SINIRLARI } from '@/lib/icerik-sinirlari'
import { toPublicUye, toPublicVakfimiz, type PublicGorunum } from '@/lib/public-dto'
import tr from '../../src/messages/tr.json'

// docs/10 → zorlama testi: bölümler boş veriyle ve sınırların EN FAZLA değeriyle bozulmaz.
// Bölümler async sunucu bileşenleridir: işlev doğrudan çağrılıp dönen öğe `renderToStaticMarkup` ile çizilir.
// `next-intl/server` istek bağlamı ister; yerine dil dosyasından okuyan basit bir çeviri işlevi konur.
vi.mock('next-intl/server', () => ({
  getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) => {
    const m = (await import(`../../src/messages/${locale}.json`)).default as Record<string, Record<string, string>>
    return (anahtar: string) => m[namespace]?.[anahtar] ?? `${namespace}.${anahtar}`
  },
}))
// Çeviri notu async bileşendir ve kendi testi vardır; burada yalnızca çizilip çizilmediği izlenir.
vi.mock('@/components/icerik/CeviriNotu', () => ({ CeviriNotu: ({ dil }: { dil: string }) => <p data-test="ceviri-notu">{dil}</p> }))

type Kayit = Record<string, unknown>

const html = (oge: ReactElement, locale: Dil = 'tr') =>
  renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={{}}>
      {oge}
    </NextIntlClientProvider>,
  )

const sayfaYap = (doc: Kayit | null, dil: Dil = 'tr') => toPublicVakfimiz(doc, dil)

const lexical = (...metinler: string[]) => ({
  root: { type: 'root', children: metinler.map((m) => ({ type: 'paragraph', children: [{ type: 'text', text: m, format: 0 }] })) },
})

const BANT: PublicGorunum['pageImages']['bandImage'] = {
  image: { url: '/api/media/file/bant.webp', alt: '', width: 1600, height: 600, focalX: 50, focalY: 50 },
  position: 'tasarim',
}

// Dört bölümü birlikte çizer (sayfadaki sırayla).
async function tumBolumler(doc: Kayit | null, uyeler: Kayit[] = [], dil: Dil = 'tr') {
  const sayfa = sayfaYap(doc, dil)
  const dto = uyeler.map((u) => toPublicUye(u, dil)).filter((u) => u !== null)
  const [tarihce, amaclar, hizmetler, kurul] = [
    await VakfimizTarihce({ dil, sayfa }),
    await VakfimizAmaclar({ dil, sayfa }),
    await VakfimizHizmetler({ dil, sayfa }),
    await VakfimizKurul({ dil, uyeler: dto, bant: BANT }),
  ]
  return html(
    <>
      {tarihce}
      {amaclar}
      {hizmetler}
      {kurul}
    </>,
    dil,
  )
}

const uyeKartlari = (m: string) => m.match(/<article[\s\S]*?<\/article>/g) ?? []

const ASIRI = (alan: keyof typeof METIN_SINIRLARI, harf = 'Ğ') => harf.repeat(METIN_SINIRLARI[alan].enFazla)

describe('Vakfımız bölümleri · boş veri', () => {
  it('boş DTO ve üyesiz kurulla dört bölümün başlıkları çizilir', async () => {
    const m = await tumBolumler(null, [])
    for (const baslik of [tr.about.historyTitle, tr.about.aimsTitle, tr.about.servicesTitle, tr.about.boardTitle]) {
      expect(m).toContain(baslik)
    }
    for (const id of ['tarihce', 'amac', 'neler', 'yonetim']) expect(m).toContain(`id="${id}"`)
  })

  it('boş veride "undefined" ve "null" metni, kırık anahtar ve boş kart yoktur', async () => {
    const m = await tumBolumler(null, [])
    expect(m).not.toMatch(/undefined|null|NaN/)
    expect(m).not.toMatch(/\babout\.[a-zA-Z]+\b/)
    expect(m).not.toContain('<article')
    expect(m).not.toContain('<li')
    expect(m).not.toContain('data-test="ceviri-notu"')
  })

  it('boş belge de aynı sonucu verir; katılım çağrısı üyesiz de çizilir', async () => {
    const m = await tumBolumler({}, [])
    expect(m).toContain(tr.about.ctaTitle)
    expect(m).toContain('href="/tr/programlar"')
    expect(m).toContain('href="/tr/kayit-ve-iletisim#iletisim"')
    expect(m).not.toMatch(/undefined|null/)
  })

  it('tarihçe yokken ve çeviri notu istenmişken not tek başına çizilmez', async () => {
    const m = await tumBolumler({ translationStatus: {} }, [], 'en')
    expect(m).not.toContain('data-test="ceviri-notu"')
  })
})

describe('Vakfımız bölümleri · dolu veri', () => {
  const doc: Kayit = {
    history: { tr: lexical('Birinci paragraf', 'İkinci paragraf') },
    milestones: [
      { yearLabel: { tr: '1990' }, text: { tr: 'Kuruluş' } },
      { text: { tr: 'Yılsız taş' } },
      { yearLabel: { tr: 'BUGÜN' }, text: { tr: 'Bugün' } },
    ],
    principles: [
      { icon: 'book', title: { tr: 'İman ve ilim' }, text: { tr: 'Ilke metni' } },
      { icon: 'lamp', title: { tr: 'Başlık yalnız' } },
    ],
    services: [
      { title: { tr: 'Dersler' }, description: { tr: 'Açıklama' }, linkLabel: { tr: 'Ders programı' }, href: '/programlar' },
      { title: { tr: 'Kur’an' }, href: '/kayit-ve-iletisim?program=kuran#kayit' },
      { title: { tr: 'Bağlantısız' } },
      { title: { tr: 'Dış adres' }, href: 'https://ornek.com' },
      { title: { tr: 'Boşluklu' }, href: '/ders programı' },
    ],
  }

  it('tarihçe gövdesi, taşlar, ilkeler ve hizmetler çizilir', async () => {
    const m = await tumBolumler(doc, [])
    expect(m).toContain('Birinci paragraf')
    expect(m).toContain('İkinci paragraf')
    expect(m).toContain('Kuruluş')
    expect(m).toContain('Yılsız taş')
    expect(m).toContain('İman ve ilim')
    expect(m).toContain('Başlık yalnız')
    expect(m).toContain('Dersler')
  })

  it('son kilometre taşı vurgulanır, öncekiler vurgulanmaz', async () => {
    const m = await tumBolumler(doc, [])
    expect(m.match(/before:bg-mist/g)).toHaveLength(2)
    expect(m.match(/before:bg-gold /g)).toHaveLength(1)
  })

  it('yıl etiketi olmayan taşta etiket satırı çizilmez', async () => {
    const m = await tumBolumler({ milestones: [{ text: { tr: 'Yılsız taş' } }] })
    expect(m).toContain('Yılsız taş')
    expect(m).not.toContain('<b ')
  })

  it('metni olmayan ilke metni gizlenir (boş paragraf yok)', async () => {
    const m = await tumBolumler({ principles: [{ icon: 'lamp', title: { tr: 'Yalnız başlık' } }] }, [])
    expect(m).toContain('Yalnız başlık')
    expect(m).not.toMatch(/<p[^>]*><\/p>/)
  })

  it('hizmet adresi geçerliyse bağlantı, değilse düz kart çizilir; bağlantı yazısı yoksa varsayılan yazı gelir', async () => {
    const m = await tumBolumler(doc, [])
    expect(m).toContain('href="/tr/programlar"')
    expect(m).toContain('href="/tr/kayit-ve-iletisim?program=kuran#kayit"')
    expect(m).toContain('Ders programı')
    expect(m).toContain(tr.actions.detailedInfo)
    // Bağlantısız, dış adresli ve boşluklu adresli hizmetlerin kartı bağlantı olmaz.
    expect(m).not.toContain('href="https://ornek.com"')
    expect(m).not.toContain('ornek.com')
    expect(m).not.toContain('ders%20')
    expect(m.match(/<a [^>]*class="glass /g)).toHaveLength(2)
    expect(m).toContain('Bağlantısız')
    expect(m).toContain('Dış adres')
    expect(m).toContain('Boşluklu')
  })

  it('çeviri notu yalnızca tarihçe varken ve çevirisi tamam olmayan dilde çizilir', async () => {
    const eksik = await tumBolumler({ history: { tr: lexical('Gövde') } }, [], 'en')
    expect(eksik).toContain('data-test="ceviri-notu"')
    expect(eksik).toContain('lang="tr"')
    const tamam = await tumBolumler({ history: { tr: lexical('Gövde') }, translationStatus: { en: 'tamam' } }, [], 'en')
    expect(tamam).not.toContain('data-test="ceviri-notu"')
    const turkce = await tumBolumler({ history: { tr: lexical('Gövde') } }, [], 'tr')
    expect(turkce).not.toContain('data-test="ceviri-notu"')
  })

  it('Türkçeye düşen kart metinleri lang="tr" taşır; Arapçada ayrıca dir="ltr"', async () => {
    const ar = await tumBolumler({ principles: [{ icon: 'book', title: { tr: 'Türkçe başlık' }, text: { tr: 'Türkçe metin' } }] }, [], 'ar')
    expect(ar).toMatch(/<h3[^>]*lang="tr"[^>]*dir="ltr"|<h3[^>]*dir="ltr"[^>]*lang="tr"/)
    const en = await tumBolumler({ principles: [{ icon: 'book', title: { tr: 'Türkçe başlık' } }] }, [], 'en')
    expect(en).toMatch(/<h3[^>]*lang="tr"/)
    expect(en).not.toMatch(/<h3[^>]*dir=/)
  })
})

describe('Vakfımız bölümleri · yönetim kurulu', () => {
  it('fotoğrafsız üye "user" simgesiyle çizilir', async () => {
    const m = await tumBolumler(null, [{ name: 'Ad Soyad', role: { tr: 'Başkan' }, photo: null, order: 1 }])
    expect(m).toContain('href="/icons.svg#i-user"')
    expect(m).toContain('Ad Soyad')
    expect(m).toContain('Başkan')
    // Kurul bölümündeki tek <img> katılım çağrısı görselidir; üye kartında görsel yoktur.
    expect(uyeKartlari(m).join('')).not.toContain('<img')
  })

  it('fotoğraflı üyede fotoğraf çizilir, kullanıcı simgesi çizilmez', async () => {
    const foto = { id: 1, url: '/api/media/file/uye.webp', alt: { tr: 'Üye' }, width: 400, height: 400, focalX: 50, focalY: 50 }
    const m = await tumBolumler(null, [{ name: 'Ad Soyad', role: { tr: 'Başkan' }, photo: foto, order: 1 }])
    expect(m).not.toContain('href="/icons.svg#i-user"')
    expect(uyeKartlari(m).join('')).toContain('<img')
  })

  it('görevi olmayan üyede görev satırı çizilmez', async () => {
    const m = await tumBolumler(null, [{ name: 'Sadece Ad', photo: null, order: 1 }])
    expect(m).toContain('Sadece Ad')
    // Görev satırı `md:text-[14.5px]` ile çizilir; avatar simgesinin `text-white/72` rengi bununla karışmaz.
    expect(m).not.toContain('md:text-[14.5px]')
  })

  it('katılım çağrısı görseli süstür (alt boş, aria-hidden)', async () => {
    const m = await tumBolumler(null, [])
    expect(m).toContain('aria-hidden="true"')
    expect(m).toContain('alt=""')
  })
})

describe('Vakfımız bölümleri · zorlama (en fazla uzunluklar)', () => {
  const kayan = (sinif: string, metin: string) => new RegExp(`<[a-z0-9]+[^>]*class="[^"]*${sinif}[^"]*"[^>]*>${metin}<`)

  function zorlamaBelgesi(): Kayit {
    const dolu = (alan: keyof typeof METIN_SINIRLARI) => ({ tr: ASIRI(alan) })
    return {
      history: { tr: lexical('Ş'.repeat(3000), 'Uzun paragraf '.repeat(200)) },
      milestones: Array.from({ length: 8 }, () => ({ yearLabel: dolu('about-page.milestones.yearLabel'), text: dolu('about-page.milestones.text') })),
      principles: Array.from({ length: 4 }, () => ({ icon: 'book', title: dolu('about-page.principles.title'), text: dolu('about-page.principles.text') })),
      services: Array.from({ length: 6 }, () => ({
        title: dolu('about-page.services.title'),
        description: dolu('about-page.services.description'),
        linkLabel: dolu('about-page.services.linkLabel'),
        href: '/programlar',
      })),
    }
  }
  const uyeler = Array.from({ length: 12 }, (_, i) => ({
    name: 'Ç'.repeat(METIN_SINIRLARI['board-members.name'].enFazla),
    role: { tr: 'Ö'.repeat(METIN_SINIRLARI['board-members.role'].enFazla) },
    photo: null,
    order: i + 1,
  }))

  it('en fazla uzunlukta, boşluksuz metinlerle çökmeden çizilir; hiçbir yerde "undefined" yok', async () => {
    const m = await tumBolumler(zorlamaBelgesi(), uyeler)
    expect(m).not.toMatch(/undefined|null|NaN/)
    expect(m.match(/<article/g)).toHaveLength(4 + 12)
    expect(m).toContain(ASIRI('about-page.principles.title'))
    expect(m).toContain(ASIRI('about-page.services.description'))
  })

  it('uzun metin taşıyan her öğede wrap-anywhere sınıfı vardır', async () => {
    const m = await tumBolumler(zorlamaBelgesi(), uyeler)
    expect(m).toMatch(kayan('wrap-anywhere', ASIRI('about-page.principles.title')))
    expect(m).toMatch(kayan('wrap-anywhere', ASIRI('about-page.principles.text')))
    expect(m).toMatch(kayan('wrap-anywhere', ASIRI('about-page.services.title')))
    expect(m).toMatch(kayan('wrap-anywhere', ASIRI('about-page.services.description')))
    expect(m).toMatch(kayan('wrap-anywhere', ASIRI('about-page.services.linkLabel')))
    expect(m).toMatch(kayan('wrap-anywhere', ASIRI('about-page.milestones.yearLabel')))
    expect(m).toMatch(kayan('wrap-anywhere', ASIRI('about-page.milestones.text')))
    expect(m).toMatch(kayan('wrap-anywhere', 'Ç'.repeat(METIN_SINIRLARI['board-members.name'].enFazla)))
    expect(m).toMatch(kayan('wrap-anywhere', 'Ö'.repeat(METIN_SINIRLARI['board-members.role'].enFazla)))
    // Tarihçe gövdesi (RichText) da kaydırmalıdır.
    expect(m).toMatch(/<div[^>]*class="[^"]*wrap-anywhere[^"]*"[^>]*><p><span>Ş{3000}/)
  })

  it('kart ızgaraları taşmayı önleyen minmax(0,1fr) / min-w-0 sınıflarını taşır', async () => {
    const m = await tumBolumler(zorlamaBelgesi(), uyeler)
    expect(m).toContain('grid-cols-[minmax(0,1fr)]')
    expect(m).toMatch(/<article[^>]*class="[^"]*min-w-0/)
    expect(m).toMatch(/<a [^>]*class="[^"]*min-w-0/)
  })

  it('beş dilde de en fazla verilerle çökmeden çizilir', async () => {
    for (const dil of ['tr', 'en', 'ar', 'ku', 'zza'] as const) {
      const m = await tumBolumler(zorlamaBelgesi(), uyeler, dil)
      expect(m, dil).not.toMatch(/undefined|null/)
    }
  })
})
