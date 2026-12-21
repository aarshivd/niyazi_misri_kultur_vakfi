// Görsel kontrolleri (docs/12 → "Kontroller"): `alt-metin`, `dusuk-cozunurluk`, `okunurluk`, `eksik-gorsel`.
import { anaGosterimOkunurlugu, parlaklikOku, sayfaBasligiOkunurlugu, type OrtuTemasi } from '../../denetim/okunurluk'
import { SAYI_SINIRLARI } from '../../icerik-sinirlari'
import { DIL_ADLARI } from '../../dil-kodlari'
import { bulgu } from '../meta'
import type { Kontrol, SiteBulgusu } from '../tipler'
import { dizi, duzeltAdresi, kayitAdi, kayitAdresi, kimlik, metin, nesne, tekilAdresi, turkce, yalnizYoneticiMi } from '../yardimci'

export const altMetin: Kontrol = {
  kimlik: 'alt-metin',
  calistir: (v) => {
    const sonuc: SiteBulgusu[] = []
    for (const m of v.medya) {
      if (m.decorative === true) continue
      const alt = nesne(m.alt)
      const eksik = v.yayindakiDiller.filter((dil) => !metin(alt[dil]))
      if (eksik.length === 0) continue
      sonuc.push(
        bulgu('alt-metin', {
          mesaj: `"${String(m.filename ?? `#${String(m.id)}`)}" görselinin alt metni şu dillerde boş: ${eksik.map((d) => DIL_ADLARI[d] ?? d).join(', ')}.`,
          duzelt: kayitAdresi('media', m.id as string | number, 'alt'),
        }),
      )
    }
    return sonuc
  },
}

export const dusukCozunurluk: Kontrol = {
  kimlik: 'dusuk-cozunurluk',
  calistir: (v) =>
    v.motorBulgulari
      .filter((b) => b.kod === 'gorsel-kucuk' || b.kod === 'gorsel-onerilen-alti')
      .map((b) =>
        bulgu('dusuk-cozunurluk', {
          mesaj: `"${b.baslik}": ${b.mesaj}`,
          duzelt: duzeltAdresi(b.koleksiyon, b.id, b.alan),
          ...(yalnizYoneticiMi(b.koleksiyon) ? { yalnizYonetici: true } : {}),
        }),
      ),
}

const TEMALAR: readonly OrtuTemasi[] = ['zumrut', 'lacivert', 'komur']
const SAYFA_BASLIKLARI: [string, string][] = [
  ['aboutHero', 'Vakfımız sayfa başlığı'],
  ['programsHero', 'Programlar sayfa başlığı'],
  ['madrasasHero', 'Medreseler sayfa başlığı'],
  ['registrationHero', 'Kayıt ve İletişim sayfa başlığı'],
]

export const okunurluk: Kontrol = {
  kimlik: 'okunurluk',
  calistir: (v) => {
    const g = v.gorunum
    if (!g) return []
    const sonuc: SiteBulgusu[] = []
    const tema: OrtuTemasi = TEMALAR.includes(g.theme as OrtuTemasi) ? (g.theme as OrtuTemasi) : 'zumrut'
    const parlaklik = (deger: unknown) => {
      const id = kimlik(deger)
      const medya = id ? v.medya.find((m) => String(m.id) === id) : undefined
      return parlaklikOku(medya?.luminance)
    }
    const hero = nesne(g.hero)
    const ortu = typeof hero.overlay === 'number' ? hero.overlay : SAYI_SINIRLARI['appearance.hero.overlay'].onerilen
    const ana = anaGosterimOkunurlugu(parlaklik(hero.image), ortu, tema)
    if (ana && ana.seviye !== 'tamam') {
      sonuc.push(
        bulgu('okunurluk', {
          mesaj: `Ana gösterim başlığı görselin üstünde zor okunabilir (tahmini kontrast ${ana.kontrast.toFixed(1).replace('.', ',')}:1).${ana.onerilenOrtu !== null ? ` Önerilen örtü koyuluğu: ${ana.onerilenOrtu}.` : ''}`,
          seviye: ana.seviye === 'engel' ? 'error' : 'warning',
          duzelt: tekilAdresi('appearance', 'hero.overlay'),
          yalnizYonetici: true,
        }),
      )
    }
    const yuvalar = nesne(g.pageImages)
    for (const [ad, etiket] of SAYFA_BASLIKLARI) {
      const s = sayfaBasligiOkunurlugu(parlaklik(nesne(yuvalar[ad]).image), tema)
      if (s && s.seviye !== 'tamam') {
        sonuc.push(
          bulgu('okunurluk', {
            mesaj: `${etiket}: başlık görselin üstünde zor okunabilir (tahmini kontrast ${s.kontrast.toFixed(1).replace('.', ',')}:1).`,
            seviye: 'warning',
            duzelt: tekilAdresi('appearance', `pageImages.${ad}.image`),
            yalnizYonetici: true,
          }),
        )
      }
    }
    return sonuc
  },
}

