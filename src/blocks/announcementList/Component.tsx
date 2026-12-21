import { getTranslations } from 'next-intl/server'
import { Icon } from '@/components/ui/Icon'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { Link } from '@/i18n/navigation'
import { guvenliBolum } from '@/lib/guvenli-bolum'
import { duyuruListesi } from '@/lib/queries'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { DuyuruKarti } from '@/sections/duyurular/DuyuruKarti'
import { duyuruKarti } from '@/sections/duyurular/duyuru-verisi'
import { Bolum, baslikKimligi } from '../Bolum'
import type { BlokProps } from '../baglam'

// Duyuru listesi (reference.css .ncard): açık bölümde en yeni duyurular; kategori panelde seçilir. "Tüm duyurular" bağlantısı telefonda da görünür
// (tasarımda yalnızca #dersler bölümünün bağlantısı telefonda gizlenir). Veri okunamazsa ya da duyuru yoksa bölüm çizilmez.
export async function AnnouncementListBlogu({ blok, ctx, sira, ceviriNotu }: BlokProps<'announcementList'>) {
  const kartlar = await guvenliBolum('sayfa-duyuru-listesi', async () =>
    (await duyuruListesi({ dil: ctx.dil, taslak: ctx.taslak }, blok.limit, blok.category ?? undefined)).map(duyuruKarti),
  )
  if (!kartlar || kartlar.length === 0) return null
  const t = await getTranslations({ locale: ctx.dil, namespace: 'announcements' })
  const kimlik = blok.title ? baslikKimligi(sira) : undefined
  return (
    <Bolum ton="acik" dil={ctx.dil} ceviriNotu={ceviriNotu} {...(kimlik ? { baslikId: kimlik } : {})}>
      {blok.title && (
        <SectionHeader
          title={blok.title.text}
          titleOznitelik={dilOznitelikleri(blok.title, ctx.dil)}
          tone="light"
          titleId={kimlik}
          action={
            <Link
              href="/duyurular"
              className="inline-flex min-h-11 items-center gap-2.5 border-b border-current py-2 text-base font-semibold whitespace-nowrap"
            >
              {t('all')}
              <Icon name="arrow" className="size-[18px]" />
            </Link>
          }
        />
      )}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-[22px] lg:grid-cols-3">
        {kartlar.map((k) => (
          <DuyuruKarti key={k.slug} kart={k} />
        ))}
      </div>
    </Bolum>
  )
}
