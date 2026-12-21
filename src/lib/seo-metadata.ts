// Sayfa meta verisinin SUNUCU tarafı: gereken okumaları (yayındaki diller, Görünüm ve düzen, Site ayarları) yapıp saf `seoCiktisi`'ne verir.
// Okumalar düzenle aynı `cache`'li fonksiyonlardan geçtiği için ek sorgu üretmez; biri düşerse meta veri yine üretilir (paket görseli, başlık yedeği).
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { siteUrl } from './config'
import type { Dil } from './dil-kodlari'
import { yayindakiDiller } from './dil-sunucu'
import { ayarlariOku, gorunumOku } from './duzen-verisi'
import type { PublicGorsel, PublicGorunum } from './public-dto'
import { seoCiktisi, type SeoGirdi } from './seo'
import { taslakKipi } from './taslak'

export type SayfaMetaGirdisi = {
  locale: string
  /** Dil öneksiz adres; ana sayfa `/`. */
  yol: string
  /** Yalın sayfa adı. Ana sayfada verilmez (`anaSayfa`). */
  baslik?: string
  anaSayfa?: boolean
  /** Sıra: kayıt SEO açıklaması → giriş metni; ikisi de yoksa Site ayarları `meta.description` kullanılır. */
  aciklama?: string | null
  /** Paylaşım görseli adayları (kayıt SEO görseli, sayfa başlık görseli…); Görünüm ve düzen paylaşım görseli en sona eklenir. */
  gorseller?: readonly (PublicGorsel | null | undefined)[]
  /** Sabit sayfanın başlık görseli yuvası (Görünüm ve düzen → `pageImages`); panelden yüklenmişse paylaşım görseli olur. */
  sayfaGorseli?: keyof PublicGorunum['pageImages']
  tamamDiller: readonly Dil[] | null
  tur?: SeoGirdi['tur']
}

async function guvenli<T>(ad: string, oku: () => Promise<T>): Promise<T | null> {
  try {
    return await oku()
  } catch (hata) {
    console.error(`[seo] ${ad} okunamadı`, hata instanceof Error ? hata.message : '')
    return null
  }
}

export async function sayfaMetadata(g: SayfaMetaGirdisi): Promise<Metadata> {
  const dil = g.locale as Dil
  const taslak = await taslakKipi()
  const [t, yayindaDiller, gorunum, ayarlar] = await Promise.all([
    getTranslations({ locale: dil, namespace: 'meta' }),
    yayindakiDiller(),
    guvenli('Görünüm ve düzen', () => gorunumOku(dil, taslak)),
    guvenli('Site ayarları', () => ayarlariOku(dil, taslak)),
  ])
  const siteAdi = t('siteName')
  const aciklama = g.aciklama?.trim() ? g.aciklama : (ayarlar?.description?.text ?? null)
  return seoCiktisi(
    {
      dil,
      yol: g.yol,
      baslik: g.anaSayfa ? siteAdi : (g.baslik ?? siteAdi),
      ...(g.anaSayfa ? { mutlakBaslik: t('homeTitle') } : {}),
      aciklama,
      gorseller: [...(g.gorseller ?? []), g.sayfaGorseli ? gorunum?.pageImages[g.sayfaGorseli]?.image : null, gorunum?.shareImage],
      tamamDiller: g.tamamDiller,
      ...(g.tur ? { tur: g.tur } : {}),
    },
    { kok: siteUrl(), yayindaDiller, siteAdi, baslikSablonu: (sayfa) => t('titleTemplate', { page: sayfa }) },
  )
}
