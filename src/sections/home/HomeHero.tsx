import { getTranslations } from 'next-intl/server'
import type { CSSProperties } from 'react'
import { Button } from '@/components/ui/Button'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { Icon } from '@/components/ui/Icon'
import type { IconAdi } from '@/components/ui/icon-adlari'
import { Photo } from '@/components/ui/Photo'
import { VideoDugmesi } from '@/components/video/VideoDialog'
import { Link } from '@/i18n/navigation'
import type { AnaSayfaDuzeni } from '@/lib/ana-sayfa-duzeni'
import { cn } from '@/lib/cn'
import type { Dil } from '@/lib/diller'
import { gununSozleri } from '@/lib/gunun-sozleri'
import { guvenliOku } from '@/lib/guvenli-bolum'
import * as queries from '@/lib/queries'
import { istanbulGunu } from '@/lib/tarih'
import type { Yerel } from '@/lib/yerel'
import { youtubeKimligi } from '@/lib/youtube'
import type { HomeCtx } from './baglam'
import './Hero.css'
import { HeroHap, type HeroHapProgrami } from './HeroHap'

// Ana gösterim (docs/04-sayfalar/01-ana-sayfa.md → 1; reference.css .hero). `homeSections`'ta değildir: her zaman ilk bölümdür, kökü <section> (id yok).
// Veri: kayıt hapı için programlar, söz kartı için günün sözleri; biri okunamazsa yalnızca o parça çizilmez, ana gösterim durur.

// reference.css .hero-bg::before — `position = tasarim` iken görselin konumu ve yakınlaştırması. Gün batımı: 62% 42% + scale(1.06) (telefonda konum 64% 30%;
// dönüşüm telefonda da kalır: `.h-gunbatimi .hero-bg::before` kuralı telefondaki `transform:none` kuralından daha özgüldür); Mavi saat (.h-mavisaat):
// 58% 40% + scale(1.12), telefonda da aynı.
const TASARIM_KONUMU = {
  gunbatimi: { masaustu: '62% 42%', telefon: '64% 30%' },
  mavisaat: { masaustu: '58% 40%', telefon: '58% 40%' },
} as const
const TASARIM_DONUSUMU = {
  gunbatimi: 'scale-[1.06] origin-[100%_40%]',
  mavisaat: 'scale-[1.12] origin-[100%_40%]',
} as const

const KISAYOLLAR = [
  { href: '/programlar', icon: 'book', baslik: 'lessonsTitle', metin: 'lessonsText' },
  {
    href: '/kayit-ve-iletisim?program=kuran#kayit',
    icon: 'mushaf',
    baslik: 'quranTitle',
    metin: 'quranText',
  },
  { href: '/medreseler', icon: 'mosque', baslik: 'madrasasTitle', metin: 'madrasasText' },
  {
    href: '/kayit-ve-iletisim?program=universite#kayit',
    icon: 'users',
    baslik: 'youthTitle',
    metin: 'youthText',
  },
] as const satisfies readonly { href: string; icon: IconAdi; baslik: string; metin: string }[]

// Seçili dilde olmayan (Türkçeye düşen) metin kendi dil işaretiyle sarılır; Arapça sayfada Türkçe metin ayrıca soldan sağa yazılır.
function dilOznitelikleri(y: Yerel<string>, dil: Dil): { lang?: string; dir?: 'ltr' } {
  if (y.lang === dil) return {}
  return dil === 'ar' ? { lang: y.lang, dir: 'ltr' } : { lang: y.lang }
}

