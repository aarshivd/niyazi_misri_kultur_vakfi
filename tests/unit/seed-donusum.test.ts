import { describe, expect, it } from 'vitest'
import {
  anahtarlariCoz,
  derinBirlestir,
  dilineBol,
  idleriKopyala,
  markdownCevir,
  seedAnahtarlariniAyikla,
  veridekiDiller,
  yerelMi,
} from '@/seed/donusum'

describe('yerelMi / veridekiDiller', () => {
  it('yalnızca dil kodu anahtarlı nesneler yereldir', () => {
    expect(yerelMi({ tr: 'a', ar: 'b' })).toBe(true)
    expect(yerelMi({ tr: 'a', baska: 'b' })).toBe(false)
    expect(yerelMi({})).toBe(false)
    expect(yerelMi('tr')).toBe(false)
    expect(yerelMi(['tr'])).toBe(false)
  })

  it('doğru/yanlış değerli dil anahtarlı grup (yayındaki diller) yerel değildir', () => {
    expect(yerelMi({ en: true, ar: false, ku: true, zza: true })).toBe(false)
    expect([...veridekiDiller({ languages: { en: true, ar: true }, legal: { kvkk: { tr: 'a' } } })]).toEqual(['tr'])
  })

  it('kullanılan dilleri toplar', () => {
    const veri = { name: { tr: 'a', ar: 'b' }, services: [{ name: { tr: 'x', ku: 'y' } }], lat: 38 }
    expect([...veridekiDiller(veri)].sort()).toEqual(['ar', 'ku', 'tr'])
  })
})

describe('dilineBol', () => {
  const veri = {
    slug: 'merkez',
    name: { tr: 'Merkez', ar: 'مقر' },
    translationStatus: { tr: 'tamam', ar: 'taslak' },
    about: { tr: 'Tanıtım' },
    services: [{ name: { tr: 'Ders', ar: 'درس' }, time: { tr: 'Salı' } }],
    location: { lat: 38.4, lng: 38.3 },
  }

  it('Türkçe yazımda yerel alanları tr değerine indirger, yerel olmayanları korur', () => {
    expect(dilineBol(veri, 'tr')).toEqual({
      slug: 'merkez',
      name: 'Merkez',
      translationStatus: 'tamam',
      about: 'Tanıtım',
      services: [{ name: 'Ders', time: 'Salı' }],
      location: { lat: 38.4, lng: 38.3 },
    })
  })

  it('başka dilde yalnızca o dilin değerini yazar; olmayan dil alanı çıkarılır (Türkçeye düşer)', () => {
    expect(dilineBol(veri, 'ar')).toEqual({
      slug: 'merkez',
      name: 'مقر',
      translationStatus: 'taslak',
      services: [{ name: 'درس' }],
      location: { lat: 38.4, lng: 38.3 },
    })
  })
})

describe('idleriKopyala', () => {
  it('satır kimliklerini sırayla ve iç içe kopyalar', () => {
    const hedef = { services: [{ name: 'a', alt: [{ x: 1 }] }, { name: 'b' }] }
    idleriKopyala(hedef, { services: [{ id: 'r1', alt: [{ id: 'k1' }] }, { id: 'r2' }] })
    expect(hedef).toEqual({ services: [{ id: 'r1', name: 'a', alt: [{ id: 'k1', x: 1 }] }, { id: 'r2', name: 'b' }] })
  })

  it('kaynakta olmayan satıra dokunmaz', () => {
    const hedef = { s: [{ a: 1 }, { a: 2 }] }
    idleriKopyala(hedef, { s: [{ id: 'r1' }] })
    expect(hedef).toEqual({ s: [{ id: 'r1', a: 1 }, { a: 2 }] })
  })
})

describe('seedAnahtarlariniAyikla', () => {
  it('şemada olmayan seed anahtarlarını siler', () => {
    expect(seedAnahtarlariniAyikla({ dosya: 'a.webp', klasor: 'logo', kullanim: 'x', _not: 'y', alt: { tr: 'z' } })).toEqual({ alt: { tr: 'z' } })
  })
})

describe('anahtarlariCoz', () => {
  const c = {
    medya: (d: string) => `m:${d}`,
    medrese: (s: string) => `d:${s}`,
    program: (k: string) => `p:${k}`,
    iletisim: (k: string) => `i:${k}`,
  }

  it('medya, medrese, program ve iletişim anahtarlarını çözer (iç içe, diziler dahil)', () => {
    const cozulmus = anahtarlariCoz(
      {
        photos: ['a.webp', 'b.webp'],
        madrasa: 'merkez',
        headquarters: 'merkez',
        program: 'kuran',
        programs: ['kuran', 'lise'],
        defaultContact: 'kuran-merkez',
        hero: { image: 'h.webp', position: 'tasarim' },
        layout: [{ blockType: 'cards', items: [{ image: 'k.webp', title: { tr: 'Başlık' } }] }],
      },
      c,
    )
    expect(cozulmus).toEqual({
      photos: ['m:a.webp', 'm:b.webp'],
      madrasa: 'd:merkez',
      headquarters: 'd:merkez',
      program: 'p:kuran',
      programs: ['p:kuran', 'p:lise'],
      defaultContact: 'i:kuran-merkez',
      hero: { image: 'm:h.webp', position: 'tasarim' },
      layout: [{ blockType: 'cards', items: [{ image: 'm:k.webp', title: { tr: 'Başlık' } }] }],
    })
  })

  it('boş değerler null olur', () => {
    expect(anahtarlariCoz({ coverImage: null, program: null, photo: '' }, c)).toEqual({ coverImage: null, program: null, photo: null })
  })

  it('çözülemeyen anahtar hata verir', () => {
    const kirik = { ...c, medya: () => { throw new Error('Medya bulunamadı: x.webp') } }
    expect(() => anahtarlariCoz({ image: 'x.webp' }, kirik)).toThrow('Medya bulunamadı')
  })
})

describe('markdownCevir', () => {
  const cevir = async (md: string) => ({ root: md })

  it('…Markdown anahtarını son eksiz alana yazar (yerel ve düz)', async () => {
    expect(await markdownCevir({ contentMarkdown: { tr: '# a', ar: 'b' }, baslik: { tr: 'x' } }, cevir)).toEqual({
      content: { tr: { root: '# a' }, ar: { root: 'b' } },
      baslik: { tr: 'x' },
    })
    expect(await markdownCevir({ whatIsMarkdown: 'düz' }, cevir)).toEqual({ whatIs: { root: 'düz' } })
  })

  it('iç içe grup ve blok içinde de çalışır', async () => {
    const sonuc = await markdownCevir(
      { legal: { kvkkMarkdown: { tr: 'k' } }, layout: [{ blockType: 'richText', contentMarkdown: { tr: 'm' } }] },
      cevir,
    )
    expect(sonuc).toEqual({
      legal: { kvkk: { tr: { root: 'k' } } },
      layout: [{ blockType: 'richText', content: { tr: { root: 'm' } } }],
    })
  })
})

describe('derinBirlestir', () => {
  it('üst nesne kazanır; yerel alan ve diziler bütün olarak değişir', () => {
    expect(
      derinBirlestir(
        { social: { youtube: '', x: '' }, whatsappChannel: '', metin: { tr: 'a', ar: 'b' }, liste: [1, 2] },
        { social: { youtube: 'https://y' }, whatsappChannel: 'https://w', metin: { tr: 'c' }, liste: [3] },
      ),
    ).toEqual({ social: { youtube: 'https://y', x: '' }, whatsappChannel: 'https://w', metin: { tr: 'c' }, liste: [3] })
  })
})
