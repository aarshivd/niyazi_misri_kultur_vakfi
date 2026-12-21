'use client'

// Ana sayfa "Haftalık program" bölümünün etkileşimli kısmı (reference.css .sec-hd + .ctrl + .cards + .agenda-more).
// Dönem ve tür seçimi bileşen durumudur (adrese yazılmaz); ilçe filtresi yoktur. Oturumlar sunucuyla aynı saf fonksiyonla (`siradakiOturumlar`)
// hesaplanır; ilk çizim sunucunun anıyla yapılır, bağlanınca tarayıcının şimdisine geçilir (`useSimdi`).
// Fragment döner: `.ctrl` yapışkan olduğundan kapsayıcısı `.wrap` kalmalıdır (reference.css'teki gibi).
import { useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Icon } from '@/components/ui/Icon'
import type { IconAdi } from '@/components/ui/icon-adlari'
import { DateBadge } from '@/components/ui/DateBadge'
import { FilterChip } from '@/components/ui/FilterChip'
import { Optional } from '@/components/ui/Optional'
import { Photo } from '@/components/ui/Photo'
import { Segmented, type SecimSecenegi } from '@/components/ui/Segmented'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/cn'
import { haftaAraligi, siradakiOturumlar, type Donem, type Oturum } from '@/lib/ders-takvimi'
import type { Dil } from '@/lib/diller'
import {
  ayAraligiMetni,
  donemlikZamanMetni,
  dersTakvimAdresi,
  tumuTakvimYolu,
  haftaAraligiMetni,
  oturumGunAnahtari,
  rozetParcalari,
  type DersKartiVerisi,
} from './ders-verisi'
import { useSimdi } from './useSimdi'

type TurAnahtari = 'tumu' | 'umumi' | 'mahalle' | 'genclik' | 'kuran'
const TURLER: readonly TurAnahtari[] = ['tumu', 'umumi', 'mahalle', 'genclik', 'kuran']
const DONEMLER: readonly Donem[] = ['haftalik', 'aylik', 'donemlik']
const KART_ADEDI = 3

// Bilinen ders türleri (etiket anahtarı); bilinmeyen tür için etiket çizilmez.
const TUR_ETIKETI = { umumi: true, mahalle: true, genclik: true, kuran: true } as const

type Props = {
  /** Sunucunun "şimdi"si (ISO); ilk çizim bununla yapılır. */
  an: string
  dersler: readonly DersKartiVerisi[]
  /** Site ayarları `educationTerm` ("2026–2027"); boşsa dönemlik bilgi satırı çizilmez. */
  egitimDonemi: string
}

export function DersKartlari({ an: anIso, dersler, egitimDonemi }: Props) {
  const t = useTranslations()
  const dil = useLocale() as Dil
  const an = useSimdi(anIso)
  const [donem, setDonem] = useState<Donem>('haftalik')
  const [tur, setTur] = useState<TurAnahtari>('tumu')

  const oturumlar = useMemo(
    () => siradakiOturumlar(dersler, an, { donem, tur: tur === 'tumu' ? undefined : tur, adet: KART_ADEDI }),
    [dersler, an, donem, tur],
  )

  const bilgiSatiri = useMemo(() => {
    if (donem === 'haftalik') {
      const h = haftaAraligi(an)
      return t('periods.weekCaption', { range: haftaAraligiMetni(h.baslangic, h.bitis, dil) })
    }
    if (donem === 'aylik') return t('periods.monthCaption', { months: ayAraligiMetni(oturumlar.map((o) => o.gun), an, dil) })
    return egitimDonemi.trim() ? t('periods.termCaption', { term: egitimDonemi.trim() }) : null
  }, [donem, an, dil, oturumlar, egitimDonemi, t])

  const donemSecenekleri: SecimSecenegi<Donem>[] = DONEMLER.map((d) => ({ value: d, label: t(`periods.${d}`) }))

  return (
    <>
      <SectionHeader
        tone="dark"
        titleId="dersler-baslik"
        eyebrow={t('home.lessons.eyebrow')}
        title={t('home.lessons.title')}
        intro={t('home.lessons.lead')}
        action={<Segmented secenekler={donemSecenekleri} value={donem} onChange={setDonem} ariaLabel={t('periods.groupLabel')} className="max-md:flex max-md:w-full" />}
      />

      {/* reference.css .ctrl: telefonda yapışkan (üst çubuğun altında, 60 px), yarı saydam zeminli */}
      <div className="relative z-[3] mb-[18px] flex flex-wrap items-center justify-between gap-x-6 gap-y-2 max-md:sticky max-md:top-[60px] max-md:z-[6] max-md:-mx-5 max-md:border-b max-md:border-white/8 max-md:bg-night/90 max-md:px-5 max-md:py-2.5 max-md:backdrop-blur-[14px] md:mb-[34px] md:gap-y-3.5">
        <div role="group" aria-label={t('home.lessons.typeLabel')} className="-my-1 flex w-full gap-2 overflow-x-auto py-1 [scrollbar-width:none] md:w-auto md:flex-wrap md:gap-3 md:overflow-visible [&::-webkit-scrollbar]:hidden">
          {TURLER.map((k) => (
            <FilterChip key={k} on={tur === k} onClick={() => setTur(k)}>
              {t(`lessonTypes.filter.${k}`)}
            </FilterChip>
          ))}
        </div>
        <Optional value={bilgiSatiri}>
          {(metin) => (
            <p className="relative flex items-center gap-2.5 text-[13px] text-white/74 wrap-anywhere md:text-[15px]">
              <Icon name="cal" className="size-[18px] text-gold" />
              <span className="min-w-0">{metin}</span>
            </p>
          )}
        </Optional>
      </div>

      <div aria-live="polite" className="relative grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-7 lg:grid-cols-3">
        {oturumlar.length === 0 ? (
          /* reference.css .empty */
          <div className="col-span-full rounded-3xl border border-dashed border-white/24 p-11 text-center text-white/80">
            <p className="wrap-anywhere">{t('home.lessons.empty')}</p>
            <div className="mt-3">
              <TumunuGor href="/programlar">{t('home.lessons.seeAll')}</TumunuGor>
            </div>
          </div>
        ) : (
          oturumlar.map((o) => <DersKarti key={`${o.ders.slug}-${o.gun}`} oturum={o} dil={dil} />)
        )}
      </div>

      {/* reference.css .more.agenda-more: tasarımda masaüstünde de görünür (.more'un display'i .m-only'yi geçer); telefonda 16 px üst boşluk */}
      {oturumlar.length > 0 && donem === 'haftalik' && (
        <div className="mt-4 md:mt-0">
          <TumunuGor href="/programlar">{t('home.lessons.allWeek')}</TumunuGor>
        </div>
      )}
    </>
  )
}

