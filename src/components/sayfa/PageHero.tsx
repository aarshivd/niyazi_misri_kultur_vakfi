import type { CSSProperties, ReactNode } from 'react'
import { Desen } from '@/components/ui/Desen'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { Photo } from '@/components/ui/Photo'
import { cn } from '@/lib/cn'
import type { PublicGorunum } from '@/lib/public-dto'
import { Breadcrumb, type EkmekOgesi } from './Breadcrumb'

export type SayfaGorselYuvasi = 'aboutHero' | 'programsHero' | 'madrasasHero' | 'registrationHero'

// reference.css .bg-vakif / .bg-prog / .bg-med / .bg-ilet: `position = tasarim` iken görselin konumu (masaüstü ve telefonda aynı).
const TASARIM_KONUMLARI: Record<SayfaGorselYuvasi, { masaustu: string; telefon: string }> = {
  aboutHero: { masaustu: '64% 56%', telefon: '64% 56%' },
  programsHero: { masaustu: '100% 70%', telefon: '100% 70%' },
  madrasasHero: { masaustu: '66% 70%', telefon: '66% 70%' },
  registrationHero: { masaustu: '78% 46%', telefon: '78% 46%' },
}

type Ortak = {
  eyebrow?: string
  title: string
  lead?: string
  /** Giriş metni Türkçeye düşmüşse `dilOznitelikleri(...)` çıktısı (`lang="tr"`, Arapçada `dir="ltr"`). */
  leadOznitelik?: { lang?: string; dir?: 'ltr' | 'rtl' }
  ekmek: readonly EkmekOgesi[]
  /** Düğmeler (`.acts`). */
  children?: ReactNode
  /** Altındaki bölümün zemini: alt kenardaki solma bu renge iner (öntanımlı koyu zemin). */
  solma?: 'koyu' | 'acik'
  /** Başlık Türkçeye düşmüşse `dilOznitelikleri(...)` çıktısı (`lang="tr"`, Arapçada `dir="ltr"`). */
  titleOznitelik?: { lang?: string; dir?: 'ltr' | 'rtl' }
  /** Duyuru ayrıntısı (reference.css `.art-h`): başlık 60 px (telefon 34), en çok 920 px; eyebrow ve giriş yerine `meta` satırı. */
  makale?: boolean
  /** Başlığın altındaki meta satırı (reference.css `.art-meta`): kategori hapı · tarih · okuma süresi. */
  meta?: ReactNode
}

type Props =
  | (Ortak & {
      tur?: 'bg'
      /** Görünüm ve düzen yuvası; Sayfalar bloğunda (kendi görseli, `position: 'odak'`) verilmez. */
      yuva?: SayfaGorselYuvasi
      gorsel: PublicGorunum['pageImages'][SayfaGorselYuvasi]
    })
  | (Ortak & { tur: 'patx' })
  | (Ortak & { tur: 'split'; sag: ReactNode })

// reference.css .phero: sayfa başlığı. `bg` fotoğraflı (Görünüm ve düzen → sayfa görselleri), `patx` desenli, `split` sağda ek sütunlu.
// Masaüstünde üst çubuk üstüne biner (padding-top 148 = şerit 44 + çubuk 104); telefonda yapışkan çubuğun (60 px) altına girer.
export function PageHero(props: Props) {
  const { eyebrow, title, lead, leadOznitelik, ekmek, children, solma = 'koyu', titleOznitelik, makale = false, meta } = props
  const tur = props.tur ?? 'bg'
  return (
    <section
      style={
        { '--fade': solma === 'acik' ? 'var(--color-mist)' : 'var(--color-night)' } as CSSProperties
      }
      className={cn(
        'relative isolate z-[2] flex flex-col justify-end pt-24 text-white max-md:-mt-[60px] md:pt-[150px] lg:pt-[148px]',
        tur === 'bg' && 'bg-hero lg:min-h-[560px]',
        tur === 'patx' && 'bg-night-2 lg:min-h-[500px]',
        tur === 'split' && 'bg-night-2 lg:min-h-[640px]',
      )}
    >
      {tur === 'bg' && 'gorsel' in props && (
        <div className="absolute inset-0 -z-20">
          <Photo
            src={props.gorsel.image.url}
            alt={props.gorsel.image.alt}
            focalX={props.gorsel.image.focalX} blur={props.gorsel.image.blurDataURL}
            focalY={props.gorsel.image.focalY}
            tasarimKonumu={
              props.gorsel.position === 'tasarim' && props.yuva ? TASARIM_KONUMLARI[props.yuva] : undefined
            }
            priority
            sizes="100vw"
            className="size-full"
          />
        </div>
      )}
      {tur !== 'bg' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-20 bg-[radial-gradient(48%_90%_at_88%_10%,color-mix(in_srgb,var(--color-gold)_15%,transparent),transparent_62%)] rtl:bg-[radial-gradient(48%_90%_at_12%_10%,color-mix(in_srgb,var(--color-gold)_15%,transparent),transparent_62%)]"
        />
      )}
      {/* reference.css .pat: `patx` ve `split` başlıklarında soluk altın örüntü (.phero.patx .pat .08); alt kenardaki solma örtüsünün altında kalır */}
      {tur !== 'bg' && (
        <div aria-hidden="true" className="absolute inset-0 -z-[15]">
          <Desen acik={tur === 'patx'} />
        </div>
      )}
      <div
        aria-hidden="true"
        className={cn(
          'absolute inset-0 -z-10',
          tur === 'bg'
            ? 'phero-ort'
            : tur === 'patx'
              ? 'phero-ort-duz phero-ort-patx'
              : 'phero-ort-duz phero-ort-split',
        )}
      />
      <div
        className={cn(
          'wrap pb-9 md:pb-[72px]',
          tur === 'split' &&
            'lg:grid lg:grid-cols-[minmax(0,1fr)_440px] lg:items-end lg:gap-[72px]',
        )}
      >
        <div>
          <Breadcrumb ogeler={ekmek} />
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <h1
            {...titleOznitelik}
            className={cn(
              'font-serif font-semibold leading-[1.04] tracking-[-.012em] wrap-anywhere',
              makale
                ? 'max-w-[920px] text-[34px] md:text-[60px]'
                : 'mt-3.5 text-[44px] md:mt-[18px] md:text-[64px] lg:text-[80px]',
            )}
          >
            {title}
          </h1>
          {meta && <div className="mt-[22px] flex flex-wrap items-center gap-3.5 text-[15px] text-white/78">{meta}</div>}
          {lead && (
            <p
              {...leadOznitelik}
              className="mt-3.5 max-w-[660px] wrap-anywhere text-[16.5px] leading-[1.6] text-white/86 md:mt-[22px] md:text-[19.5px]"
            >
              {lead}
            </p>
          )}
          {children && (
            <div className="mt-[22px] flex flex-wrap gap-4 md:mt-[34px] [&>*]:max-md:h-[54px] [&>*]:max-md:flex-[1_1_100%]">
              {children}
            </div>
          )}
        </div>
        {tur === 'split' && 'sag' in props && (
          <div className="mt-7 md:mt-[72px] lg:mt-0">{props.sag}</div>
        )}
      </div>
    </section>
  )
}
