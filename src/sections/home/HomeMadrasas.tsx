import { getTranslations } from 'next-intl/server'
import { cn } from '@/lib/cn'
import { guvenliBolum } from '@/lib/guvenli-bolum'
import { medreseler } from '@/lib/queries'
import { BOLUM_SINIFI, ILK_BOLUM_SINIFI, type HomeCtx } from './baglam'
import { MedreseBolumu } from './MedreseBolumu'
import { genelWaNumarasi, ilceNoktalari, medreseSatirlari } from './medrese-verisi'

// Ana sayfa · 6. Medreselerimiz (#medreseler, reference.css .sec.med). docs/04-sayfalar/01-ana-sayfa.md → "6."
// İstemciye yalnızca dar `MedreseSatiri` listesi gider (koordinat ve açık adres yok; `hasLocation` + /api/harita/<slug> bağlantısı).
export async function HomeMadrasas(ctx: HomeCtx) {
  const liste = await guvenliBolum('ana-sayfa-medreseler', () => medreseler({ dil: ctx.dil, taslak: ctx.taslak }))
  if (!liste) return null

  const t = await getTranslations({ locale: ctx.dil, namespace: 'whatsapp' })
  const satirlar = medreseSatirlari(liste, ctx.ayarlar, (ad) => t('madrasa', { madrasa: ad }))

  return (
    <section
      id="medreseler"
      // reference.css .sec.med: night-2 zemin + sağ üstte altın parıltı
      className={cn(
        BOLUM_SINIFI,
        ctx.ilk && ILK_BOLUM_SINIFI,
        'bg-night-2 bg-[radial-gradient(55%_70%_at_88%_8%,color-mix(in_srgb,var(--color-gold)_8%,transparent),transparent_60%)] text-white',
      )}
    >
      <div className="wrap">
        <MedreseBolumu medreseler={satirlar} noktalar={ilceNoktalari(satirlar)} genelWa={genelWaNumarasi(ctx.ayarlar)} />
      </div>
    </section>
  )
}
