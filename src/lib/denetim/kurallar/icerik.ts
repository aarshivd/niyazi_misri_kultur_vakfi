// İçerik koleksiyonlarının kayıt kuralları (docs/12 → "Korumalar"). Uzunluk, satır sayısı, görsel, ilişki, adres ve içerik kuralı ifadeleri
// ortak motorda (`motor.ts`) denetlenir; burada yalnızca kayda özgü biçim, tutarlılık ve bilgi kuralları vardır. Hepsi saf işlevdir.
import { arayuzMetniDogrula } from '../../arayuz-dogrulama'
import { varsayilanMetin } from '../../arayuz-varsayilanlari'
import { DIL_ADLARI } from '../../dil-kodlari'
import { gunKismi } from '../../tarih'
import type { Bulgu, KayitKurali } from '../tipler'
import { adresDegisiyor, anGecmisMi, dizi, gunGecmisMi, izgaraUyarisi, metin, nesne } from './ortak'

const bulgu = (seviye: Bulgu['seviye'], kod: string, mesaj: string, alan?: string, oneri?: string): Bulgu => ({
  seviye,
  kod,
  mesaj,
  ...(oneri ? { oneri } : {}),
  ...(alan ? { alan } : {}),
})

export const duyuruKurallari: KayitKurali = (veri, baglam) => {
  const bulgular: Bulgu[] = [
    ...adresDegisiyor(veri, baglam),
    bulgu('bilgi', 'son-dort', 'Yayınlanınca ana sayfada ve Duyurular listesinde en yeni dört duyuru arasında görünür.', 'title'),
  ]
  if (veri.pinned === true) {
    bulgular.push(
      bulgu('bilgi', 'sabitli', 'Bu duyuru sabitlenmiş: listenin başında ve ana sayfada öne çıkar. Başka bir sabitlenmiş duyuru varsa yalnızca en yenisi gösterilir.', 'pinned'),
    )
  }
  if (anGecmisMi(nesne(veri.summary).deadline, baglam.simdi)) {
    bulgular.push(bulgu('uyari', 'son-basvuru-gecmis', 'Özet kutusundaki son başvuru tarihi geçmişte kalmış.', 'summary.deadline', 'Tarihi güncelleyin veya boş bırakın.'))
  }
  return bulgular
}

export const dersKurallari: KayitKurali = (veri, baglam) => {
  const bulgular = adresDegisiyor(veri, baglam)
  const baslangic = metin(veri.startDate)
  const bitis = metin(veri.endDate)
  if (veri.period === 'donemlik' && baslangic && bitis && gunKismi(bitis) < gunKismi(baslangic)) {
    bulgular.push(bulgu('engel', 'bitis-baslangictan-once', 'Dönemlik dersin bitiş tarihi başlangıç tarihinden önce olamaz.', 'endDate', 'Bitiş tarihini başlangıçtan sonraya alın.'))
  }
  dizi(veri.exceptions).forEach((satir, i) => {
    const s = nesne(satir)
    if (s.status === 'moved' && !metin(s.newDate)) {
      bulgular.push(bulgu('engel', 'tasinan-yeni-tarih', 'Taşınan derste yeni tarih seçilmeli.', `exceptions.${i}.newDate`))
    }
  })
  return bulgular
}

export const takvimNotuKurallari: KayitKurali = (veri, baglam) =>
  gunGecmisMi(veri.date, baglam.simdi) ? [bulgu('uyari', 'tarih-gecmis', 'Notun tarihi geçmişte kalmış; takvimde artık görünmeyebilir.', 'date')] : []

export const medreseKurallari: KayitKurali = (veri, baglam) => adresDegisiyor(veri, baglam)

export const kayitProgramiKurallari: KayitKurali = (veri, baglam) => {
  if (veri.status !== 'open') return []
  const bulgular: Bulgu[] = []
  if (!metin(veri.deadline)) {
    bulgular.push(bulgu('engel', 'acik-program-tarihsiz', 'Açık programın son başvuru tarihi yazılmalı.', 'deadline', 'Tarih seçin veya programı kapalı yapın.'))
  } else if (anGecmisMi(veri.deadline, baglam.simdi)) {
    bulgular.push(
      bulgu('uyari', 'son-basvuru-gecmis', 'Program açık görünüyor ama son başvuru tarihi geçmiş; sitede "Kayıtlar kapandı" gösterilir.', 'deadline', 'Tarihi uzatın veya programı kapatın.'),
    )
  }
  const iletisim = veri.defaultContact
  if (iletisim === undefined || iletisim === null || iletisim === '') {
    bulgular.push(bulgu('engel', 'acik-program-iletisimsiz', 'Açık program için varsayılan iletişim noktası seçilmeli.', 'defaultContact'))
  }
  return bulgular
}

