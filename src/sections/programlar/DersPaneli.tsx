'use client'

// `?ders=<kısa-ad>` paneli (docs/04-sayfalar/04-programlar.md → "Ders paneli"). Masaüstünde sağdan 500 px, telefonda alttan; iskelet `DetailPanel`
// (diyalog, odak hapsi, Esc, geri tuşu). Kullanan bileşen `<Suspense fallback={null}>` içinde olmalı (`useQueryPanel` → `useSearchParams`).
// Tarih satırı sıradaki oturumu gösterir ve değişiklik notu ("29 Ekim yerine") YALNIZCA burada görünür.
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { DetailPanel } from '@/components/panel/DetailPanel'
import { useQueryPanel } from '@/components/panel/useQueryPanel'
import { Icon } from '@/components/ui/Icon'
import type { IconAdi } from '@/components/ui/icon-adlari'
import { cn } from '@/lib/cn'
import type { Dil } from '@/lib/diller'
import { paylas } from '@/lib/share'
import { useSimdi } from '@/sections/home/useSimdi'
import { dersWhatsappMesaji, panelEylemleri, panelTarihi } from './panel-verisi'
import type { ProgramDersi } from './program-verisi'
import { YerelParcalar } from './YerelParcalar'

export type DersPaneliProps = {
  dersler: readonly ProgramDersi[]
  /** Sunucunun "şimdi"si (ISO); panelin sıradaki oturumu bununla hesaplanır, bağlanınca `useSimdi` tarayıcı saatine geçer. */
  an: string
}

// Bilinen ders türleri: etiket anahtarı + nokta rengi (reference.css .ty-umumi … ; belirteçler design/tailwind-theme.css). Bilinmeyen tür: etiket yok.
const TUR_NOKTASI = {
  umumi: 'before:bg-type-umumi',
  mahalle: 'before:bg-type-mahalle',
  genclik: 'before:bg-type-genclik',
  kuran: 'before:bg-type-kuran',
} as const
type BilinenTur = keyof typeof TUR_NOKTASI

const GERI_BILDIRIM_MS = 2500

// reference.css .dr-acts a/button (+ .pri): 50 px, 14 px köşe, 15 px yazı. Sabit yükseklik yerine min-h: uzun çeviri sarılabilir.
const EYLEM_SINIFI =
  'inline-flex min-h-[50px] min-w-0 items-center justify-center gap-[9px] rounded-[14px] border px-3 py-2 text-center text-[15px] leading-tight font-semibold transition-colors duration-200 motion-reduce:transition-none'
const EYLEM_ACIK = 'border-ink/14 bg-white text-ink hover:border-ink'
// .dr-acts .pri (hover: reference.css .btn-ink:hover)
const EYLEM_BIRINCIL = 'border-ink bg-ink text-white hover:bg-[#25302D]'

/** Panelin gövdesi: kartlar ve liste satırları `?ders=<kısa-ad>` adresini açar (`useQueryPanel('ders').ac`); bu bileşen adresi dinler. */
export function DersPaneli({ dersler, an }: DersPaneliProps) {
  const adlar = useMemo(() => dersler.flatMap((d) => d.slugAdlari), [dersler])
  const guncelAd = useMemo(() => new Map(dersler.flatMap((d) => d.slugAdlari.map((ad) => [ad, d.slug] as const))), [dersler])
  const { deger, kapat } = useQueryPanel('ders', adlar, guncelAd)
  const baslikKimligi = useId()
  const ders = deger === null ? null : (dersler.find((d) => d.slugAdlari.includes(deger)) ?? null)

  return (
    <DetailPanel
      acik={ders !== null}
      onKapat={kapat}
      baslikKimligi={baslikKimligi}
      gorsel={
        ders
          ? {
              src: ders.gorsel?.url ?? null,
              alt: ders.gorsel?.alt ?? '',
              focalX: ders.gorsel?.focalX,
              focalY: ders.gorsel?.focalY,
              blurDataURL: ders.gorsel?.blurDataURL,
            }
          : { src: null, alt: '' }
      }
    >
      {ders && <PanelIcerigi ders={ders} an={an} baslikKimligi={baslikKimligi} />}
    </DetailPanel>
  )
}

