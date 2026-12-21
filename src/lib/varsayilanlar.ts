// Görünüm ve düzen varsayılanları (docs/06 → `appearance`; docs/12 → "Görünüm ve düzen"). seed/gorunum.json ile AYNI tutulur
// (birim testi eşitliği denetler): "Varsayılana dön" bunu taslak olarak yazar, bozuk veride DTO bu değerlere düşer.
// Görseller medya dosya adıdır; paket görsellerinin kopyası public/varsayilan/ altındadır (`varsayilanGorselYolu`).
import type { Bolum } from './ana-sayfa-bolumleri'

export type YuvaKonumu = 'tasarim' | 'odak'
export type Yuva = { image: string; position: YuvaKonumu }
export type Tema = 'zumrut' | 'lacivert' | 'komur'
export type GosterimTonu = 'gunbatimi' | 'mavisaat'
export type AltBilgiSatiri = { href: string; label?: string }

export type Gorunum = {
  logo: string
  showBrandText: boolean
  appIcon: string
  shareImage: string
  theme: Tema
  heroTone: GosterimTonu
  hero: { image: string; position: YuvaKonumu; overlay: number }
  pageImages: {
    aboutHero: Yuva
    programsHero: Yuva
    madrasasHero: Yuva
    registrationHero: Yuva
    risaleImage: Yuva
    homeLessonsImage: Yuva
    filmImage: Yuva
    bandImage: Yuva
    registrationCtaImage: Yuva
  }
  homeSections: { section: Bolum; visible: boolean }[]
  footerLinks: { about: AltBilgiSatiri[]; programs: AltBilgiSatiri[] }
  translationStatus: { tr: 'tamam' }
}

export const GORUNUM_VARSAYILANI: Gorunum = {
  logo: 'amblem.svg',
  showBrandText: true,
  appIcon: 'uygulama-simgesi-512.png',
  shareImage: 'paylasim-1200x630.png',
  theme: 'zumrut',
  heroTone: 'gunbatimi',
  hero: {
    image: 'hero-malatya.webp',
    position: 'tasarim',
    overlay: 60
  },
  pageImages: {
    aboutHero: {
      image: 'hero-mavi.webp',
      position: 'tasarim'
    },
    programsHero: {
      image: 'hero-mavi.webp',
      position: 'tasarim'
    },
    madrasasHero: {
      image: 'hero-malatya.webp',
      position: 'tasarim'
    },
    registrationHero: {
      image: 'hero-malatya.webp',
      position: 'tasarim'
    },
    risaleImage: {
      image: 'kutuphane.webp',
      position: 'tasarim'
    },
    homeLessonsImage: {
      image: 'hero-mavi.webp',
      position: 'tasarim'
    },
    filmImage: {
      image: 'film.webp',
      position: 'tasarim'
    },
    bandImage: {
      image: 'gunbatimi.webp',
      position: 'tasarim'
    },
    registrationCtaImage: {
      image: 'medrese.webp',
      position: 'tasarim'
    }
  },
  homeSections: [
    {
      section: 'risale',
      visible: true
    },
    {
      section: 'kayit',
      visible: true
    },
    {
      section: 'dersler',
      visible: true
    },
    {
      section: 'hizmetler',
      visible: true
    },
    {
      section: 'medreseler',
      visible: true
    },
    {
      section: 'akis',
      visible: true
    },
    {
      section: 'vecize',
      visible: true
    }
  ],
  footerLinks: {
    about: [
      {
        href: '/vakfimiz#tarihce'
      },
      {
        href: '/vakfimiz#neler'
      },
      {
        href: '/vakfimiz#yonetim'
      },
      {
        href: '/risale-i-nur'
      },
      {
        href: '/duyurular'
      }
    ],
    programs: [
      {
        href: '/programlar'
      },
      {
        href: '/programlar?tur=kuran'
      },
      {
        href: '/programlar?tur=genclik'
      },
      {
        href: '/medreseler'
      },
      {
        href: '/kayit-ve-iletisim'
      }
    ]
  },
  translationStatus: {
    tr: 'tamam'
  }
}

export function varsayilanGorselYolu(dosya: string): string {
  return `/varsayilan/${dosya}`
}
