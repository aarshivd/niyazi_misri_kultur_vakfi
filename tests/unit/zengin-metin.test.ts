import { describe, expect, it } from 'vitest'
import { zenginMetinDonustur } from '@/lib/zengin-metin'

// docs/06 → "Herkese açık veri dönüştürücüleri": Lexical → izin listeli düğüm ağacı.
type Dugum = Record<string, unknown>

const metin = (text: string, format = 0): Dugum => ({ type: 'text', text, format, version: 1 })
const paragraf = (...children: Dugum[]): Dugum => ({ type: 'paragraph', children, version: 1 })
const kok = (...children: Dugum[]) => ({ root: { type: 'root', children, version: 1 } })
const baglanti = (fields: Dugum, ...children: Dugum[]): Dugum => ({ type: 'link', fields, children, version: 1 })
const listeOgesi = (...children: Dugum[]): Dugum => ({ type: 'listitem', children, version: 1 })
const liste = (listType: string, ...children: Dugum[]): Dugum => ({ type: 'list', listType, children, version: 1 })

const duz = (metni: string, kalin = false, italik = false) => ({ tur: 'metin', metin: metni, kalin, italik })

describe('zenginMetinDonustur · bloklar', () => {
  it('paragrafı metin düğümüne çevirir', () => {
    expect(zenginMetinDonustur(kok(paragraf(metin('Merhaba'))))).toEqual([{ tur: 'paragraf', cocuklar: [duz('Merhaba')] }])
  })

  it('başlık h2 ve h3 seviyesini korur; bilinmeyen etiket h2 olur', () => {
    const cikti = zenginMetinDonustur(
      kok(
        { type: 'heading', tag: 'h2', children: [metin('Bir')] },
        { type: 'heading', tag: 'h3', children: [metin('İki')] },
        { type: 'heading', tag: 'h1', children: [metin('Üç')] },
      ),
    )
    expect(cikti.map((b) => (b.tur === 'baslik' ? b.seviye : null))).toEqual([2, 3, 2])
  })

  it('madde işaretli ve numaralı listeyi ayırır', () => {
    const cikti = zenginMetinDonustur(
      kok(liste('bullet', listeOgesi(metin('a')), listeOgesi(metin('b'))), liste('number', listeOgesi(metin('c')))),
    )
    expect(cikti).toHaveLength(2)
    expect(cikti[0]).toMatchObject({ tur: 'liste', sirali: false })
    expect(cikti[1]).toMatchObject({ tur: 'liste', sirali: true })
    expect(cikti[0]?.tur === 'liste' && cikti[0].ogeler).toHaveLength(2)
  })

  it('boş paragraf, boşluktan ibaret başlık ve boş liste atılır', () => {
    const cikti = zenginMetinDonustur(
      kok(
        paragraf(),
        paragraf(metin('   ')),
        paragraf({ type: 'linebreak' }),
        { type: 'heading', tag: 'h2', children: [metin(' ')] },
        liste('bullet'),
        liste('bullet', listeOgesi(metin(''))),
        paragraf(metin('Kalan')),
      ),
    )
    expect(cikti).toEqual([{ tur: 'paragraf', cocuklar: [duz('Kalan')] }])
  })

  it('listede boş madde atılır, dolu madde kalır', () => {
    const cikti = zenginMetinDonustur(kok(liste('bullet', listeOgesi(metin('')), listeOgesi(metin('dolu')))))
    expect(cikti[0]?.tur === 'liste' && cikti[0].ogeler).toEqual([[duz('dolu')]])
  })

  it('iç içe liste düzleşir: ayrı liste bloğu çıkmaz, iç maddeler dış listede ayrı madde olur', () => {
    const cikti = zenginMetinDonustur(kok(liste('bullet', listeOgesi(metin('dış'), liste('bullet', listeOgesi(metin('iç')))))))
    expect(cikti).toHaveLength(1)
    const l = cikti[0]
    expect(l?.tur).toBe('liste')
    if (l?.tur !== 'liste') return
    expect(l.ogeler).toEqual([[duz('dış')], [duz('iç')]])
  })

  it('bilinmeyen blok atılır, içindeki bloklar korunur', () => {
    const cikti = zenginMetinDonustur(kok({ type: 'quote', children: [paragraf(metin('alıntı gövdesi'))] }))
    expect(cikti).toEqual([{ tur: 'paragraf', cocuklar: [duz('alıntı gövdesi')] }])
  })

  it('çocuksuz bilinmeyen blok tamamen atılır', () => {
    expect(zenginMetinDonustur(kok({ type: 'horizontalrule' }, { type: 'upload', value: 3 }))).toEqual([])
  })
})

