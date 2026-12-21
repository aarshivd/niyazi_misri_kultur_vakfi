import { readFileSync } from 'node:fs'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { RichText } from '@/components/icerik/RichText'
import type { Dil } from '@/lib/diller'
import type { Yerel } from '@/lib/yerel'
import type { ZenginMetin } from '@/lib/zengin-metin'

// Sayfa içi bağlantı next-intl `Link`'idir (dil öneki için sağlayıcı gerekir).
const html = (oge: ReactElement, locale: Dil = 'tr') =>
  renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={{}}>
      {oge}
    </NextIntlClientProvider>,
  )

const yerel = (text: ZenginMetin, lang: Dil = 'tr'): Yerel<ZenginMetin> => ({ text, lang })
const duz = (metin: string, kalin = false, italik = false) => ({ tur: 'metin' as const, metin, kalin, italik })
const paragraf = (...cocuklar: ReturnType<typeof duz>[]): ZenginMetin[number] => ({ tur: 'paragraf', cocuklar })

describe('RichText', () => {
  it('null veya boş metin için hiçbir şey çizilmez', () => {
    expect(html(<RichText metin={null} dil="tr" />)).toBe('')
    expect(html(<RichText metin={yerel([])} dil="tr" />)).toBe('')
  })

  it('paragraf, başlık ve listeleri uygun etiketlerle çizer', () => {
    const m = html(
      <RichText
        dil="tr"
        metin={yerel([
          { tur: 'baslik', seviye: 2, cocuklar: [duz('Büyük')] },
          { tur: 'baslik', seviye: 3, cocuklar: [duz('Küçük')] },
          paragraf(duz('Gövde')),
          { tur: 'liste', sirali: false, ogeler: [[duz('a')], [duz('b')]] },
          { tur: 'liste', sirali: true, ogeler: [[duz('c')]] },
        ])}
      />,
    )
    expect(m).toContain('<h2 class="rt-h2"><span>Büyük</span></h2>')
    expect(m).toContain('<h3 class="rt-h3"><span>Küçük</span></h3>')
    expect(m).toContain('<p><span>Gövde</span></p>')
    expect(m).toMatch(/<ul>.*<li><span>a<\/span><\/li><li><span>b<\/span><\/li>.*<\/ul>/)
    expect(m).toMatch(/<ol><li><span>c<\/span><\/li><\/ol>/)
  })

  it('kalın metin <strong>, italik metin <em> olur; ikisi birlikte iç içe çizilir', () => {
    const m = html(<RichText dil="tr" metin={yerel([paragraf(duz('kalın', true), duz('eğik', false, true), duz('ikisi', true, true))])} />)
    expect(m).toContain('<strong>kalın</strong>')
    expect(m).toMatch(/<em[^>]*>eğik<\/em>/)
    expect(m).toMatch(/<strong><em[^>]*>ikisi<\/em><\/strong>/)
  })

  it('satır sonu <br> olarak çizilir', () => {
    expect(html(<RichText dil="tr" metin={yerel([{ tur: 'paragraf', cocuklar: [duz('bir'), { tur: 'satirSonu' }, duz('iki')] }])} />)).toContain('<br/>')
  })

  it('dış bağlantı yeni sekmede ve rel="noopener noreferrer" ile açılır', () => {
    const m = html(
      <RichText
        dil="tr"
        metin={yerel([{ tur: 'paragraf', cocuklar: [{ tur: 'baglanti', href: 'https://ornek.com/a?b=1', dis: true, cocuklar: [duz('site')] }] }])}
      />,
    )
    expect(m).toMatch(/<a href="https:\/\/ornek\.com\/a\?b=1" target="_blank" rel="noopener noreferrer">/)
  })

  it('iç bağlantı dil önekli yola gider ve yeni sekmede açılmaz', () => {
    const m = html(
      <RichText dil="en" metin={yerel([{ tur: 'paragraf', cocuklar: [{ tur: 'baglanti', href: '/programlar', dis: false, cocuklar: [duz('Programlar')] }] }], 'en')} />,
      'en',
    )
    expect(m).toContain('href="/en/programlar"')
    expect(m).not.toContain('target=')
    expect(m).not.toContain('noopener')
  })

  it('metin diliyle sayfa dili aynıysa lang/dir işareti yoktur', () => {
    const m = html(<RichText dil="en" metin={yerel([paragraf(duz('Hello'))], 'en')} />, 'en')
    expect(m).not.toContain('lang=')
    expect(m).not.toContain('dir=')
  })

  it('Türkçeye düşmüş gövde lang="tr" işaretini taşır', () => {
    const m = html(<RichText dil="en" metin={yerel([paragraf(duz('Türkçe gövde'))], 'tr')} />, 'en')
    expect(m).toContain('lang="tr"')
    expect(m).not.toContain('dir=')
  })

  it('Arapça sayfada Türkçeye düşmüş gövde lang="tr" ve dir="ltr" taşır', () => {
    const m = html(<RichText dil="ar" metin={yerel([paragraf(duz('Türkçe gövde'))], 'tr')} />, 'ar')
    expect(m).toContain('lang="tr"')
    expect(m).toContain('dir="ltr"')
  })

  it('ham HTML ve script içeren metin kaçışlanır; etiket olarak çizilmez', () => {
    const kotu = '<script>alert(1)</script><img src=x onerror=alert(1)><b>kalın</b>'
    const m = html(
      <RichText
        dil="tr"
        metin={yerel([
          paragraf(duz(kotu)),
          { tur: 'baslik', seviye: 2, cocuklar: [duz(kotu)] },
          { tur: 'liste', sirali: false, ogeler: [[duz(kotu)]] },
          { tur: 'paragraf', cocuklar: [{ tur: 'baglanti', href: 'https://ornek.com', dis: true, cocuklar: [duz(kotu)] }] },
        ])}
      />,
    )
    expect(m).not.toContain('<script')
    expect(m).not.toContain('<img')
    expect(m).not.toContain('<b>')
    expect(m).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(m).toContain('&lt;img src=x onerror=alert(1)&gt;')
  })

  it('bağlantı adresindeki tırnak öznitelikten çıkamaz', () => {
    const m = html(
      <RichText
        dil="tr"
        metin={yerel([{ tur: 'paragraf', cocuklar: [{ tur: 'baglanti', href: 'https://ornek.com/"onmouseover="alert(1)', dis: true, cocuklar: [duz('x')] }] }])}
      />,
    )
    expect(m).not.toContain('" onmouseover')
    expect(m).not.toMatch(/\sonmouseover=/)
  })

  it('ton ve tür sınıfları uygulanır; ek sınıf eklenebilir', () => {
    const m = html(<RichText dil="tr" ton="koyu" tur="makale" className="ek-sinif" metin={yerel([paragraf(duz('x'))])} />)
    expect(m).toContain('text-white/82')
    expect(m).toContain('max-w-none')
    expect(m).toContain('ek-sinif')
    expect(m).toContain('wrap-anywhere')
  })

  it('kaynak kodda dangerouslySetInnerHTML kullanılmaz', () => {
    expect(readFileSync('src/components/icerik/RichText.tsx', 'utf8')).not.toContain('dangerouslySetInnerHTML')
  })

  it('yalnızca mantıksal yön sınıfları kullanır', () => {
    const kaynak = readFileSync('src/components/icerik/RichText.tsx', 'utf8')
    expect(kaynak).not.toMatch(/(^|[\s'"[:])(ml|mr|pl|pr|left|right)-/m)
    expect(kaynak).not.toMatch(/text-(left|right)/)
  })

  it('baslikKaydir=1 iken editördeki h2 → h3, h3 → h4 çizilir, görünüm sınıfları aynı kalır', () => {
    const m = html(
      <RichText
        dil="tr"
        baslikKaydir={1}
        metin={yerel([
          { tur: 'baslik', seviye: 2, cocuklar: [duz('Büyük')] },
          { tur: 'baslik', seviye: 3, cocuklar: [duz('Küçük')] },
        ])}
      />,
    )
    expect(m).toContain('<h3 class="rt-h2"><span>Büyük</span></h3>')
    expect(m).toContain('<h4 class="rt-h3"><span>Küçük</span></h4>')
  })
})
