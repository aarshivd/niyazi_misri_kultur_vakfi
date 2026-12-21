// Ana sayfa · 4. Haftalık program (#dersler, .sec.dark) — docs/04-sayfalar/01-ana-sayfa.md. Sunucu bileşeni: dersleri okur, dar veriye
// çevirir; dönem/tür seçimi ve kartlar istemci bileşeninde (`DersKartlari`). Altta "Tüm Program Takvimine Göz Atın" bandı.
import { getTranslations } from 'next-intl/server'
import { Button } from '@/components/ui/Button'
import { Photo } from '@/components/ui/Photo'
import { TakvimBandi } from '@/components/sayfa/TakvimBandi'
import { cn } from '@/lib/cn'
import { guvenliBolum } from '@/lib/guvenli-bolum'
import { dersler } from '@/lib/queries'
import { BOLUM_SINIFI, ILK_BOLUM_SINIFI, type HomeCtx } from './baglam'
import { DersKartlari, TakvimeAboneOl } from './DersKartlari'
import { dersKartiVerisi } from './ders-verisi'
import './Lessons.css'

export async function HomeLessons(ctx: HomeCtx) {
  const veri = await guvenliBolum('dersler', async () => (await dersler({ dil: ctx.dil, taslak: ctx.taslak })).map(dersKartiVerisi))
  if (!veri) return null
  const t = await getTranslations()
  const salon = ctx.gorunum.pageImages.homeLessonsImage
  const bant = ctx.gorunum.pageImages.bandImage

  return (
    <section id="dersler" aria-labelledby="dersler-baslik" className={cn('bg-night text-white', BOLUM_SINIFI, ctx.ilk && ILK_BOLUM_SINIFI)}>
      {/* reference.css .salon: sağ üst (RTL'de sol üst; fotoğraf aynalanmaz, docs/07), %66 genişlik, 600 px; telefonda tam genişlik, 380 px, yarı saydam */}
      <div aria-hidden="true" className="absolute end-0 top-0 h-[380px] w-full opacity-50 md:h-[600px] md:w-[66%] md:opacity-100">
        <div className="absolute inset-0">
          <Photo
            src={salon.image.url}
            alt=""
            focalX={salon.image.focalX} blur={salon.image.blurDataURL}
            focalY={salon.image.focalY}
            tasarimKonumu={salon.position === 'tasarim' ? { masaustu: 'right top', telefon: 'right top' } : undefined}
            sizes="(min-width: 701px) 66vw, 100vw"
            className="size-full"
          />
        </div>
        <div className="ders-salon-ort" />
        {/* İlk görünür bölümse görselin üst kenarı sert çizgi bırakmasın: ana gösterimin alt geçiş renginden saydama (docs/12 → "Ana sayfa bölümleri" madde 3) */}
        {ctx.ilk && <div className="absolute inset-x-0 top-0 h-32 bg-[linear-gradient(180deg,var(--hero-fade,var(--color-night)),transparent)]" />}
      </div>

      <div className="wrap">
        <DersKartlari an={ctx.an.toISOString()} dersler={veri} egitimDonemi={ctx.ayarlar.educationTerm} />

        <TakvimBandi baslik={t('home.lessons.bandTitle')} metin={t('home.lessons.bandText')} gorsel={bant}>
          <Button href="/programlar" iconEnd="arrow" className="max-md:h-[52px] max-md:w-full">
            {t('home.lessons.bandCalendar')}
          </Button>
          <TakvimeAboneOl>{t('actions.subscribeCalendar')}</TakvimeAboneOl>
        </TakvimBandi>
      </div>
    </section>
  )
}
