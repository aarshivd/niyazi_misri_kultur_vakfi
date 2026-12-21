// Ortak alan yardımcıları (docs/06 → "Ortak kurallar"). Sınırlar `src/lib/icerik-sinirlari.ts`'ten gelir; alana sayı yazılmaz.
import type { ArrayField, Field, TextareaField, TextField } from 'payload'
import { alanSistemYazar } from '@/access/icerik'
import { aciklama, diziSiniri, METIN_SINIRLARI, metinSiniri, type DiziYolu, type MetinYolu } from '@/lib/icerik-sinirlari'
import { yerTutucuMu } from '@/lib/normalize'

type AdminAyari = NonNullable<TextField['admin']>

// Yerelleştirilmiş zorunlu alan: Payload `required`'ı isteğin dilindeki değere bakar ve yedek dili saymaz; çevirmen bir dilde kaydederken
// her alt alanı çevirmeye zorlanırdı. Bu yüzden zorunluluk yalnızca Türkçe (kaynak dil) için doğrulanır; başka dilde boş alan Türkçeye düşer.
function turkceZorunlu(mesaj: string) {
  return (deger: unknown, { req }: { req: { locale?: string | null } }): true | string => {
    if (req.locale && req.locale !== 'tr') return true
    return typeof deger === 'string' && deger.trim() !== '' ? true : mesaj
  }
}

function zorunluyuUyarla<T extends { required?: boolean; localized?: boolean; validate?: unknown }>(ayar: T): T {
  if (!ayar.required || !ayar.localized || ayar.validate) return ayar
  const { required: _zorunlu, ...geri } = ayar
  return { ...geri, validate: turkceZorunlu('Bu alan boş bırakılamaz.') } as unknown as T
}

// Denetim kutusu ve sayaç tarayıcıda çalışır; istemci yapılandırması `maxLength` ve `maxRows`'u korur ama ÖNERİLEN değeri bilmez. Bu yüzden önerilen
// uzunluk / satır sayısı ve sınırın adı `admin.custom`'a yazılır (`admin.custom` istemciye geçer; docs/12 → "Uzunluk sınırları").
function sinirIsareti(yol: MetinYolu | DiziYolu, mevcut: Record<string, unknown> | undefined): Record<string, unknown> {
  const onerilen = yol in METIN_SINIRLARI ? metinSiniri(yol as MetinYolu).onerilen : diziSiniri(yol as DiziYolu).onerilen
  return { ...(mevcut ?? {}), sinir: yol, ...(onerilen !== undefined ? { onerilen } : {}) }
}

// Karakter sayacı (docs/12): sınırlı her metin alanının açıklaması `CharacterCounter` ile çizilir; alan kendi `Description` bileşenini verirse (alt bilgi satırı yazısı) o kullanılır ve sayacı kendisi çizer.
function sayacBileseni(admin: { components?: Record<string, unknown> } | undefined): { components: Record<string, unknown> } {
  return { components: { Description: '/panel/bilesenler/CharacterCounter#CharacterCounter', ...(admin?.components ?? {}) } }
}

// Sınırlı metin alanı: `maxLength` ve açıklama tablodan üretilir.
export function metin(
  yol: MetinYolu,
  ayar: Omit<TextField, 'type' | 'maxLength'> & { admin?: AdminAyari },
): TextField {
  return {
    ...zorunluyuUyarla(ayar),
    type: 'text',
    maxLength: metinSiniri(yol).enFazla,
    admin: { ...ayar.admin, ...sayacBileseni(ayar.admin), custom: sinirIsareti(yol, ayar.admin?.custom), description: ayar.admin?.description ?? aciklama(yol) },
  } as TextField
}

export function uzunMetin(
  yol: MetinYolu,
  ayar: Omit<TextareaField, 'type' | 'maxLength'> & { admin?: NonNullable<TextareaField['admin']> },
): TextareaField {
  return {
    ...zorunluyuUyarla(ayar),
    type: 'textarea',
    maxLength: metinSiniri(yol).enFazla,
    admin: { ...ayar.admin, ...sayacBileseni(ayar.admin), custom: sinirIsareti(yol, ayar.admin?.custom), description: ayar.admin?.description ?? aciklama(yol) },
  } as TextareaField
}