// Hazır mesaj şablonu yalnızca {program} ve {bolge} yer tutucularını içerebilir.
export function mesajSablonuHatalari(sablon: string): string[] {
  const hatalar: string[] = []
  const tanimlar = [...sablon.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1] ?? '')
  for (const ad of new Set(tanimlar)) {
    if (ad !== 'program' && ad !== 'bolge') hatalar.push(`Hazır mesajda "{${ad}}" yer tutucusu kullanılamaz; yalnızca {program} ve {bolge} yazılabilir.`)
  }
  const kalan = sablon.replace(/\{[^{}]*\}/g, '')
  if (/[{}]/.test(kalan)) hatalar.push('Hazır mesajda kapanmamış veya fazla süslü parantez var.')
  return hatalar
}

export const iletisimNoktasiKurallari: KayitKurali = (veri) => {
  const sablon = veri.messageTemplate
  if (typeof sablon !== 'string') return []
  return mesajSablonuHatalari(sablon).map((mesaj) => bulgu('engel', 'mesaj-sablonu', mesaj, 'messageTemplate'))
}

export const eserKurallari: KayitKurali = () => []

export const gununSozuKurallari: KayitKurali = (veri) =>
  (veri.kind === 'ayet' || veri.kind === 'hadis') && !metin(veri.arabicText)
    ? [bulgu('engel', 'arapca-metin-yok', 'Ayet ve hadiste Arapça metin yazılmalı.', 'arabicText')]
    : []

export const yonetimKuruluKurallari: KayitKurali = () => []

// Arayüz metinleri (docs/12 → "Arayüz metinleri"): her dilin yeni metni o dildeki öntanımlıyla karşılaştırılır — biçim, yer tutucu, etiket, ayraç, uzunluk, boşluk (`arayuz-dogrulama.ts`).
// Açık dil gelen veriden, diğer diller son taslaktan okunur (yayın bütün dilleri denetler). Boş değer "değişiklik yok" demektir; atlanır. İçerik kuralı ifadeleri motorun
// ortak metin denetimindedir (`value` bir metin alanıdır).
export const arayuzMetniKurallari: KayitKurali = (veri, baglam) => {
  const anahtar = metin(veri.key)
  if (!anahtar) return []
  const degerler: { dil: string; deger: unknown }[] = [{ dil: baglam.dil, deger: veri.value }]
  const digerleri = nesne(baglam.digerDiller?.veri.value)
  for (const dil of baglam.digerDiller?.diller ?? []) degerler.push({ dil, deger: digerleri[dil] })
  const bulgular: Bulgu[] = []
  for (const { dil, deger } of degerler) {
    if (typeof deger !== 'string' || deger === '') continue
    const varsayilan = varsayilanMetin(anahtar, dil)
    if (varsayilan === undefined) continue
    for (const h of arayuzMetniDogrula(deger, varsayilan)) {
      bulgular.push({
        seviye: h.seviye === 'engel' ? 'engel' : 'uyari',
        kod: `arayuz-${h.kod}`,
        // Başka bir dilin sorunu iletide o dille başlar (yayın penceresi yalnızca iletiyi gösterir).
        mesaj: dil !== baglam.dil ? `${DIL_ADLARI[dil] ?? dil}: ${h.mesaj}` : h.mesaj,
        ...(h.oneri ? { oneri: h.oneri } : {}),
        alan: 'value',
        ...(dil !== baglam.dil ? { dil } : {}),
      })
    }
  }
  return bulgular
}

export const siteAyarlariKurallari: KayitKurali = (veri, baglam) => {
  const serit = nesne(veri.topStrip)
  if (serit.active === true && gunGecmisMi(serit.endDate, baglam.simdi)) {
    return [bulgu('uyari', 'serit-suresi-gecti', 'Üst şeridin bitiş tarihi geçmişte kalmış; şerit sitede gösterilmez.', 'topStrip.endDate', 'Şeridi kapatın veya tarihi güncelleyin.')]
  }
  return []
}

export const vakfimizKurallari: KayitKurali = (veri) => izgaraUyarisi('Hizmetler', dizi(veri.services).length, 3, 'services')

export const risaleKurallari: KayitKurali = (veri) => izgaraUyarisi('Konular', dizi(veri.topics).length, 3, 'topics')

// Diller ve yasal metinler: uzunluk ve içerik kuralları ortak motorda.
export const yasalMetinKurallari: KayitKurali = () => []
