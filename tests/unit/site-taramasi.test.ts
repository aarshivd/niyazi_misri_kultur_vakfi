import { describe, expect, it } from 'vitest'
import { baglantilariCikar, gorunurMetin, htmlBilgisi, sayfayiIncele, siteyiTara, taranacakAdresler, type Getir } from '@/lib/site-durumu/tarama'

const SAYFA = (govde: string, ozellik = 'lang="tr" dir="ltr"', baslik = 'Ana Sayfa · Niyazi Mısri Kültür Vakfı') =>
  `<!DOCTYPE html><html ${ozellik}><head><title>${baslik}</title><script>var x = undefined; "$undefined"</script></head><body>${govde}</body></html>`

const kodlar = (b: { check: string; level: string }[]) => b.map((x) => `${x.level}:${x.check}`)
const incele = (html: string, ek: Partial<Parameters<typeof sayfayiIncele>[0]> = {}) => sayfayiIncele({ adres: '/tr', dil: 'tr', durum: 200, html, ...ek })

describe('html çözümleme', () => {
  it('görünür metin betik, stil ve etiketleri ayıklar; varlıkları çözer', () => {
    const m = gorunurMetin('<style>a{}</style><p>Merhaba&nbsp;<b>dünya</b> &amp; <i>dostlar</i></p><script>undefined</script><noscript>NaN</noscript>')
    expect(m).toBe('Merhaba dünya & dostlar')
  })
  it('başlık, h1 sayısı, lang ve dir okunur', () => {
    expect(htmlBilgisi(SAYFA('<h1>Başlık</h1><h1>İkinci</h1>', 'lang="ar" dir="rtl"'))).toEqual({ baslik: 'Ana Sayfa · Niyazi Mısri Kültür Vakfı', h1Sayisi: 2, lang: 'ar', dir: 'rtl' })
    expect(htmlBilgisi('<html><head></head></html>')).toEqual({ baslik: null, h1Sayisi: 0, lang: null, dir: null })
  })
  it('iç bağlantılar ve görseller toplanır; dış adres, tel, mailto, çapa ve harita atlanır', () => {
    const b = baglantilariCikar(
      '<a href="/tr/programlar#ajanda">a</a><a href="/tr/programlar">b</a><a href="https://x.com">c</a><a href="tel:+90">d</a><a href="mailto:a@b">e</a><a href="#ust">f</a><a href="/api/harita/merkez">g</a><a href="//cdn.x">h</a>' +
        '<img src="/_next/image?url=%2Fapi%2Fmedia%2Ffile%2Fa.webp&amp;w=640&amp;q=75"><img src="https://dis/x.png">',
    )
    expect(b.sayfalar).toEqual(['/tr/programlar'])
    expect(b.gorseller).toEqual(['/_next/image?url=%2Fapi%2Fmedia%2Ffile%2Fa.webp&w=640&q=75'])
  })
})

