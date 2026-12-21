// Arayüz metni doğrulaması (docs/12 → "Arayüz metinleri"): panelden girilen bir metnin siteyi bozmaması için kuralları. Saf fonksiyonlar; tarayıcıda (denetim kutusu) ve
// sunucuda (yayın engeli) aynı kod çalışır. Kurallar:
//  - başta veya sonda boşluk yok;
//  - biçim geçerli (süslü parantezler ve etiketler; ICU ayrıştırıcısı `@formatjs/icu-messageformat-parser`);
//  - yer tutucular ({program}, {count, plural, …} adları) ve zengin metin etiketleri (<b>…</b>) öntanımlıyla AYNI;
//  - `<` ve `>` yalnızca öntanımlıdaki etiketler için;
//  - uzunluk `arayuzMetniSiniri` içinde (önerilen aşılırsa uyarı, en fazla aşılırsa engel).
// Teknik terimler (ICU, parser) editöre gösterilmez; iletiler eyleme dönüktür.
import { parse, TYPE, type MessageFormatElement } from '@formatjs/icu-messageformat-parser'
import { arayuzMetniSiniri } from './icerik-sinirlari'

export type MetinHatasi = { seviye: 'engel' | 'uyari'; kod: string; mesaj: string; oneri?: string }

type Oge = { degiskenler: Set<string>; etiketler: Set<string>; duzMetin: string }

function tara(ogeler: MessageFormatElement[], sonuc: Oge): void {
  for (const oge of ogeler) {
    if (oge.type === TYPE.literal) {
      sonuc.duzMetin += oge.value
    } else if (oge.type === TYPE.argument || oge.type === TYPE.number || oge.type === TYPE.date || oge.type === TYPE.time) {
      sonuc.degiskenler.add(oge.value)
    } else if (oge.type === TYPE.select || oge.type === TYPE.plural) {
      sonuc.degiskenler.add(oge.value)
      for (const secenek of Object.values(oge.options)) tara(secenek.value, sonuc)
    } else if (oge.type === TYPE.tag) {
      sonuc.etiketler.add(oge.value)
      tara(oge.children, sonuc)
    }
  }
}

/** Metni ayrıştırır; biçim bozuksa null. */
export function metniCozumle(metin: string): Oge | null {
  try {
    const sonuc: Oge = { degiskenler: new Set(), etiketler: new Set(), duzMetin: '' }
    tara(parse(metin), sonuc)
    return sonuc
  } catch {
    return null
  }
}

const yerTutucu = (ad: string): string => `{${ad}}`
const etiketAdi = (ad: string): string => `<${ad}>…</${ad}>`

function fark(kume: Set<string>, oteki: Set<string>): string[] {
  return [...kume].filter((x) => !oteki.has(x)).sort()
}

/** `deger` yeni metin, `varsayilan` o dildeki öntanımlı metin. Boş metin "değişiklik yok" demektir; çağıran boşu atlar. */
export function arayuzMetniDogrula(deger: string, varsayilan: string): MetinHatasi[] {
  const hatalar: MetinHatasi[] = []
  if (deger !== deger.trim()) {
    hatalar.push({ seviye: 'engel', kod: 'bosluk', mesaj: 'Metnin başında veya sonunda boşluk olamaz.', oneri: 'Baştaki ve sondaki boşlukları silin.' })
  }

  const yeni = metniCozumle(deger)
  if (!yeni) {
    hatalar.push({
      seviye: 'engel',
      kod: 'bicim-gecersiz',
      mesaj: 'Metnin biçimi geçersiz: süslü parantezler ({ }) veya etiketler (<b>…</b>) hatalı kullanılmış.',
      oneri: 'Süslü parantezleri ve etiketleri öntanımlı metindeki gibi bırakın; yalnızca aralarındaki sözcükleri değiştirin.',
    })
  } else {
    const eski = metniCozumle(varsayilan)
    if (eski) {
      for (const ad of fark(eski.degiskenler, yeni.degiskenler)) {
        hatalar.push({
          seviye: 'engel',
          kod: 'yer-tutucu-eksik',
          mesaj: `${yerTutucu(ad)} yer tutucusu metinden çıkarılmış; sitede o yerde gösterilecek değer kaybolur.`,
          oneri: `${yerTutucu(ad)} ifadesini metne geri ekleyin.`,
        })
      }
      for (const ad of fark(yeni.degiskenler, eski.degiskenler)) {
        hatalar.push({
          seviye: 'engel',
          kod: 'yer-tutucu-fazla',
          mesaj: `${yerTutucu(ad)} yer tutucusu bu metinde kullanılamaz; sitede boş kalır.`,
          oneri: `${yerTutucu(ad)} ifadesini silin.`,
        })
      }
      for (const ad of fark(eski.etiketler, yeni.etiketler)) {
        hatalar.push({
          seviye: 'engel',
          kod: 'etiket-eksik',
          mesaj: `${etiketAdi(ad)} biçimlendirmesi metinden çıkarılmış.`,
          oneri: `Öntanımlı metindeki ${etiketAdi(ad)} biçimlendirmesini geri ekleyin.`,
        })
      }
      for (const ad of fark(yeni.etiketler, eski.etiketler)) {
        hatalar.push({
          seviye: 'engel',
          kod: 'etiket-fazla',
          mesaj: `${etiketAdi(ad)} biçimlendirmesi bu metinde kullanılamaz.`,
          oneri: `${etiketAdi(ad)} etiketini silin.`,
        })
      }
      // `<` ve `>` yalnızca öntanımlıdaki etiketler için: etiket dışı (düz metindeki) ayraçlar sayfada ham görünür.
      for (const ayrac of ['<', '>']) {
        if (yeni.duzMetin.includes(ayrac) && !eski.duzMetin.includes(ayrac)) {
          hatalar.push({
            seviye: 'engel',
            kod: 'ayrac',
            mesaj: `"${ayrac}" işareti yalnızca biçimlendirme etiketleri için kullanılabilir.`,
            oneri: 'İşareti silin veya sözcükle yazın.',
          })
        }
      }
    }
  }

  const sinir = arayuzMetniSiniri(varsayilan.length)
  if (deger.length > sinir.enFazla) {
    hatalar.push({
      seviye: 'engel',
      kod: 'uzunluk',
      mesaj: `Metin en fazla ${sinir.enFazla} karakter olabilir; şu an ${deger.length}.`,
      oneri: 'Metni kısaltın; öntanımlı metnin uzunluğuna yakın tutmak düzenin bozulmamasını sağlar.',
    })
  } else if (deger.length > sinir.onerilen) {
    hatalar.push({
      seviye: 'uyari',
      kod: 'uzunluk-onerilen',
      mesaj: `Metin önerilen ${sinir.onerilen} karakteri aşıyor; şu an ${deger.length}.`,
      oneri: 'Uzun metin kartlarda ve düğmelerde sığmayabilir; önizlemede kontrol edin.',
    })
  }
  return hatalar
}
