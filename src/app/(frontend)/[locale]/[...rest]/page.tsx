import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { cache } from 'react'
import { SayfaBloklari } from '@/blocks/SayfaBloklari'
import { kisaAdAyrilmisMi } from '@/lib/adresler'
import type { Dil } from '@/lib/diller'
import { liveLocaleOrRedirect } from '@/lib/dil-sunucu'
import { ayarlariOku, gorunumOku } from '@/lib/duzen-verisi'
import { guvenliOku } from '@/lib/guvenli-bolum'
import { now } from '@/lib/now'
import { toPublicAyarlar, toPublicGorunum, type PublicGorunum } from '@/lib/public-dto'
import { sayfa as sayfaOkuyucu } from '@/lib/queries'
import { sayfaMetadata } from '@/lib/seo-metadata'
import { taslakKipi } from '@/lib/taslak'

// Panelden kurulan sayfalar (docs/12 → "Yeni sayfalar ve bloklar"): `/[dil]/<kısa-ad>`. Tek parçalı adres yayındaki Sayfalar kaydında aranır; eski kısa ad
// 308 ile yeni adrese gider, bulunamayan 404. Sayfalar ilk ziyarette üretilip önbelleğe alınır (docs/02). Rota ayarı kayda göre değişemez; ders ve duyuru
// listesi blokları tarihe bağlı olduğundan tüm rota saatlik yenilenir (kayıt değişince anında yenileme `lib/etki.ts`).
export const revalidate = 3600

export function generateStaticParams() {
  return []
}

// `generateMetadata` ve sayfa aynı kaydı okur: tek istekte tek sorgu.
const sayfaOku = cache((slug: string, dil: Dil, taslak: boolean) => sayfaOkuyucu(slug, { dil, taslak }))

type Parametreler = { params: Promise<{ locale: string; rest: string[] }> }

// Tek parçalı ve ayrılmış olmayan adres; değilse null (veritabanına gidilmez).
function kisaAd(rest: string[]): string | null {
  const ad = rest.length === 1 ? rest[0] : undefined
  return ad && !kisaAdAyrilmisMi(ad) ? ad : null
}

export async function generateMetadata({ params }: Parametreler): Promise<Metadata> {
  const { locale, rest } = await params
  const ad = kisaAd(rest)
  if (!ad) return {}
  const dil = locale as Dil
  const sonuc = await sayfaOku(ad, dil, await taslakKipi()).catch(() => null)
  if (sonuc?.tur !== 'bulundu') return {}
  const s = sonuc.sayfa
  const hero = s.layout[0]?.blockType === 'pageHero' ? s.layout[0] : null
  // Başlık: SEO alanı → başlık bloğu → sayfa adı; açıklama: SEO alanı → başlık bloğunun girişi. Paylaşım görseli: SEO görseli → fotoğraflı
  // başlığın görseli → Görünüm ve düzen paylaşım görseli (`sayfaMetadata` sonuncuyu ekler).
  return sayfaMetadata({
    locale,
    yol: `/${s.slug}`,
    baslik: s.seo.title?.text ?? hero?.title?.text ?? s.title.text,
    aciklama: s.seo.description?.text ?? hero?.lead?.text,
    gorseller: [s.seo.image, hero?.background === 'photo' ? hero.image : null],
    tamamDiller: s.ceviriTamam,
  })
}

export default async function PanelSayfasi({ params }: Parametreler) {
  const { locale: istenen, rest } = await params
  const ad = kisaAd(rest)
  if (!ad) notFound()

  const locale = await liveLocaleOrRedirect(istenen, `/${ad}`)
  setRequestLocale(locale)
  const dil: Dil = locale
  const taslak = await taslakKipi()

  // Okuma hatası 404 olarak önbelleğe alınmasın diye `guvenliOku` kullanılmaz: hata fırlar, sayfa üretilmez (yeniden denenir).
  const sonuc = await sayfaOku(ad, dil, taslak)
  if (!sonuc) notFound()
  // Kısa adı değişen sayfanın eski adresi yenisine gider.
  if (sonuc.tur === 'yonlendir') permanentRedirect(`/${locale}/${sonuc.slug}`)

  const [gorunum, ayarlar] = await Promise.all([
    guvenliOku<PublicGorunum>('gorunum', () => gorunumOku(dil, taslak), toPublicGorunum(null, dil)),
    guvenliOku('ayarlar', () => ayarlariOku(dil, taslak), toPublicAyarlar({}, dil, null)),
  ])

  return <SayfaBloklari sayfa={sonuc.sayfa} ctx={{ dil, taslak, an: now(), gorunum, ayarlar, sayfaBasligi: sonuc.sayfa.title }} />
}
