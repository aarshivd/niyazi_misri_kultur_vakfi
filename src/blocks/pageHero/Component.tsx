import { getTranslations } from 'next-intl/server'
import { PageHero } from '@/components/sayfa/PageHero'
import { Button } from '@/components/ui/Button'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import type { BlokProps } from '../baglam'

// Sayfa başlığı (reference.css .phero): görselli (`bg`) ya da desenli (`patx`). Başlık boşsa sayfanın adı kullanılır; ilk düğme altın, ikincisi hayalet.
export async function PageHeroBlogu({ blok, ctx, sonrakiTon }: BlokProps<'pageHero'>) {
  const tNav = await getTranslations({ locale: ctx.dil, namespace: 'nav' })
  const baslik = blok.title ?? ctx.sayfaBasligi
  const ortak = {
    eyebrow: blok.eyebrow?.text,
    title: baslik.text,
    titleOznitelik: dilOznitelikleri(baslik, ctx.dil),
    lead: blok.lead?.text,
    leadOznitelik: blok.lead ? dilOznitelikleri(blok.lead, ctx.dil) : undefined,
    ekmek: [{ ad: tNav('home'), href: '/' }, { ad: ctx.sayfaBasligi.text }],
    // Alt kenardaki solma bir sonraki bloğun zeminine iner.
    solma: sonrakiTon === 'acik' ? ('acik' as const) : ('koyu' as const),
  }
  const dugmeler =
    blok.buttons.length > 0
      ? blok.buttons.map((d, sira) => (
          <Button
            key={sira}
            href={d.href}
            variant={sira === 0 ? 'gold' : 'ghost'}
            {...(sira === 0 ? { iconEnd: 'arrow' as const } : {})}
            {...dilOznitelikleri(d.label, ctx.dil)}
          >
            {d.label.text}
          </Button>
        ))
      : undefined

  return blok.background === 'photo' && blok.image ? (
    <PageHero {...ortak} gorsel={{ image: blok.image, position: 'odak' }}>
      {dugmeler}
    </PageHero>
  ) : (
    <PageHero {...ortak} tur="patx">
      {dugmeler}
    </PageHero>
  )
}