// reference.css .more: altı çizgili "Tümü →" bağlantısı
function TumunuGor({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 border-b border-current py-2 text-[16px] font-semibold whitespace-nowrap text-white">
      {children}
      <Icon name="arrow" className="size-[18px]" />
    </Link>
  )
}

// Sayfalar `lessonList` bloğu da aynı kartı kullanır.
export function DersKarti({ oturum, dil }: { oturum: Oturum<DersKartiVerisi>; dil: Dil }) {
  const t = useTranslations()
  const { ders, gun, saat } = oturum
  const rozet = rozetParcalari(gun, dil)
  const donemlik = ders.period === 'donemlik'
  const zaman = donemlik
    ? donemlikZamanMetni(ders)
    : [t(`days.long.${oturumGunAnahtari(gun)}`), saat].filter(Boolean).join(' · ')
  const turEtiketi = ders.type in TUR_ETIKETI ? t(`lessonTypes.label.${ders.type as keyof typeof TUR_ETIKETI}`) : null
  const ayrinti = `/programlar?ders=${encodeURIComponent(ders.slug)}`

  return (
    // reference.css .card: telefonda yatay satır (foto 104 px), ≥701 px'te dikey kart
    <article className="relative flex flex-row overflow-hidden rounded-[18px] bg-white text-ink shadow-[0_14px_30px_rgba(0,0,0,.3)] transition-transform duration-[250ms] motion-reduce:transition-none md:flex-col md:rounded-3xl md:shadow-card md:hover:-translate-y-1 motion-reduce:md:hover:translate-y-0">
      {/* .card-ph */}
      <div className="relative min-h-[122px] flex-none basis-[104px] self-stretch md:h-[214px] md:min-h-0 md:basis-auto md:self-auto">
        <Photo
          src={ders.gorsel?.url}
          alt={ders.gorsel?.alt ?? ''}
          focalX={ders.gorsel?.focalX} blur={ders.gorsel?.blurDataURL}
          focalY={ders.gorsel?.focalY}
          sizes="(min-width: 1101px) 440px, (min-width: 701px) 50vw, 104px"
          className="size-full"
        />
        {/* .card-ph .dbadge: telefonda 52 px (kucuk), masaüstünde 80 px */}
        <DateBadge
          kucuk
          gun={rozet.gun}
          ay={rozet.ay}
          dateTime={gun}
          className="absolute start-2.5 top-2.5 rounded-[11px]! shadow-[0_10px_24px_rgba(0,0,0,.2)] md:start-[22px] md:top-[22px] md:w-20 md:rounded-badge! md:pt-3 md:pb-[11px] [&>b]:mt-1 [&>b]:text-[11.5px] [&>b]:leading-[1.2] md:[&>b]:text-[15px] md:[&>span]:text-[15px]"
        />
        <Optional value={turEtiketi}>
          {(etiket) => (
            /* .ctag: telefonda gizli (.ltype gösterilir) */
            <span className="absolute end-[18px] top-5 hidden h-8 items-center rounded-full border border-white/28 bg-hero/55 px-3.5 text-[13.5px] font-semibold text-white backdrop-blur-[10px] md:inline-flex">
              {etiket}
            </span>
          )}
        </Optional>
      </div>

      {/* .card-bd */}
      <div className="flex min-w-0 flex-1 flex-col gap-1 px-3.5 pt-[13px] pb-3 md:gap-2.5 md:px-7 md:pt-[26px] md:pb-[22px]">
        <Optional value={turEtiketi}>
          {(etiket) => <span className="block text-[11.5px] font-bold tracking-[.12em] text-gold-ink uppercase wrap-anywhere md:hidden">{etiket}</span>}
        </Optional>
        <h3 {...(ders.baslikDili !== dil ? { lang: ders.baslikDili, ...(dil === 'ar' ? { dir: 'ltr' as const } : {}) } : {})} className="me-[34px] mb-0.5 line-clamp-2 text-balance font-sans text-base leading-[1.3] font-semibold tracking-[-.006em] wrap-anywhere md:me-0 md:mb-1 md:text-[22px]">
          {ders.title.text}
        </h3>
        <Optional value={ders.yerEtiketi}>
          {(yer) => <Meta icon="pin">{yer}</Meta>}
        </Optional>
        <Optional value={zaman}>{(z) => <Meta icon="clock">{z}</Meta>}</Optional>

        {/* .card-ft: telefonda sağ üstte yalnızca takvim düğmesi; masaüstünde alt çizgili satır */}
        <div className="flex items-center justify-between max-md:absolute max-md:end-2.5 max-md:top-2.5 md:mt-auto md:border-t md:border-ink/9 md:pt-4">
          <Link href={ayrinti} className="hidden items-center gap-2 font-semibold md:inline-flex">
            {t('actions.details')}
            <Icon name="arrow" className="size-[18px]" />
          </Link>
          <a
            href={dersTakvimAdresi(oturum, dil)}
            aria-label={t('actions.addToCalendarLabel', { title: ders.title.text })}
            className="relative z-[2] grid size-9 flex-none place-items-center rounded-full border border-ink/14 text-ink transition-colors duration-200 before:absolute before:-inset-1 before:content-[''] hover:border-ink motion-reduce:transition-none md:size-11"
          >
            <Icon name="calplus" className="size-[18px]" />
          </a>
        </div>
      </div>

      {/* Telefonda "Detaylar" görünmez; kartın her yeri ayrıntıya götürür (esnetilmiş bağlantı). */}
      <Link href={ayrinti} aria-label={`${ders.title.text} · ${t('actions.details')}`} className="absolute inset-0 z-[1] md:hidden" />
    </article>
  )
}