// Sınırlı dizi: `minRows` / `maxRows` tablodan. (`enAz` 0 ise `minRows` yazılmaz.)
export function dizi(yol: DiziYolu, ayar: Omit<ArrayField, 'type' | 'minRows' | 'maxRows'>): ArrayField {
  const s = diziSiniri(yol)
  return {
    labels: { singular: 'Satır', plural: 'Satırlar' },
    ...ayar,
    type: 'array',
    ...(s.enAz > 0 ? { minRows: s.enAz } : {}),
    maxRows: s.enFazla,
    admin: { ...ayar.admin, custom: sinirIsareti(yol, ayar.admin?.custom), description: ayar.admin?.description ?? aciklama(yol) },
  }
}

export function translationStatusField(): Field {
  return {
    name: 'translationStatus',
    label: 'Çeviri durumu',
    type: 'select',
    localized: true,
    defaultValue: 'eksik',
    options: [
      { label: 'Eksik', value: 'eksik' },
      { label: 'Taslak (kontrol bekliyor)', value: 'taslak' },
      { label: 'Tamam', value: 'tamam' },
    ],
    admin: {
      position: 'sidebar',
      description:
        'Bu dildeki çevirinin durumu. Yalnızca "Tamam" olan diller site haritasında ve dil bağlantılarında listelenir. Türkçe kayıt açılınca "Tamam" olur.',
    },
  }
}

// Gizli arama metni: başlık/ad/özet alanlarından Türkçe duyarsız normalleştirilmiş metin (kanca `hooks/arama-metni.ts` yazar).
export function searchTextField(): Field {
  return {
    name: 'searchText',
    label: 'Arama metni',
    type: 'text',
    localized: true,
    index: true,
    admin: { hidden: true },
    access: alanSistemYazar,
  }
}

// Denetim durumu: sunucu her kayıtta (taslak ve otomatik kayıt dahil) bütün dillerin en yüksek seviyesini yazar (`hooks/yayin-denetimi.ts`). Liste sütunu ve "Sorun var"
// süzgeci kullanır. `admin.hidden` OLMAZ: Payload gizli alanları liste sütunlarından ve süzgeçten eler; düzenleme formundan `condition: () => false` ile çıkarılır.
export function reviewStatusField(): Field {
  return {
    name: 'reviewStatus',
    label: 'Denetim durumu',
    type: 'select',
    options: [
      { label: 'Temiz', value: 'temiz' },
      { label: 'Uyarı var', value: 'uyari' },
      { label: 'Engel var', value: 'engel' },
    ],
    admin: { readOnly: true, condition: () => false, disableBulkEdit: true },
    access: alanSistemYazar,
  }
}

// Doğal anahtarı olmayan kayıtları seed betiğinin bulabilmesi için gizli alan (panelde gösterilmez; editör kayıtlarında boş kalır).
export function seedKeyField(): Field {
  return {
    name: 'seedKey',
    label: 'Seed anahtarı',
    type: 'text',
    index: true,
    admin: { hidden: true },
    access: alanSistemYazar,
  }
}

const SAAT_DESENI = /^([01]\d|2[0-3])\.[0-5]\d$/

// Saat `HH.MM` metnidir (ders saatleri). Namaz vakitleri `HH:MM` ayrı koleksiyonda kendi doğrulamasını taşır.
// `zorunluKosulu` doğruysa (örn. haftalık ders) boş bırakılamaz; taslakta doğrulama kapalı olduğundan yalnızca yayında çalışır.
export function timeField(
  ayar: Omit<TextField, 'type' | 'validate'> & {
    admin?: AdminAyari
    zorunluKosulu?: (veri: Record<string, unknown>) => boolean
    zorunluMesaj?: string
  },
): TextField {
  const { zorunluKosulu, zorunluMesaj, ...alan } = ayar
  return {
    ...alan,
    type: 'text',
    validate: (deger, { data }) => {
      if (deger === undefined || deger === null || deger === '') {
        return zorunluKosulu?.(data as Record<string, unknown>) ? (zorunluMesaj ?? 'Saat yazılmalı.') : true
      }
      return SAAT_DESENI.test(String(deger)) || 'Saat "19.30" biçiminde yazılmalı (iki hane, nokta, iki hane).'
    },
    admin: { ...alan.admin, placeholder: alan.admin?.placeholder ?? '19.30' },
  } as TextField
}