describe('zenginMetinDonustur · satır içi', () => {
  it('kalın (1), italik (2), kalın+italik (3) ve biçimsiz metni ayırır', () => {
    const [p] = zenginMetinDonustur(kok(paragraf(metin('a', 0), metin('b', 1), metin('c', 2), metin('d', 3))))
    expect(p?.tur === 'paragraf' && p.cocuklar).toEqual([duz('a'), duz('b', true, false), duz('c', false, true), duz('d', true, true)])
  })

  it('format yoksa veya sayı değilse biçimsiz sayılır; diğer bitler (altı çizili vb.) kalın/italik yapmaz', () => {
    const [p] = zenginMetinDonustur(kok(paragraf({ type: 'text', text: 'x' }, { type: 'text', text: 'y', format: 'bold' }, metin('z', 8))))
    expect(p?.tur === 'paragraf' && p.cocuklar).toEqual([duz('x'), duz('y'), duz('z')])
  })

  it('satır sonu düğümü korunur', () => {
    const [p] = zenginMetinDonustur(kok(paragraf(metin('bir'), { type: 'linebreak' }, metin('iki'))))
    expect(p?.tur === 'paragraf' && p.cocuklar.map((c) => c.tur)).toEqual(['metin', 'satirSonu', 'metin'])
  })

  it('bilinmeyen satır içi düğüm atılır, çocukları korunur', () => {
    const [p] = zenginMetinDonustur(kok(paragraf({ type: 'mention', children: [metin('iç metin', 1)] }, { type: 'tab' })))
    expect(p?.tur === 'paragraf' && p.cocuklar).toEqual([duz('iç metin', true)])
  })

  it('metin alanı dizge değilse düğüm atılır', () => {
    const [p] = zenginMetinDonustur(kok(paragraf({ type: 'text', text: 42 }, metin('geçerli'))))
    expect(p?.tur === 'paragraf' && p.cocuklar).toEqual([duz('geçerli')])
  })
})

