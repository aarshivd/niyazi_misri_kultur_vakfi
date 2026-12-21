// İçerik koleksiyonu fabrikası: taslak/sürüm, çöp kutusu, erişim, kancalar ve ortak alanlar (docs/06 → "Ortak kurallar").
// Yeni bir içerik koleksiyonu eklerken (docs/06): canlı önizleme, `etki.ts`, `iliskiler.ts`, denetim kuralları ve
// değişiklik günlüğü de eklenir (görev 18).
import type { CollectionConfig, Field } from 'payload'
import { icerikErisimi } from '@/access/icerik'
import { cevirmenKilidi } from '@/fields/cevirmen-kilidi'
import { denetimKutusuAlani, etkiKutusuAlani, kullanimKutusuAlani, reviewStatusField, searchTextField, seedKeyField, translationStatusField, zamanlamaSutunuAlani } from '@/fields/ortak'
import { bildirimKuyruguKancasi } from '@/hooks/bildirim-kuyrugu'
import { cevirmenKorumasiKancasi, surumGeriYuklemeKancasi } from '@/hooks/cevirmen-korumasi'
import { gunlukKancasi, gunlukSilmeKancasi } from '@/hooks/gunluk'
import { istekBilgisiKancasi } from '@/hooks/istek-bilgisi'
import { kisaAdAlanlari, kisaAdKancasi } from '@/hooks/kisa-ad'
import { aramaMetniKancasi, ceviriDurumuKancasi, yayinTarihiKancasi } from '@/hooks/ortak'
import { silmeYenilemeKancasi, yenilemeKancasi } from '@/hooks/yenileme'
import { yayindakiOnceKancasi } from '@/hooks/yayindaki-once'
import { kullanimKorumasiKancasi, kullanimKorumasiSilmeKancasi } from '@/hooks/kullanim-korumasi'
import { yayinDenetimiKancasi } from '@/hooks/yayin-denetimi'
import type { EtkiHedefi } from '@/lib/etki'
import { onizlemeAdresi } from '@/lib/onizleme'
import { koleksiyonSurumGeriYuklemeUcNoktasi } from '@/payload/surum-geri-yukleme'
import { koleksiyonSurumleri } from '@/payload/surumler'

export type IcerikAyari = {
  slug: string
  etiket: { tekil: string; cogul: string }
  // Menü grubu (docs/12 → "Panel düzeni").
  grup: string
  baslikAlani: string
  varsayilanSutunlar: string[]
  alanlar: Field[]
  etkiHedefi?: EtkiHedefi
  // Başka kayıtlarca kullanılabilen koleksiyon (medrese, kayıt programı, iletişim noktası, sayfa, duyuru): "Nerede kullanılıyor?" kutusu gösterilir.
  kullanimKutusu?: boolean
  // Kısa ad: kaynak alan (genelde `title` / `name`); `oncekiler`: eski adres listesi; `ayrilmis`: ayrılmış kısa adlar yasak.
  kisaAd?: { kaynak: string; oncekiler: boolean; ayrilmis?: boolean }
  // Arama metni kaynakları.
  aramaMetni?: (belge: Record<string, unknown>) => unknown[]
  yayinTarihi?: boolean
  bildirim?: boolean
  ceviriDurumu?: boolean
  seedKey?: boolean
  ek?: Partial<CollectionConfig>
}