// reference.css .meta: simge + tek satır metin (taşan kesilir)
function Meta({ icon, children }: { icon: 'pin' | 'clock'; children: ReactNode }) {
  return (
    <p className="flex items-center gap-[7px] text-[13.5px] text-ink-2 md:gap-[9px] md:text-[16px]">
      <Icon name={icon} className="size-[15px] text-gold-ink md:size-[18px]" />
      <span className="line-clamp-1 min-w-0 wrap-anywhere">{children}</span>
    </p>
  )
}

// "Takvime Abone Ol": ilk çizimde alan bilinmez (sayfa statik/ISR; host okunmaz); bağlanınca `webcal://<alan>/api/takvim/tumu.ics` kurulur.
// Düğme sınıfları Button'ın `ghost`/`gold` + `md` hâlidir (Button sayfa içi adresi dil önekiyle yazar; API adresine önek eklenmemeli).
// Ana sayfa bandında hayalet (öntanımlı, takvim simgesi başta), Programlar bandında altın (sonda ok simgesi; tasarım: .btn-gold + #i-arrow).
export function TakvimeAboneOl({
  children,
  variant = 'ghost',
  iconEnd,
}: {
  children: ReactNode
  variant?: 'ghost' | 'gold'
  /** Metnin sonundaki simge; altın varyantta öntanımlı `arrow` (RTL'de aynalanır). */
  iconEnd?: IconAdi
}) {
  // Sunucu ve ilk hidrasyon çizimi alansız adres (getServerSnapshot), sonra tarayıcının alanı.
  const alan = useSyncExternalStore(
    () => () => {},
    () => window.location.host,
    () => '',
  )
  const dil = useLocale() as Dil
  const href = alan ? `webcal://${alan}${tumuTakvimYolu(dil)}` : tumuTakvimYolu(dil)
  const son = iconEnd ?? (variant === 'gold' ? 'arrow' : undefined)
  return (
    <a
      href={href}
      className={cn(
        'inline-flex items-center justify-center gap-3 rounded-full border px-[30px] font-sans text-[17px] leading-none font-semibold whitespace-nowrap',
        variant === 'gold'
          ? 'border-transparent bg-gold text-on-gold shadow-[0_12px_30px_color-mix(in_srgb,var(--color-gold)_28%,transparent),inset_0_1px_0_rgba(255,255,255,.4)] hover:bg-gold-hi'
          : 'border-white/50 bg-white/5 text-white hover:bg-white/14',
        'h-[52px] w-full transition-[background-color,transform] duration-200 ease-in-out md:h-[58px] md:w-auto md:hover:-translate-y-px motion-reduce:transition-none motion-reduce:hover:transform-none',
      )}
    >
      {variant === 'ghost' && <Icon name="calplus" className="size-[19px]" />}
      {children}
      {son && <Icon name={son} className="size-[19px]" />}
    </a>
  )
}