describe('sayfa incelemesi', () => {
  it('sağlıklı sayfa temiz', () => {
    expect(incele(SAYFA('<h1>Merhaba</h1><p>Hoş geldiniz</p>'))).toEqual([])
  })
  it('beklenmeyen durum kodu hata; 404 beklenirken 200 de hata, 404 temiz', () => {
    expect(kodlar(incele('', { durum: 500 }))).toEqual(['error:sayfa-durumu'])
    expect(kodlar(incele(SAYFA('<h1>x</h1>'), { beklenen: 404 }))).toEqual(['error:sayfa-durumu'])
    expect(incele('<html lang="tr"><body>Bulunamadı</body></html>', { durum: 404, beklenen: 404 })).toEqual([])
  })
  it('başlık yok hata; h1 yok veya fazla uyarı', () => {
    expect(kodlar(incele('<html lang="tr" dir="ltr"><body><h1>a</h1></body></html>'))).toEqual(['error:baslik-yok'])
    expect(kodlar(incele(SAYFA('<p>x</p>')))).toEqual(['warning:h1-yok'])
    expect(kodlar(incele(SAYFA('<h1>a</h1><h1>b</h1>')))).toEqual(['warning:h1-fazla'])
  })
  it('lang ve dir doğrulanır (Arapça rtl)', () => {
    expect(kodlar(incele(SAYFA('<h1>a</h1>', 'lang="en" dir="ltr"')))).toEqual(['error:dil-yonu'])
    expect(kodlar(incele(SAYFA('<h1>a</h1>', 'lang="ar" dir="ltr"'), { dil: 'ar' }))).toEqual(['error:dil-yonu'])
    expect(incele(SAYFA('<h1>a</h1>', 'lang="ar" dir="rtl"'), { dil: 'ar' })).toEqual([])
  })
  it('görünür metinde undefined, NaN, [object Object], {yer tutucu} hata; betikteki undefined hata değil', () => {
    for (const bozuk of ['Fiyat undefined', 'Toplam NaN', 'Ad [object Object]', 'Merhaba {name}']) {
      expect(kodlar(incele(SAYFA(`<h1>a</h1><p>${bozuk}</p>`))), bozuk).toEqual(['error:bozuk-deger'])
    }
    expect(incele(SAYFA('<h1>a</h1><p>Normal metin</p>'))).toEqual([])
  })
  it('köşeli parantezli yer tutucu uyarı; [1] değil', () => {
    expect(kodlar(incele(SAYFA('<h1>a</h1><p>Telefon: [Telefon]</p>')))).toEqual(['warning:yer-tutucu'])
    expect(incele(SAYFA('<h1>a</h1><p>Bkz. [1]</p>'))).toEqual([])
  })
  it('yasak ifade hata; ileti ifadeyi söyler', () => {
    const b = incele(SAYFA('<h1>a</h1><p>Bu ders herkese açık</p>'))
    expect(kodlar(b)).toEqual(['error:yasak-ifade'])
    expect(b[0]?.message).toContain('herkese açık')
  })
  it('koordinat sızıntısı: 5/4/3 ondalıkla aranır, ileti değeri değil medrese kısa adını söyler', () => {
    const konumlar = [{ slug: 'vakif-merkezi', sayilar: [38.42597, 38.31234] }]
    for (const gizli of ['38.42597', '38.4260', '38.426', '38.31234']) {
      const b = incele(SAYFA(`<h1>a</h1><script>{"lat":${gizli}}</script>`), { konumlar })
      expect(kodlar(b), gizli).toEqual(['error:konum-sizintisi'])
      expect(JSON.stringify(b)).not.toContain(gizli)
      expect(b[0]?.message).toContain('vakif-merkezi')
    }
    // Başka sayının parçası olan eşleşme sızıntı değildir.
    expect(incele(SAYFA('<h1>a</h1><script>{"x":138.4259712}</script>'), { konumlar })).toEqual([])
  })
})

describe('taranacak adresler', () => {
  it('yayındaki her dilde ana sayfa, sabit sayfalar, duyurular, sayfalar ve 404 sınaması', () => {
    const a = taranacakAdresler({ diller: ['tr', 'ar'], duyuruSlugleri: [{ slug: 'kis-kayitlari' }], sayfaSlugleri: [{ slug: 'yaz-okulu' }] })
    const adresler = a.map((x) => x.adres)
    expect(adresler).toContain('/tr')
    expect(adresler).toContain('/ar/vakfimiz')
    expect(adresler).toContain('/tr/kvkk')
    expect(adresler).toContain('/tr/duyurular/kis-kayitlari')
    expect(adresler).toContain('/ar/yaz-okulu')
    expect(a.find((x) => x.adres === '/tr/yok-boyle')?.beklenen).toBe(404)
    expect(adresler.every((x) => !x.startsWith('/en'))).toBe(true)
    expect(adresler.some((x) => x.includes('/api/harita'))).toBe(false)
  })
})