export function icerikKoleksiyonu(a: IcerikAyari): CollectionConfig {
  const ek = a.ek ?? {}
  const alanlar: Field[] = [
    denetimKutusuAlani(),
    ...(a.etkiHedefi ? [etkiKutusuAlani()] : []),
    ...(a.kullanimKutusu ? [kullanimKutusuAlani()] : []),
    ...a.alanlar,
    ...(a.kisaAd ? kisaAdAlanlari({ oncekiler: a.kisaAd.oncekiler }) : []),
    ...(a.ceviriDurumu === false ? [] : [translationStatusField()]),
    ...(a.aramaMetni ? [searchTextField()] : []),
    ...(a.seedKey ? [seedKeyField()] : []),
    reviewStatusField(),
    zamanlamaSutunuAlani(),
  ]
  const beforeChange = [
    yayindakiOnceKancasi,
    cevirmenKorumasiKancasi,
    ...(a.kisaAd ? [kisaAdKancasi(a.kisaAd)] : []),
    ...(a.ceviriDurumu === false ? [] : [ceviriDurumuKancasi]),
    ...(a.yayinTarihi ? [yayinTarihiKancasi] : []),
    ...(a.aramaMetni ? [aramaMetniKancasi(a.aramaMetni)] : []),
    // Kullanılan kayıt çöpe atılamaz, yayından kaldırılamaz (docs/12). Yayın denetiminden ÖNCE: kaldırma isteğinde `reviewStatus` yazımı gereksiz.
    kullanimKorumasiKancasi,
    yayinDenetimiKancasi(),
  ]
  return {
    ...ek,
    slug: a.slug,
    labels: { singular: a.etiket.tekil, plural: a.etiket.cogul },
    access: ek.access ?? icerikErisimi,
    versions: koleksiyonSurumleri,
    trash: true,
    admin: {
      ...ek.admin,
      group: a.grup,
      useAsTitle: a.baslikAlani,
      // Her listede denetim durumu ve son değişiklik sütunu bulunur (docs/12 → "Panel düzeni"); "Sorun var" bağlantısı liste başındadır.
      defaultColumns: [...new Set([...a.varsayilanSutunlar, 'reviewStatus', 'zamanlama', 'updatedAt'])],
      components: {
        ...ek.admin?.components,
        beforeListTable: ['/panel/bilesenler/SorunVarBaglantisi#SorunVarBaglantisi', ...((ek.admin?.components?.beforeListTable as string[] | undefined) ?? [])],
        // Yayın onayı: Payload'ın kendi Yayınla düğmesini sarar (zamanlama ve "yalnızca bu dilde yayınla" korunur).
        edit: {
          ...ek.admin?.components?.edit,
          PublishButton: '/panel/bilesenler/PublishWithReview#PublishWithReview',
          // Kullanılan kayıt yayından kaldırılamaz; kaldırılacaksa hangi sayfalardan kalkacağı söylenir (docs/12).
          UnpublishButton: '/panel/bilesenler/UnpublishWithReview#UnpublishWithReview',
        },
      },
      // "Önizle" düğmesi: kaydın sayfasını taslak kipinde yeni sekmede açar (docs/12 → "Canlı önizleme").
      preview: (doc, { locale }) => onizlemeAdresi({ hedef: a.slug, data: doc, dil: locale }),
    },
    endpoints: [koleksiyonSurumGeriYuklemeUcNoktasi, ...(Array.isArray(ek.endpoints) ? ek.endpoints : [])],
    hooks: {
      ...ek.hooks,
      beforeOperation: [istekBilgisiKancasi, surumGeriYuklemeKancasi, ...(ek.hooks?.beforeOperation ?? [])],
      beforeChange: [...beforeChange, ...(ek.hooks?.beforeChange ?? [])],
      afterChange: [
        ...(a.etkiHedefi ? [yenilemeKancasi(a.etkiHedefi)] : []),
        ...(a.bildirim ? [bildirimKuyruguKancasi] : []),
        gunlukKancasi,
        ...(ek.hooks?.afterChange ?? []),
      ],
      beforeDelete: [kullanimKorumasiSilmeKancasi, ...(ek.hooks?.beforeDelete ?? [])],
      afterDelete: [...(a.etkiHedefi ? [silmeYenilemeKancasi(a.etkiHedefi)] : []), gunlukSilmeKancasi, ...(ek.hooks?.afterDelete ?? [])],
    },
    fields: cevirmenKilidi(alanlar),
  }
}
