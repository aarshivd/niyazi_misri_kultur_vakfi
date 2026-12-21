import { getTranslations } from 'next-intl/server'
import { Icon } from '@/components/ui/Icon'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { Link } from '@/i18n/navigation'
import { guvenliBolum } from '@/lib/guvenli-bolum'
import { dersler } from '@/lib/queries'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { dersKartiVerisi } from '@/sections/home/ders-verisi'
import { Bolum, baslikKimligi } from '../Bolum'
import type { BlokProps } from '../baglam'
import { DersListesiIstemci } from './DersListesiIstemci'

// Ders listesi (ana sayfa "Haftalık program" kartları, reference.css .card): koyu bölümde sıradaki dersler; tür ve dönem panelde seçilir,
// dönem boşsa 60 günün yaklaşan oturumları. Veri okunamazsa bölüm çizilmez (docs/12 → "Dayanıklı gösterim").
export async function LessonListBlogu({ blok, ctx, sira, ceviriNotu }: BlokProps<'lessonList'>) {
  const veri = await guvenliBolum('sayfa-ders-listesi', async () => (await dersler({ dil: ctx.dil, taslak: ctx.taslak })).map(dersKartiVerisi))
  if (!veri) return null
  const t = await getTranslations({ locale: ctx.dil, namespace: 'home.lessons' })
  const kimlik = blok.title ? baslikKimligi(sira) : undefined
  return (
    <Bolum ton="koyu" dil={ctx.dil} ceviriNotu={ceviriNotu} {...(kimlik ? { baslikId: kimlik } : {})}>
      {blok.title && (
        <SectionHeader
          title={blok.title.text}
          titleOznitelik={dilOznitelikleri(blok.title, ctx.dil)}
          tone="dark"
          titleId={kimlik}
          actionClassName="max-md:hidden"
          action={
            <Link
              href="/programlar"
              className="inline-flex items-center gap-2.5 border-b border-current py-2 text-base leading-[1.6] font-semibold whitespace-nowrap"
            >
              {t('seeAll')}
              <Icon name="arrow" className="size-[18px]" />
            </Link>
          }
        />
      )}
      <DersListesiIstemci an={ctx.an.toISOString()} dersler={veri} tur={blok.type} donem={blok.period} adet={blok.limit} />
    </Bolum>
  )
}
