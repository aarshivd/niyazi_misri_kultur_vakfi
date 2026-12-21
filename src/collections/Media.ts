import { APIError } from 'payload'
import type { CollectionAfterChangeHook, CollectionBeforeChangeHook, CollectionBeforeDeleteHook, CollectionBeforeOperationHook, CollectionConfig } from 'payload'
import { alanSistemYazar, medyaErisimi } from '@/access/icerik'
import { gunlukSilmeKancasi, medyaGunlukKancasi } from '@/hooks/gunluk'
import { cevirmenMi } from '@/access/roller'
import { cevirmenKilidi } from '@/fields/cevirmen-kilidi'
import { acilKaldirAlani, kullanimKutusuAlani, metin, seedKeyField } from '@/fields/ortak'
import { icerikKurallariniUygula } from '@/lib/denetim/icerik-kurallari'
import { dilMi } from '@/lib/dil-kodlari'
import { bulanikOnizleme, ustVeriyiTemizle, parlaklik, RASTER_TURLERI } from '@/lib/gorsel'
import { etkilenenAdresler } from '@/lib/etki'
import { kullanimMesaji } from '@/lib/iliski-mesaji'
import { medyaKullanimi } from '@/lib/iliskiler'
import { esit } from '@/lib/yayindaki'
import { yenile } from '@/lib/yenile'

type Veri = Record<string, unknown>

// Yüklemede (`beforeOperation`): özgün dosyadan EXIF/GPS silinir ve okunurluk tahmini için parlaklık hesaplanır. Payload yalnızca
// boyutları (imageSizes) temizler; özgün dosya olduğu gibi saklanırdı. Çevirmen dosya yükleyemez ve değiştiremez.
const yuklemeKancasi: CollectionBeforeOperationHook = async ({ args, context, operation, req }) => {
  if (operation !== 'create' && operation !== 'update') return args
  const dosya = req.file
  if (!dosya) return args
  if (cevirmenMi(req)) throw new APIError('Çevirmen görsel yükleyemez veya görselin dosyasını değiştiremez.', 403)
  const mime = dosya.mimetype
  if ((RASTER_TURLERI as readonly string[]).includes(mime)) {
    const temiz = await ustVeriyiTemizle(dosya.data, mime)
    if (temiz) {
      dosya.data = temiz
      dosya.size = temiz.length
    }
    // Alan düzeyi erişim `beforeValidate`'te sistem alanlarını siler; bu yüzden değer `beforeChange`'te yazılır.
    context.parlaklik = await parlaklik(dosya.data)
    context.bulanikOnizleme = await bulanikOnizleme(dosya.data)
  }
  return args
}

// Dosyası değiştirilemeyenler (docs/12 → "Görsel kuralları"): paket görselleri (`packageDefault`) ve sayfalarda KULLANILAN görseller.
// Medya taslaksızdır; yayındaki sayfayı önizlemesiz değiştirebilecek işlem engellenir. Yeni görsel yüklenip kullanan kayıtta seçilir.
const korumaKancasi: CollectionBeforeChangeHook = async ({ context, data, originalDoc, req }) => {
  if (context.parlaklik) (data as Veri).luminance = context.parlaklik
  if (context.bulanikOnizleme) (data as Veri).blurDataURL = context.bulanikOnizleme
  if (context.seed || context.emergencyRemove) return data
  const onceki = originalDoc as Veri | undefined
  if (!onceki) return data
  const copeAtiliyor = !!(data as Veri).deletedAt && !onceki.deletedAt
  if (onceki.packageDefault === true && (req.file || copeAtiliyor)) {
    throw new APIError(
      'Bu görsel sitenin paketiyle gelen varsayılan görseldir; "Varsayılana dön" bunu kullanır. Dosyası değiştirilemez, çöpe atılamaz ve silinemez.',
      400,
    )
  }
  // Kullanılan görsel çöpe atılamaz (docs/12 → "Roller": kullanılan görsel çöpe atılamaz, dosyası değiştirilemez).
  if (copeAtiliyor) {
    const kullanim = await medyaKullanimi(req.payload, onceki.id as string | number, req)
    if (kullanim.length > 0) throw new APIError(kullanimMesaji('görsel', 'cope', kullanim), 400)
  }
  if (req.file) {
    const kullanim = await medyaKullanimi(req.payload, onceki.id as string | number, req)
    if (kullanim.length > 0) {
      const adlar = kullanim.slice(0, 5).map((k) => k.baslik).join(', ')
      throw new APIError(
        `Bu görsel ${kullanim.length} yerde kullanılıyor (${adlar}); dosyası değiştirilemez. Yeni görseli yükleyip kullanan kayıtlarda seçin.`,
        400,
      )
    }
  }
  return data
}

// Medya taslaksızdır: alt metin ve fotoğraf sahibi HER kayıtta (çevirmenin alt metni dahil) kesin içerik kuralından geçer, çünkü değişiklik hemen sitede görünür
// (docs/12 → "İçerik kuralı denetimi"). Bağlamsal ifadeler uyarıdır ve yalnızca denetim kutusunda görünür.
const icerikKurali: CollectionBeforeChangeHook = ({ context, data, req }) => {
  if (context.seed) return data
  const dil = dilMi(req.locale) ? req.locale : 'tr'
  const veri = data as Veri
  for (const [alan, etiket, diller] of [
    ['alt', 'Alt metin', [dil]],
    ['credit', 'Fotoğraf sahibi', [...new Set(['tr', dil] as const)]],
  ] as const) {
    const metin = veri[alan]
    if (typeof metin !== 'string' || metin === '') continue
    for (const kuralDili of diller) {
      const e = icerikKurallariniUygula(metin, kuralDili).find((x) => x.seviye === 'engel')
      if (!e) continue
      const gizli = e.kod === 'koordinat' || e.kod === 'harita-baglantisi'
      throw new APIError(gizli ? `${etiket}: ${e.aciklama}` : `${etiket}: "${e.ifade}" ifadesi kullanılamaz. ${e.aciklama}`, 400)
    }
  }
  return data
}

