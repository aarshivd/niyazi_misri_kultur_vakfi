// Tekil kayıt (global) fabrikası: taslak/sürüm, erişim ve kancalar (docs/06 → "Tekil kayıtlar"). Her tekil kaydın `translationStatus` ve
// `reviewStatus` alanları vardır. Yalnızca yöneticinin yazdığı bölümler (Görünüm ve düzen, Diller ve yasal metinler) editörün yayınladığı
// kayıtlardan AYRI tekil kayıttadır: taslak durumu belge düzeyinde olduğundan editör yöneticinin yarım taslağını yayınlayabilirdi.
import type { Field, GlobalBeforeChangeHook, GlobalBeforeValidateHook, GlobalConfig } from 'payload'
import { cevirmenKilidi } from '@/fields/cevirmen-kilidi'
import {
  denetimKutusuAlani,
  etkiKutusuAlani,
  reviewStatusField,
  translationStatusField,
} from '@/fields/ortak'
import {
  cevirmenKorumasiTekilKancasi,
  surumGeriYuklemeTekilKancasi,
} from '@/hooks/cevirmen-korumasi'
import { tekilGunlukKancasi } from '@/hooks/gunluk'
import { istekBilgisiTekilKancasi } from '@/hooks/istek-bilgisi'
import { ceviriDurumuTekilKancasi } from '@/hooks/ortak'
import { tekilYenilemeKancasi } from '@/hooks/yenileme'
import { yayindakiOnceTekilKancasi } from '@/hooks/yayindaki-once'
import { tekilYayinDenetimiKancasi } from '@/hooks/yayin-denetimi'
import type { EtkiHedefi } from '@/lib/etki'
import { onizlemeAdresi } from '@/lib/onizleme'
import { tekilSurumGeriYuklemeUcNoktasi } from '@/payload/surum-geri-yukleme'
import { tekilSurumleri } from '@/payload/surumler'

export type TekilAyari = {
  slug: string
  etiket: string
  grup: string
  alanlar: Field[]
  erisim: NonNullable<GlobalConfig['access']>
  etkiHedefi: EtkiHedefi
  ceviriDurumu?: boolean
  beforeValidate?: GlobalBeforeValidateHook[]
  beforeChange?: GlobalBeforeChangeHook[]
}

export function tekilKayit(a: TekilAyari): GlobalConfig {
  return {
    slug: a.slug,
    label: a.etiket,
    access: a.erisim,
    versions: tekilSurumleri,
    admin: {
      group: a.grup,
      components: {
        elements: { PublishButton: '/panel/bilesenler/PublishWithReview#PublishWithReview' },
      },
      preview: (doc, { locale }) => onizlemeAdresi({ hedef: a.slug, data: doc, dil: locale }),
    },
    endpoints: [tekilSurumGeriYuklemeUcNoktasi],
    hooks: {
      beforeOperation: [istekBilgisiTekilKancasi, surumGeriYuklemeTekilKancasi],
      beforeValidate: a.beforeValidate ?? [],
      beforeChange: [
        yayindakiOnceTekilKancasi,
        cevirmenKorumasiTekilKancasi,
        ...(a.ceviriDurumu === false ? [] : [ceviriDurumuTekilKancasi]),
        ...(a.beforeChange ?? []),
        tekilYayinDenetimiKancasi(),
      ],
      afterChange: [tekilYenilemeKancasi(a.etkiHedefi), tekilGunlukKancasi],
    },
    fields: cevirmenKilidi([
      denetimKutusuAlani(),
      etkiKutusuAlani(),
      ...a.alanlar,
      ...(a.ceviriDurumu === false ? [] : [translationStatusField()]),
      reviewStatusField(),
    ]),
  }
}
