import type { Metadata } from 'next'
import { hasLocale } from 'next-intl'
import { setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { Button } from '@/components/ui/Button'
import { CategoryLabel, DUYURU_KATEGORILERI } from '@/components/ui/CategoryLabel'
import { DateBadge } from '@/components/ui/DateBadge'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { Glass, GlassDark } from '@/components/ui/Glass'
import { Icon } from '@/components/ui/Icon'
import { IconButton } from '@/components/ui/IconButton'
import { Optional } from '@/components/ui/Optional'
import { Photo } from '@/components/ui/Photo'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Tag } from '@/components/ui/Tag'
import { routing } from '@/i18n/routing'
import { appEnv } from '@/lib/config'
import { AcikSecimler, KoyuSecimler, OrnekPanel } from './etkilesimli'

// Temel bileşenlerin örnek sayfası: yalnızca geliştirme ortamında açılır, aranamaz.
// Metinler test fikstürüdür (arayüz metni değil); görsel ve erişilebilirlik testleri bu sayfayı kullanır.
export const metadata: Metadata = { title: 'Bileşenler', robots: { index: false, follow: false } }

const UZUN =
  'Uzunuzunuzunuzunuzunuzunuzunuzunuzunuzunuzunuzunuzunuzunuzunuzunuzunuzunuzunuzunuzunuzunuzunuzunuzunuz kelime'

export default async function BilesenlerSayfasi({ params }: { params: Promise<{ locale: string }> }) {
  if (appEnv() !== 'development') notFound()
  // Sunucuda dil önekli Link (Button) kullanıldığı için dil istek bağlamına yazılır; aksi hâlde sayfa dinamik kullanıma düşer.
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)

  return (
    <div>
      <section className="bg-night py-16 text-white md:pt-[212px]" data-testid="koyu-bolum">
        <div className="wrap flex flex-col gap-10">
          <SectionHeader
            eyebrow="Koyu zemin"
            title="Bölüm başlığı örneği"
            intro="Giriş metni koyu zeminde beyazın yüzde sekseni ile yazılır."
            tone="dark"
            action={
              <Button href="/programlar" variant="ghost" size="sm" iconEnd="arrow">
                Tümünü gör
              </Button>
            }
          />
          <div className="flex flex-wrap items-center gap-4">
            <Button variant="gold" icon="wa">
              WhatsApp ile Kayıt
            </Button>
            <Button variant="ghost" icon="phone">
              Ara
            </Button>
            <Button variant="gold" size="sm" iconEnd="arrow">
              Detaylar
            </Button>
            <IconButton icon="search" label="Ara" />
            <IconButton icon="menu" label="Menü" />
          </div>
          <KoyuSecimler />
          <div className="flex flex-wrap items-center gap-3">
            <Tag>Hafta içi</Tag>
            <Tag>{UZUN}</Tag>
            <CategoryLabel variant="dtag">Medrese</CategoryLabel>
            <StatusBadge>Kayıtlar açık</StatusBadge>
            <StatusBadge tone="warm">Veli onayıyla</StatusBadge>
          </div>
          <GlassDark className="p-6">
            <Eyebrow>Cam yüzey</Eyebrow>
            <p className="mt-3">Koyu cam yüzey.</p>
          </GlassDark>
          <div className="flex flex-wrap gap-4" aria-label="Tema örnekleri" role="group">
            <div data-testid="zemin-night" className="size-16 bg-night" />
            <div data-testid="zemin-night-2" className="size-16 bg-night-2" />
            <div data-testid="zemin-hero" className="size-16 bg-hero" />
            <div data-testid="zemin-sheet" className="size-16 bg-sheet" />
            <div data-testid="zemin-orto" className="size-16 bg-[rgb(var(--overlay-rgb))]" />
            <div data-testid="kirilim" className="h-[10px] w-16 bg-gold max-md:h-[20px]" />
            <p data-testid="serif" className="font-serif text-xl">
              Playfair
            </p>
          </div>
          <Photo
            src="/varsayilan/medrese.webp"
            alt="Medrese iç mekânı"
            focalX={62}
            focalY={40}
            className="h-[190px] rounded-media"
          />
          <Photo
            src="/varsayilan/yok-boyle-bir-gorsel.webp"
            alt="Bulunamayan görsel"
            className="h-[120px] rounded-media"
          />
        </div>
      </section>

      <section className="bg-mist py-16" data-testid="acik-bolum">
        <div className="wrap flex flex-col gap-10">
          <SectionHeader
            eyebrow="Açık zemin"
            title={UZUN}
            intro={null}
            tone="light"
            action={
              <Button href="/duyurular" variant="line" size="sm" iconEnd="arrow">
                Tümü
              </Button>
            }
          />
          <div className="flex flex-wrap items-center gap-4">
            <Button variant="ink">Koyu düğme</Button>
            <Button variant="line">Çizgili düğme</Button>
            <p className="text-gold-ink" data-testid="altin-murekkep">
              Altın mürekkep
            </p>
          </div>
          <AcikSecimler />
          <Suspense fallback={null}>
            <OrnekPanel />
          </Suspense>
          <div className="flex flex-wrap items-center gap-4">
            <DateBadge gun="27" ay="Eki" dateTime="2026-10-27" />
            <DateBadge gun="27" ay="Eki" dateTime="2026-10-27" kucuk />
            {DUYURU_KATEGORILERI.map((k) => (
              <CategoryLabel key={k} variant="ncat" kategori={k}>
                {k}
              </CategoryLabel>
            ))}
            <CategoryLabel variant="cat">Duyuru</CategoryLabel>
          </div>
          <Glass className="p-6">
            <Eyebrow tone="light">Cam yüzey</Eyebrow>
            <p className="mt-3 flex items-center gap-2">
              <Icon name="clock" /> Açık cam yüzey.
            </p>
          </Glass>
          <Optional value="">{() => <p data-testid="bos">Görünmemeli</p>}</Optional>
          <Optional value="Dolu değer">{(d) => <p data-testid="dolu">{d}</p>}</Optional>
        </div>
      </section>
    </div>
  )
}