describe('zenginMetinDonustur · bağlantılar', () => {
  const bag = (fields: Dugum, ad = 'tıkla') => {
    const [p] = zenginMetinDonustur(kok(paragraf(baglanti(fields, metin(ad)))))
    return p?.tur === 'paragraf' ? p.cocuklar : []
  }

  it('https:// özel bağlantı kalır ve dış işaretlenir', () => {
    expect(bag({ linkType: 'custom', url: 'https://www.youtube.com/watch?v=abc' })).toEqual([
      { tur: 'baglanti', href: 'https://www.youtube.com/watch?v=abc', dis: true, cocuklar: [duz('tıkla')] },
    ])
  })

  it('"/" ile başlayan özel adres iç bağlantı olur (dış değil)', () => {
    expect(bag({ linkType: 'custom', url: '/programlar' })[0]).toMatchObject({ tur: 'baglanti', href: '/programlar', dis: false })
  })

  it('geçersiz karakterli adres bağlantı olmaz ama metni korunur', () => {
    expect(bag({ linkType: 'custom', url: 'https://ornek.com/a"b<c>' })).toEqual([duz('tıkla')])
  })

  it('boşluklu adres bağlantı olmaz ama metni korunur', () => {
    expect(bag({ linkType: 'custom', url: 'https://ornek.com/a b' })).toEqual([duz('tıkla')])
    expect(bag({ linkType: 'custom', url: ' https://ornek.com' })).toEqual([duz('tıkla')])
    expect(bag({ linkType: 'custom', url: 'https://ornek.com ' })).toEqual([duz('tıkla')])
  })

  it('javascript:, http:, mailto:, tel: ve // adresleri bağlantı olmaz', () => {
    for (const url of ['javascript:alert(1)', 'http://ornek.com', 'mailto:a@b.co', 'tel:+900000000000', '//ornek.com']) {
      expect(bag({ linkType: 'custom', url })[0]?.tur, url).toBe('metin')
    }
  })

  it('adresi boş, eksik veya dizge olmayan bağlantı düz metne düşer', () => {
    expect(bag({ linkType: 'custom', url: '' })).toEqual([duz('tıkla')])
    expect(bag({ linkType: 'custom' })).toEqual([duz('tıkla')])
    expect(bag({ linkType: 'custom', url: 5 })).toEqual([duz('tıkla')])
    const [p] = zenginMetinDonustur(kok(paragraf({ type: 'link', children: [metin('alanlar yok')] })))
    expect(p?.tur === 'paragraf' && p.cocuklar).toEqual([duz('alanlar yok')])
  })

  it('iç bağlantı: pages → /kısa-ad, announcements → /duyurular/kısa-ad', () => {
    expect(bag({ linkType: 'internal', doc: { relationTo: 'pages', value: { id: 1, slug: 'hakkinda' } } })[0]).toMatchObject({
      tur: 'baglanti',
      href: '/hakkinda',
      dis: false,
    })
    expect(bag({ linkType: 'internal', doc: { relationTo: 'announcements', value: { id: 2, slug: 'yeni-donem' } } })[0]).toMatchObject({
      tur: 'baglanti',
      href: '/duyurular/yeni-donem',
      dis: false,
    })
  })

  it('populate edilmemiş (yalnızca kimlik) iç bağlantı düz metne düşer', () => {
    expect(bag({ linkType: 'internal', doc: { relationTo: 'pages', value: 12 } })).toEqual([duz('tıkla')])
    expect(bag({ linkType: 'internal', doc: { relationTo: 'pages', value: { id: 12 } } })).toEqual([duz('tıkla')])
    expect(bag({ linkType: 'internal', doc: { relationTo: 'pages', value: { slug: '' } } })).toEqual([duz('tıkla')])
  })

  it('izin listesinde olmayan koleksiyona iç bağlantı düz metne düşer; geçersiz kısa ad bağlantı olmaz', () => {
    expect(bag({ linkType: 'internal', doc: { relationTo: 'madrasas', value: { slug: 'merkez' } } })).toEqual([duz('tıkla')])
    expect(bag({ linkType: 'internal', doc: { relationTo: 'pages', value: { slug: 'çok güzel' } } })).toEqual([duz('tıkla')])
    expect(bag({ linkType: 'internal' })).toEqual([duz('tıkla')])
  })

  it('autolink düğümü de aynı kurallarla işlenir', () => {
    const [p] = zenginMetinDonustur(
      kok(paragraf({ type: 'autolink', fields: { linkType: 'custom', url: 'https://ornek.com' }, children: [metin('ornek.com')] })),
    )
    expect(p?.tur === 'paragraf' && p.cocuklar[0]).toMatchObject({ tur: 'baglanti', dis: true })
  })

  it('bağlantı içindeki kalın metin biçimini korur', () => {
    const [p] = zenginMetinDonustur(kok(paragraf(baglanti({ linkType: 'custom', url: 'https://ornek.com' }, metin('kalın', 1)))))
    const b = p?.tur === 'paragraf' ? p.cocuklar[0] : null
    expect(b?.tur === 'baglanti' && b.cocuklar).toEqual([duz('kalın', true)])
  })
})

describe('zenginMetinDonustur · geçersiz girdi', () => {
  it('null, undefined, dizge, sayı, dizi ve Lexical olmayan nesne boş dizi verir', () => {
    const girdiler: unknown[] = [null, undefined, '', 'düz metin', 42, true, [], {}, { root: null }, { root: {} }, { root: { children: 'x' } }, { text: 'a' }]
    for (const girdi of girdiler) {
      expect(zenginMetinDonustur(girdi), JSON.stringify(girdi)).toEqual([])
    }
  })

  it('kökte çocuk yoksa boş dizi verir', () => {
    expect(zenginMetinDonustur(kok())).toEqual([])
  })
})

describe('zenginMetinDonustur · bozuk düğümler', () => {
  it('dizideki null ve ilkel öğeler çökertmez, atılır', () => {
    const bozuk = { root: { children: [null, 7, 'x', paragraf(metin('kalır'), null as unknown as Dugum)] } }
    expect(zenginMetinDonustur(bozuk)).toEqual([{ tur: 'paragraf', cocuklar: [{ tur: 'metin', metin: 'kalır', kalin: false, italik: false }] }])
  })

  it('listedeki null öğe atılır', () => {
    const sonuc = zenginMetinDonustur(kok(liste('bullet', null as unknown as Dugum, listeOgesi(metin('a')))))
    expect(sonuc).toEqual([{ tur: 'liste', sirali: false, ogeler: [[{ tur: 'metin', metin: 'a', kalin: false, italik: false }]] }])
  })
})