function PanelIcerigi({
  ders,
  an: anIso,
  baslikKimligi,
}: {
  ders: ProgramDersi
  an: string
  baslikKimligi: string
}) {
  const t = useTranslations()
  const dil = useLocale() as Dil
  const an = useSimdi(anIso)
  const [kopyalandi, setKopyalandi] = useState(false)
  const zamanlayici = useRef<number | null>(null)
  useEffect(
    () => () => {
      if (zamanlayici.current !== null) window.clearTimeout(zamanlayici.current)
    },
    [],
  )

  const tarih = useMemo(
    () => panelTarihi(ders, an, dil, (g) => t(`days.long.${g}`)),
    [ders, an, dil, t],
  )
  const waMesaji = dersWhatsappMesaji((d) => t('whatsapp.lesson', d), ders, tarih)
  const eylem = panelEylemleri(ders, tarih, waMesaji, dil)
  const tur = ders.type in TUR_NOKTASI ? (ders.type as BilinenTur) : null
  const yabanci = (lang: string): HTMLAttributes<HTMLElement> =>
    lang !== dil ? { lang, ...(dil === 'ar' ? { dir: 'ltr' as const } : {}) } : {}

  async function paylasTikla() {
    const sonuc = await paylas({ url: window.location.href, title: ders.title.text })
    if (sonuc !== 'kopyalandi') return
    setKopyalandi(true)
    if (zamanlayici.current !== null) window.clearTimeout(zamanlayici.current)
    zamanlayici.current = window.setTimeout(() => setKopyalandi(false), GERI_BILDIRIM_MS)
  }

  return (
    <>
      {tur && (
        // reference.css .ty + .drawer .ty
        <span
          className={cn(
            'inline-flex items-center gap-1.5 self-start text-[11.5px] font-bold tracking-[.08em] text-ink-2 uppercase before:size-2 before:rounded-full before:content-[""]',
            TUR_NOKTASI[tur],
          )}
        >
          {t(`lessonTypes.label.${tur}`)}
        </span>
      )}
      <h2
        id={baslikKimligi}
        {...yabanci(ders.baslikDili)}
        className="font-serif text-[26px] leading-[1.15] font-semibold text-balance wrap-anywhere md:text-[32px]"
      >
        {ders.title.text}
      </h2>

      {/* reference.css .dr-rows */}
      <ul className="mt-1 grid gap-0.5 overflow-hidden rounded-2xl border border-ink/8">
        {tarih && (
          <Satir icon="cal" etiket={t('programs.panel.date')}>
            <YerelParcalar parcalar={tarih.parcalar} dil={dil} />
          </Satir>
        )}
        {ders.yerEtiketi && (
          <Satir icon="pin" etiket={t('programs.panel.place')}>
            {ders.yerEtiketi}
          </Satir>
        )}
        {ders.kitap && (
          <Satir icon="book" etiket={t('programs.panel.book')} dilAdi={yabanci(ders.kitap.lang)}>
            {ders.kitap.text}
          </Satir>
        )}
        {ders.hoca && (
          <Satir icon="user" etiket={t('programs.panel.teacher')}>
            {ders.hoca}
          </Satir>
        )}
      </ul>

      {/* Not WhatsApp hattına yönlendirir: eylem yoksa (numara alanları boş) not da çizilmez */}
      {eylem.waVar && <p className="text-[14px] text-ink-3">{t('programs.panel.note')}</p>}

      {/* reference.css .dr-acts: 2 × 2 */}
      <div className="mt-1.5 grid grid-cols-2 gap-2.5">
        {eylem.takvimHref && (
          <a href={eylem.takvimHref} download className={cn(EYLEM_SINIFI, EYLEM_BIRINCIL)}>
            <Icon name="calplus" className="size-[18px] flex-none" />
            {t('actions.addToCalendar')}
          </a>
        )}
        {eylem.haritaHref && (
          <a
            href={eylem.haritaHref}
            target="_blank"
            rel="nofollow noopener"
            className={cn(EYLEM_SINIFI, EYLEM_ACIK)}
          >
            <Icon name="map" className="size-[18px] flex-none" />
            {t('actions.openInMaps')}
          </a>
        )}
        {eylem.waVar &&
          (eylem.waHref ? (
            <a
              href={eylem.waHref}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(EYLEM_SINIFI, EYLEM_ACIK)}
            >
              <Icon name="wa" className="size-[18px] flex-none" />
              {t('programs.panel.ask')}
            </a>
          ) : (
            // Geçerli numara yoksa (yer tutucu) eylem aynı görünümde ama bağlantısız çizilir.
            <span className={cn(EYLEM_SINIFI, EYLEM_ACIK)}>
              <Icon name="wa" className="size-[18px] flex-none" />
              {t('programs.panel.ask')}
            </span>
          ))}
        <button type="button" onClick={paylasTikla} className={cn(EYLEM_SINIFI, EYLEM_ACIK)}>
          <Icon name={kopyalandi ? 'check' : 'share'} className="size-[18px] flex-none" />
          {kopyalandi ? t('actions.linkCopied') : t('actions.share')}
        </button>
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {kopyalandi ? t('actions.linkCopied') : ''}
      </span>
    </>
  )
}

// reference.css .dr-rows li / .ico / span / b
function Satir({
  icon,
  etiket,
  dilAdi,
  children,
}: {
  icon: IconAdi
  etiket: string
  dilAdi?: HTMLAttributes<HTMLElement>
  children: ReactNode
}) {
  return (
    <li className="flex items-center gap-3.5 bg-white px-4 py-3.5">
      <Icon name={icon} className="size-[19px] flex-none text-gold-ink" />
      <span className="min-w-24 flex-none text-[13px] text-ink-3">{etiket}</span>
      <b {...dilAdi} className="min-w-0 text-[15.5px] font-semibold wrap-anywhere">
        {children}
      </b>
    </li>
  )
}
