// Görünüm ve düzen kuralları (docs/12 → "Ana gösterim", "Tema ve ton", "Sayfa görselleri"). Bölüm sırası kuralları `ana-sayfa-bolumleri.ts`'tedir (eşzamanlı);
// burada medya parlaklığına bağlı okunurluk tahmini (asenkron: çözümleyici medyayı okur) ve bilgi iletileri durur. Çözümleyici yoksa okunurluk atlanır.
import { bolumKurallari } from '../../ana-sayfa-bolumleri'
import { SAYI_SINIRLARI } from '../../icerik-sinirlari'
import { anaGosterimOkunurlugu, sayfaBasligiOkunurlugu, type OrtuTemasi } from '../okunurluk'
import type { AsenkronKayitKurali, Belge, Bulgu, KayitKurali } from '../tipler'
import { nesne } from './ortak'

/** `sayfaBasligi` görsel kuralını kullanan yuvalar (başlığın üstünde beyaz metin durur). */
export const SAYFA_BASLIGI_YUVALARI = [
  { ad: 'aboutHero', etiket: 'Vakfımız sayfa başlığı' },
  { ad: 'programsHero', etiket: 'Programlar sayfa başlığı' },
  { ad: 'madrasasHero', etiket: 'Medreseler sayfa başlığı' },
  { ad: 'registrationHero', etiket: 'Kayıt ve İletişim sayfa başlığı' },
] as const

const TEMALAR: readonly OrtuTemasi[] = ['zumrut', 'lacivert', 'komur']

function kimlik(deger: unknown): string | undefined {
  if (deger === null || deger === undefined || deger === '') return undefined
  if (typeof deger === 'object') {
    const id = (deger as { id?: string | number }).id
    return id === undefined ? undefined : String(id)
  }
  return String(deger as string | number)
}

function tema(veri: Belge): OrtuTemasi {
  return TEMALAR.includes(veri.theme as OrtuTemasi) ? (veri.theme as OrtuTemasi) : 'zumrut'
}

const yuzde = (oran: number): string => oran.toFixed(1).replace('.', ',')

// Eşzamanlı kısım: bölüm sırası + bilgi iletileri (Mavi saat tonu, konumun odağa ayarlanması).
export const gorunumKurallari: KayitKurali = (veri, baglam) => {
  const bulgular: Bulgu[] = [...bolumKurallari(veri.homeSections)]
  const yayindaki = baglam.yayindaki
  if (veri.heroTone === 'mavisaat' && yayindaki?.heroTone !== 'mavisaat') {
    bulgular.push({
      seviye: 'bilgi',
      kod: 'ton-mavi-saat',
      mesaj: 'Mavi saat tonu seçili: söz kartı koyu camla çizilir.',
      oneri: 'Bu ton, mavi saatte çekilmiş bir ana gösterim fotoğrafıyla en iyi görünür; önizlemede kontrol edin.',
      alan: 'heroTone',
    })
  }
  const yuvalar: { yol: string; etiket: string; grup: Belge; eski: Belge }[] = [
    { yol: 'hero', etiket: 'Ana gösterim', grup: nesne(veri.hero), eski: nesne(yayindaki?.hero) },
    ...Object.entries(nesne(veri.pageImages)).map(([ad, grup]) => ({
      yol: `pageImages.${ad}`,
      etiket: SAYFA_BASLIGI_YUVALARI.find((y) => y.ad === ad)?.etiket ?? ad,
      grup: nesne(grup),
      eski: nesne(nesne(yayindaki?.pageImages)[ad]),
    })),
  ]
  for (const y of yuvalar) {
    if (y.grup.position === 'odak' && y.eski.position !== 'odak') {
      bulgular.push({
        seviye: 'bilgi',
        kod: 'konum-odaga-ayarlandi',
        mesaj: `${y.etiket}: görsel konumu görselin odak noktasına ayarlandı.`,
        oneri: "Odak noktasını Medya'dan değiştirebilirsiniz.",
        alan: `${y.yol}.position`,
      })
    }
  }
  return bulgular
}

// Asenkron kısım: okunurluk tahmini (docs/12 → "Okunurluk tahmini"). 4,5:1 altı uyarı; 3:1 altı engel — yalnızca görsel, örtü veya tema yayındakine göre
// değiştiyse (yayındaki bir ayar yayını sonradan durdurmaz). Sayfa başlıklarında yalnızca uyarı.
export const gorunumOkunurlukKurallari: AsenkronKayitKurali = async (veri, baglam) => {
  const medya = baglam.cozucu?.medya
  if (!medya) return []
  const bulgular: Bulgu[] = []
  const yayindaki = baglam.yayindaki
  const temaDegisti = (yayindaki?.theme ?? 'zumrut') !== tema(veri)

  const hero = nesne(veri.hero)
  const heroId = kimlik(hero.image)
  if (heroId) {
    const bilgi = await medya(heroId).catch(() => null)
    const ortu = typeof hero.overlay === 'number' ? hero.overlay : SAYI_SINIRLARI['appearance.hero.overlay'].onerilen
    const sonuc = anaGosterimOkunurlugu(bilgi?.luminance, ortu, tema(veri))
    if (sonuc && sonuc.seviye !== 'tamam') {
      const eski = nesne(yayindaki?.hero)
      const degisti = kimlik(eski.image) !== heroId || eski.overlay !== hero.overlay || temaDegisti
      const oneri =
        sonuc.onerilenOrtu !== null
          ? `Örtü koyuluğunu en az ${sonuc.onerilenOrtu} yapın veya daha koyu bir görsel seçin.`
          : 'Örtü koyuluğu en yüksek değerde bile yetmiyor; daha koyu bir görsel seçin.'
      const kisim = `Ana gösterim: başlık bu görselin üstünde zor okunabilir (tahmini kontrast ${yuzde(sonuc.kontrast)}:1).`
      const engelli = sonuc.seviye === 'engel' && degisti
      bulgular.push({
        seviye: engelli ? 'engel' : 'uyari',
        kod: sonuc.seviye === 'engel' ? 'okunurluk-cok-dusuk' : 'okunurluk-dusuk',
        // "Yayınlanamaz" yalnızca gerçekten engel olduğunda yazılır (yayındaki ayar başka bir değişikliği engellemez).
        mesaj: engelli ? `${kisim} Bu hâliyle yayınlanamaz.` : kisim,
        oneri: `${oneri} Bu bir tahmindir; son karar önizlemededir.`,
        alan: 'hero.overlay',
      })
    }
  }

  for (const yuva of SAYFA_BASLIGI_YUVALARI) {
    const grup = nesne(nesne(veri.pageImages)[yuva.ad])
    const id = kimlik(grup.image)
    if (!id) continue
    const bilgi = await medya(id).catch(() => null)
    const sonuc = sayfaBasligiOkunurlugu(bilgi?.luminance, tema(veri))
    if (sonuc && sonuc.seviye !== 'tamam') {
      bulgular.push({
        seviye: 'uyari',
        kod: 'okunurluk-sayfa-basligi',
        mesaj: `${yuva.etiket}: başlık bu görselin üstünde zor okunabilir (tahmini kontrast ${yuzde(sonuc.kontrast)}:1).`,
        oneri: 'Daha koyu bir görsel seçin. Bu bir tahmindir; son karar önizlemededir.',
        alan: `pageImages.${yuva.ad}.image`,
      })
    }
  }
  return bulgular
}