const GORUNUM_YUVALARI: [string, string][] = [
  ['logo', 'Logo'],
  ['hero.image', 'Ana gösterim görseli'],
  ['pageImages.aboutHero.image', 'Vakfımız sayfa başlığı görseli'],
  ['pageImages.programsHero.image', 'Programlar sayfa başlığı görseli'],
  ['pageImages.madrasasHero.image', 'Medreseler sayfa başlığı görseli'],
  ['pageImages.registrationHero.image', 'Kayıt ve İletişim sayfa başlığı görseli'],
  ['pageImages.risaleImage.image', 'Risale-i Nur görseli'],
  ['pageImages.homeLessonsImage.image', 'Ana sayfa ders bölümü zemini'],
  ['pageImages.filmImage.image', 'Tanıtım filmi kartı görseli'],
  ['pageImages.bandImage.image', 'Geniş bant görseli'],
  ['pageImages.registrationCtaImage.image', 'Kayıt çağrı kutusu görseli'],
]

function yoldanOku(kok: unknown, yol: string): unknown {
  let d: unknown = kok
  for (const parca of yol.split('.')) d = d && typeof d === 'object' ? (d as Record<string, unknown>)[parca] : undefined
  return d
}

export const eksikGorsel: Kontrol = {
  kimlik: 'eksik-gorsel',
  calistir: (v) => {
    const sonuc: SiteBulgusu[] = []
    if (v.gorunum) {
      for (const [yol, ad] of GORUNUM_YUVALARI) {
        if (!kimlik(yoldanOku(v.gorunum, yol))) {
          sonuc.push(
            bulgu('eksik-gorsel', {
              mesaj: `Görünüm ve düzen: "${ad}" boş; tasarımdaki yedek görsel çiziliyor.`,
              duzelt: tekilAdresi('appearance', yol),
              yalnizYonetici: true,
            }),
          )
        }
      }
    }
    for (const m of v.medreseler) {
      if (dizi(m.photos).filter((f) => kimlik(f)).length === 0) {
        sonuc.push(bulgu('eksik-gorsel', { mesaj: `"${kayitAdi(m)}" medresesinde fotoğraf yok; yedek zemin çiziliyor.`, duzelt: kayitAdresi('madrasas', m.id as string | number, 'photos') }))
      }
    }
    for (const s of v.sayfalar) {
      dizi(s.layout).forEach((blok, i) => {
        const b = nesne(blok)
        if (b.blockType === 'imageText' && !kimlik(b.image)) {
          sonuc.push(bulgu('eksik-gorsel', { mesaj: `"${turkce(s.title) ?? String(s.slug)}" sayfasındaki "görsel ve metin" bloğunun görseli boş.`, duzelt: kayitAdresi('pages', s.id as string | number, `layout.${i}.image`) }))
        }
      })
    }
    return sonuc
  },
}

export const GORSEL_KONTROLLERI: Kontrol[] = [altMetin, dusukCozunurluk, okunurluk, eksikGorsel]