const TELEFON_DESENI = /^\+90\d{10}$/
// Telefon / WhatsApp: `+90` ile başlayan E.164 (örn. +905321234567) veya `[Telefon]` gibi yer tutucu. Seed'de yer tutucu bulunduğundan
// doğrulama yalnızca alan DEĞİŞTİRİLİRKEN çalışır; değişmemiş eski değer engellenmez.
export function phoneField(ayar: Omit<TextField, 'type' | 'validate'> & { admin?: AdminAyari }): TextField {
  return {
    ...ayar,
    type: 'text',
    validate: (deger, { previousValue }) => {
      if (deger === undefined || deger === null || deger === '') return true
      if (deger === previousValue) return true
      const d = String(deger)
      if (TELEFON_DESENI.test(d) || yerTutucuMu(d)) return true
      return 'Numara "+905321234567" biçiminde yazılmalı (+90 ve 10 hane, boşluksuz).'
    },
    admin: { ...ayar.admin, placeholder: ayar.admin?.placeholder ?? '+905321234567', description: ayar.admin?.description ?? 'Boşluksuz yazın: +90 ve 10 hane (örn. +905321234567).' },
  } as TextField
}

const EPOSTA_DESENI = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// E-posta: metin alanı (Payload `email` türü yer tutucuyu reddederdi); biçim veya `[E-posta]` yer tutucusu, yalnızca değişirken.
export function emailMetinField(ayar: Omit<TextField, 'type' | 'validate'> & { admin?: AdminAyari }): TextField {
  return {
    ...ayar,
    type: 'text',
    validate: (deger, { previousValue }) => {
      if (deger === undefined || deger === null || deger === '') return true
      if (deger === previousValue) return true
      const d = String(deger)
      if (EPOSTA_DESENI.test(d) || yerTutucuMu(d)) return true
      return 'E-posta adresi "ad@alanadi.org.tr" biçiminde yazılmalı.'
    },
    admin: { ...ayar.admin, description: ayar.admin?.description ?? 'Sitede iletişim bilgisi olarak görünür (örn. ad@alanadi.org.tr).' },
  } as TextField
}

// Liste sütunu "Zamanlama" (docs/12 → "Panel düzeni"): kaydın ileri tarihli zamanlanmış yayın veya yayından kaldırma işi. `ui` alanı veri taşımaz; hücre sunucuda çizilir.
export function zamanlamaSutunuAlani(): Field {
  return {
    name: 'zamanlama',
    type: 'ui',
    label: 'Zamanlama',
    admin: { components: { Cell: '/panel/bilesenler/ZamanlamaHucresi#ZamanlamaHucresi' } },
  }
}

// "Nerede görünür?" kutusu (docs/12): denetim kutusunun hemen altında; yayından sonra yenilenen adreslerle aynı listeyi gösterir.
export function etkiKutusuAlani(): Field {
  return {
    name: 'etkiKutusu',
    type: 'ui',
    admin: { position: 'sidebar', components: { Field: '/panel/bilesenler/ImpactBox#ImpactBox' } },
  }
}

// "Nerede kullanılıyor?" kutusu (docs/12 → "Kullanılan kayıt korunur"): başka kayıtlarca kullanılabilen koleksiyonlarda (medrese, kayıt programı, iletişim noktası, sayfa, duyuru, medya).
export function kullanimKutusuAlani(): Field {
  return {
    name: 'kullanimKutusu',
    type: 'ui',
    admin: { position: 'sidebar', components: { Field: '/panel/bilesenler/UsageBox#UsageBox' } },
  }
}

// Acil kaldır düğmesi (docs/12 → "Görsel kuralları"): yalnızca medya ekranı; bileşen yönetici değilse hiçbir şey çizmez, uç nokta ayrıca yöneticiyi doğrular.
export function acilKaldirAlani(): Field {
  return {
    name: 'acilKaldir',
    type: 'ui',
    admin: { position: 'sidebar', components: { Field: '/panel/bilesenler/AcilKaldir#AcilKaldir' } },
  }
}

// Denetim kutusu (docs/12): her içerik koleksiyonu ve tekil kaydın kenar çubuğunun BAŞINDA. `ui` alanı veri taşımaz; kural motoru formun anlık değerlerini okur.
export function denetimKutusuAlani(): Field {
  return {
    name: 'denetimKutusu',
    type: 'ui',
    admin: { position: 'sidebar', components: { Field: '/panel/bilesenler/ReviewBox#ReviewBox' } },
  }
}