describe('site taraması (sahte ağ)', () => {
  const html = (govde: string, dil = 'tr') => SAYFA(govde, `lang="${dil}" dir="ltr"`)
  function ag(yanitlar: Record<string, { durum: number; govde?: string; konum?: string }>): { getir: Getir; istenen: string[] } {
    const istenen: string[] = []
    return {
      istenen,
      getir: async (adres) => {
        istenen.push(adres)
        const y = yanitlar[adres] ?? { durum: 404 }
        return { durum: y.durum, konum: y.konum ?? null, govde: y.govde ?? null }
      },
    }
  }

  it('sağlıklı site temiz; bağlantılar ve görseller tek kez istenir; /api/harita istenmez', async () => {
    const { getir, istenen } = ag({
      '/tr': { durum: 200, govde: html('<h1>a</h1><a href="/tr/programlar">p</a><a href="/api/harita/merkez">h</a><img src="/simge/logo?v=1">') },
      '/tr/programlar': { durum: 200, govde: html('<h1>b</h1><a href="/tr/programlar">kendisi</a>') },
      '/tr/yok-boyle': { durum: 404, govde: '<html lang="tr"></html>' },
      '/sitemap.xml': { durum: 200, govde: '<urlset></urlset>' },
      '/simge/logo?v=1': { durum: 200 },
    })
    const adresler = taranacakAdresler({ diller: ['tr'], duyuruSlugleri: [], sayfaSlugleri: [] }).filter((a) => ['/tr', '/tr/programlar', '/tr/yok-boyle'].includes(a.adres))
    const s = await siteyiTara({ adresler, konumlar: [], getir })
    expect(s.bulgular).toEqual([])
    expect(istenen.filter((a) => a === '/tr/programlar')).toHaveLength(1)
    expect(istenen).toContain('/simge/logo?v=1')
    expect(istenen.some((a) => a.includes('/api/harita'))).toBe(false)
    expect(s.istatistik.gorsel).toBe(1)
  })

  it('kırık bağlantı hata, eski adres (308) uyarı, kırık görsel hata; yönetim adresi kaynak sayfadan gelir', async () => {
    const { getir } = ag({
      '/tr': { durum: 200, govde: html('<h1>a</h1><a href="/tr/yok-sayfa">x</a><a href="/tr/eski">y</a><img src="/_next/image?url=a">') },
      '/tr/yok-boyle': { durum: 404 },
      '/sitemap.xml': { durum: 200, govde: '<urlset/>' },
      '/tr/yok-sayfa': { durum: 404 },
      '/tr/eski': { durum: 308, konum: '/tr/yeni' },
      '/_next/image?url=a': { durum: 404 },
    })
    const adresler = taranacakAdresler({ diller: ['tr'], duyuruSlugleri: [], sayfaSlugleri: [] }).filter((a) => ['/tr', '/tr/yok-boyle'].includes(a.adres))
    const s = await siteyiTara({ adresler, konumlar: [], getir, adminBul: (a) => (a === '/tr' ? '/admin/globals/appearance' : undefined) })
    expect(kodlar(s.bulgular).sort()).toEqual(['error:kirik-baglanti', 'error:kirik-gorsel', 'warning:eski-adres'])
    expect(s.bulgular.every((b) => b.adminUrl === '/admin/globals/appearance')).toBe(true)
  })

  it('ağ hatası tarama bulgusu olur, taramayı çökertmez; eksik site haritası hata', async () => {
    const getir: Getir = async (adres) => {
      if (adres === '/tr') throw new TypeError('fetch failed')
      return { durum: 200, konum: null, govde: '<html></html>' }
    }
    const adresler = taranacakAdresler({ diller: ['tr'], duyuruSlugleri: [], sayfaSlugleri: [] }).filter((a) => a.adres === '/tr')
    const s = await siteyiTara({ adresler, konumlar: [], getir })
    expect(kodlar(s.bulgular).sort()).toEqual(['error:sayfa-durumu', 'error:site-haritasi'])
    expect(s.bulgular.find((b) => b.check === 'sayfa-durumu')?.message).toContain('TypeError')
  })
})