const silmeKorumasi: CollectionBeforeDeleteHook = async ({ context, id, req }) => {
  if (context.seed || context.emergencyRemove) return
  const belge = (await req.payload.findByID({ collection: 'media', id, depth: 0, trash: true, overrideAccess: true, req }).catch(() => null)) as Veri | null
  if (belge?.packageDefault === true) {
    throw new APIError('Paket görseli silinemez; "Varsayılana dön" bunu kullanır.', 400)
  }
  const kullanim = await medyaKullanimi(req.payload, id, req)
  if (kullanim.length > 0) throw new APIError(kullanimMesaji('görsel', 'sil', kullanim), 400)
}

// Alt metin veya odak noktası değişince görseli kullanan sayfalar yenilenir (yeni yükleme yenileme gerektirmez).
const yenilemeKancasi: CollectionAfterChangeHook = async ({ context, doc, operation, previousDoc, req }) => {
  if (operation !== 'update' || context.disableRevalidate) return doc
  const onceki = previousDoc as Veri
  const yeni = doc as Veri
  if (['alt', 'focalX', 'focalY', 'decorative'].some((alan) => !esit(onceki[alan], yeni[alan]))) {
    await yenile(req, etkilenenAdresler('media'))
  }
  return doc
}

// docs/06 → `media` · Medya. Taslaksızdır (alt metin ve odak noktası değişikliği hemen geçerli olur); çöp kutusu açıktır.
export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Görsel', plural: 'Görseller' },
  access: medyaErisimi,
  trash: true,
  admin: {
    group: 'Medya',
    useAsTitle: 'filename',
    defaultColumns: ['filename', 'alt', 'credit', 'updatedAt'],
  },
  upload: {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'],
    focalPoint: true,
    adminThumbnail: 'thumb',
    imageSizes: [
      { name: 'thumb', width: 400, formatOptions: { format: 'webp' } },
      { name: 'card', width: 800, formatOptions: { format: 'webp' } },
      { name: 'wide', width: 1600, formatOptions: { format: 'webp' } },
      // Paylaşım görseli (og:image): WhatsApp önizlemesi 600 KB altı ister.
      { name: 'og', width: 1200, height: 630, formatOptions: { format: 'jpeg', options: { quality: 80 } } },
    ],
  },
  hooks: {
    beforeOperation: [yuklemeKancasi],
    beforeChange: [korumaKancasi, icerikKurali],
    beforeDelete: [silmeKorumasi],
    afterChange: [yenilemeKancasi, medyaGunlukKancasi],
    afterDelete: [gunlukSilmeKancasi],
  },
  fields: cevirmenKilidi([
    kullanimKutusuAlani(),
    acilKaldirAlani(),
    metin('media.alt', {
      name: 'alt',
      label: 'Alt metin',
      localized: true,
      validate: (deger: unknown, { data, req }: { data: Record<string, unknown>; req: { locale?: string | null } }) => {
        // Yalnızca Türkçe (kaynak dil) zorunludur; başka dilde boş bırakılırsa Türkçe kullanılır.
        if ((data as { decorative?: boolean }).decorative) return true
        if (req.locale && req.locale !== 'tr') return true
        return typeof deger === 'string' && deger.trim() !== '' ? true : 'Alt metin yazılmalı (süs görseliyse "Süs görseli"ni işaretleyin).'
      },
    }),
    {
      name: 'decorative',
      label: 'Süs görseli',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'İşaretlenirse alt metin boş kalır ve ekran okuyucular görseli atlar.' },
    },
    metin('media.credit', { name: 'credit', label: 'Fotoğraf sahibi' }),
    {
      name: 'rulesConfirmed',
      label: 'Fotoğraf kurallarına uygun',
      type: 'checkbox',
      defaultValue: false,
      validate: (deger, { operation }) =>
        operation === 'create' && deger !== true ? 'Yüklemeden önce fotoğraf kurallarına uygunluğu onaylayın.' : true,
      admin: {
        description:
          'Hanım görünen fotoğraf kullanılmaz; reşit olmayanların yüzü veli onayı olmadan tanınır biçimde kullanılmaz (docs/05 §4).',
      },
    },
    {
      name: 'luminance',
      label: 'Parlaklık (okunurluk tahmini)',
      type: 'group',
      access: alanSistemYazar,
      admin: { hidden: true },
      fields: [
        { name: 'start', type: 'number', min: 0, max: 1 },
        { name: 'end', type: 'number', min: 0, max: 1 },
      ],
    },
    {
      name: 'blurDataURL',
      label: 'Bulanık ön izleme',
      type: 'text',
      access: alanSistemYazar,
      admin: { hidden: true, readOnly: true, description: 'Yüklemede otomatik üretilir; görsel yüklenirken koyu kutu yerine görünür.' },
    },
    seedKeyField(),
    {
      name: 'packageDefault',
      label: 'Paket görseli',
      type: 'checkbox',
      defaultValue: false,
      access: alanSistemYazar,
      admin: { hidden: true, readOnly: true },
    },
  ]),
}