export async function HomeHero({
  dil,
  taslak,
  an,
  gorunum,
  ayarlar,
  heroFade,
}: HomeCtx & { heroFade: AnaSayfaDuzeni['heroFade'] }) {
  const t = await getTranslations({ locale: dil, namespace: 'home.hero' })
  const tPrayer = await getTranslations({ locale: dil, namespace: 'prayer' })

  const [programlar, sozler] = await Promise.all([
    guvenliOku('ana-gosterim-programlar', () => queries.programlar({ dil, taslak }), []),
    guvenliOku('ana-gosterim-soz', () => queries.gununSozleri({ dil, taslak }), []),
  ])

  // İstemci hapına yalnızca dar, izin listeli alanlar (iletişim, görsel, metin gövdesi yok); `order` sırasıyla.
  const hapProgramlari: HeroHapProgrami[] = [...programlar]
    .sort((a, b) => a.order - b.order)
    .map((p) => ({
      key: p.key,
      tabLabel: p.tabLabel.text,
      tabLabelLang: p.tabLabel.lang,
      status: p.status,
      deadline: p.deadline,
    }))

  const soz = gununSozleri(sozler, istanbulGunu(an), dil).hero
  const filmVar = youtubeKimligi(ayarlar.promoVideo) !== null

  const { hero, heroTone } = gorunum
  const tasarim = hero.position === 'tasarim'
  const stil = {
    '--hero-fade': heroFade === 'night' ? 'var(--color-night)' : 'var(--color-night-2)',
    '--hero-overlay-k': hero.overlay / 60,
  } as CSSProperties

  return (
    <section
      style={stil}
      className="relative isolate z-[2] flex flex-col bg-hero pt-[60px] text-white max-md:-mt-[60px] md:pt-[148px] lg:min-h-[880px]"
    >
      <div aria-hidden="true" className="absolute inset-0 -z-20 overflow-hidden">
        <div className={cn('size-full', tasarim && TASARIM_DONUSUMU[heroTone])}>
          <Photo
            src={hero.image.url}
            alt={hero.image.alt}
            focalX={hero.image.focalX} blur={hero.image.blurDataURL}
            focalY={hero.image.focalY}
            tasarimKonumu={tasarim ? TASARIM_KONUMU[heroTone] : undefined}
            priority
            sizes="100vw"
            className="size-full"
          />
        </div>
      </div>
      <div aria-hidden="true" className="hero-ort absolute inset-0 -z-10" />

      <div className="flex flex-1 items-center">
        <div className="wrap grid grid-cols-1 pt-[26px] pb-[22px] md:gap-10 md:pt-10 md:pb-10 lg:grid-cols-[minmax(0,1fr)_410px] lg:items-center lg:gap-14 lg:pt-5">
          <div className="min-w-0">
            <HeroHap programlar={hapProgramlari} an={an.toISOString()} />
            <Eyebrow>{t('eyebrow')}</Eyebrow>
            <h1 className="mt-4 font-serif text-[46px] leading-[1.06] font-semibold tracking-[-.012em] wrap-anywhere md:mt-6 md:text-[84px] lg:text-[104px] rtl:leading-[1.35]">
              {t('titleStart')} <em className="text-gold not-italic">{t('titleAccent')}</em>
            </h1>
            <p className="mt-4 max-w-[590px] text-[16.5px] text-pretty leading-[1.62] text-white/88 wrap-anywhere md:mt-[34px] md:text-[20px]">
              {t('lead')}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3.5 md:mt-[42px] md:gap-[30px]">
              <Button href="/vakfimiz" iconEnd="arrow" className="max-md:h-[54px] max-md:w-full">
                {t('about')}
              </Button>
              {filmVar && (
                <VideoDugmesi
                  url={ayarlar.promoVideo}
                  ariaLabel={t('filmLabel')}
                  className="group inline-flex items-center gap-3.5 text-[17px] font-semibold text-white"
                >
                  <span className="grid size-12 flex-none place-items-center rounded-full border-[1.5px] border-white/72 bg-white/7 backdrop-blur-[6px] transition-colors duration-200 group-hover:bg-white/18 motion-reduce:transition-none md:size-[58px]">
                    <Icon name="play" fill className="size-[18px] translate-x-[3px]" />
                  </span>
                  {t('film')}
                </VideoDugmesi>
              )}
            </div>
          </div>

          {soz && (
            <figure className="hero-soz m-0 max-md:hidden md:max-w-[520px] lg:max-w-none">
              <span aria-hidden="true" className="hero-soz__isaret">
                “
              </span>
              <blockquote>
                {soz.tur === 'ayet' && soz.soz.arabicText ? (
                  <p
                    lang="ar"
                    dir="rtl"
                    className="mt-3.5 font-serif text-[31px] leading-[1.28] font-medium text-pretty wrap-anywhere"
                  >
                    {soz.soz.arabicText}
                  </p>
                ) : (
                  <p
                    {...dilOznitelikleri(soz.soz.text, dil)}
                    className="mt-3.5 line-clamp-6 font-serif text-[31px] leading-[1.28] font-medium italic text-pretty wrap-anywhere rtl:not-italic"
                  >
                    {soz.soz.text.text}
                  </p>
                )}
              </blockquote>
              {soz.soz.source && (
                <cite
                  {...dilOznitelikleri(soz.soz.source, dil)}
                  className="hero-soz__kaynak wrap-anywhere"
                >
                  — {soz.soz.source.text}
                </cite>
              )}
              <div className="hero-soz__alt">
                <span className="wrap-anywhere">
                  {soz.tur === 'ayet' ? t('ayahLabel') : t('quoteLabel')}
                </span>
                <a
                  href={soz.tur === 'ayet' ? '#vakitler' : '#vecize'}
                  aria-label={soz.tur === 'ayet' ? tPrayer('title') : t('quoteLink')}
                  className="-m-3 inline-flex size-11 flex-none items-center justify-center"
                >
                  <Icon name="arrow" className="size-[18px]" />
                </a>
              </div>
            </figure>
          )}
        </div>
      </div>

      <div className="relative z-[2] pb-[26px] md:pb-10 lg:-mb-[92px] lg:pb-0">
        <div className="wrap">
          <nav className="hero-hizli" aria-label={t('quickLabel')}>
            {KISAYOLLAR.map((k) => (
              <Link key={k.icon} href={k.href} className="hero-hizli__oge">
                <span className="hero-hizli__simge">
                  <Icon name={k.icon} />
                </span>
                <span className="hero-hizli__metin">
                  <b>{t(`quick.${k.baslik}`)}</b>
                  <small>{t(`quick.${k.metin}`)}</small>
                </span>
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </section>
  )
}
