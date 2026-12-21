'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { MalatyaHaritaKarti } from '@/components/map/MalatyaMap'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { DistrictChip } from '@/components/ui/FilterChip'
import { GlassDark } from '@/components/ui/Glass'
import { Icon } from '@/components/ui/Icon'
import { Optional } from '@/components/ui/Optional'
import { Link, useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/cn'
import { EnYakinHata, enYakinGetir, hataSakla, sonucuSakla } from '@/lib/en-yakin-istemci'
import { whatsappBaglantisi } from '@/lib/whatsapp'
import type { Yerel } from '@/lib/yerel'
import { adresSatiri, gorunenMedreseler, HARITA_ILCELERI, type MedreseSatiri } from './medrese-verisi'

type Props = {
  medreseler: MedreseSatiri[]
  /** Medresesi olan ilçe kodları (haritada nokta). */
  noktalar: string[]
  /** Genel hattın `+90…` WhatsApp numarası (medresesi olmayan ilçe iletisi için); yoksa null. */
  genelWa: string | null
}

type DilOzniteligi = { lang?: string; dir?: 'ltr' }

// Türkçeye düşen metin `lang` ile işaretlenir (Arapça sayfada ayrıca `dir="ltr"`).
function dilOznitelikleri(m: Yerel, sayfaDili: string): DilOzniteligi {
  if (m.lang === sayfaDili) return {}
  return sayfaDili === 'ar' ? { lang: m.lang, dir: 'ltr' } : { lang: m.lang }
}

// reference.css .macts a — masaüstünde 44 px daire, telefonda üç sütunlu satır (ilki altın), etiketler görünür
const EYLEM_SINIFI =
  'inline-flex h-11 min-w-0 items-center justify-center gap-[7px] overflow-hidden rounded-xl border border-white/20 bg-white/5 text-[13.5px] font-semibold text-white transition-colors duration-200 motion-reduce:transition-none ' +
  'max-md:first:border-gold max-md:first:bg-gold max-md:first:text-on-gold md:size-11 md:rounded-full md:text-base md:font-normal md:hover:bg-white/12'

// reference.css .tag / .tag.t2 (telefonda ve uzun metinde alt satıra iner)
function Etiket({ ton, children, ...oz }: { ton?: 'zaman'; children: ReactNode } & DilOzniteligi) {
  return (
    <span
      {...oz}
      className={cn(
        'inline-flex min-h-7 max-w-full items-center rounded-full px-3 py-1 text-[13px] font-semibold wrap-anywhere md:py-0',
        ton === 'zaman' ? 'bg-gold/20 text-gold-hi' : 'bg-white/8 text-white',
      )}
    >
      {children}
    </span>
  )
}

export function MedreseBolumu({ medreseler, noktalar, genelWa }: Props) {
  const t = useTranslations()
  const locale = useLocale()
  const [secili, setSecili] = useState<string | null>(null)
  const noktaKumesi = useMemo(() => new Set(noktalar), [noktalar])
  const cipKabi = useRef<HTMLDivElement>(null)
  const ilkCizim = useRef(true)
  const router = useRouter()
  const [yakinAraniyor, setYakinAraniyor] = useState(false)
  const yakinSuruyor = useRef(false)

  const ilceAdi = (kod: string, yedek: string) => (t.has(`districts.${kod}` as 'districts.kale') ? t(`districts.${kod}` as 'districts.kale') : yedek)

  // Çipler yerel alfabeye göre sıralanır (Türkçede tasarımdaki sıra).
  const cipler = useMemo(() => {
    const kolator = new Intl.Collator(locale)
    return HARITA_ILCELERI.map((kod) => ({ kod, ad: t(`districts.${kod}` as 'districts.kale') })).sort((a, b) => kolator.compare(a.ad, b.ad))
  }, [locale, t])

  const gorunen = gorunenMedreseler(medreseler, secili)

  // Seçim haritadan yapılınca seçili çip yatay kaydırılan satırda görünür kalsın.
  useEffect(() => {
    if (ilkCizim.current) {
      ilkCizim.current = false
      return
    }
    const kap = cipKabi.current
    const cip = kap?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!kap || !cip) return
    const k = kap.getBoundingClientRect()
    const c = cip.getBoundingClientRect()
    if (c.left < k.left) kap.scrollBy({ left: c.left - k.left - 20 })
    else if (c.right > k.right) kap.scrollBy({ left: c.right - k.right + 20 })
  }, [secili])

  // Yalnızca dokunuşla konum istenir; sonuç (veya reddedilen izin bilgisi) saklanır ve Medreseler sayfası bunu gösterir.
  // Hata anında burada ayrı metin yok: sayfa saklı hatayla açıklamayı gösterir.
  const yakiniBul = async () => {
    if (yakinSuruyor.current) return
    yakinSuruyor.current = true
    setYakinAraniyor(true)
    try {
      sonucuSakla(await enYakinGetir())
    } catch (e) {
      hataSakla(e instanceof EnYakinHata ? e.kod : 'hata')
    }
    // Sayfa geçişi sürerken düğme meşgul kalır (ikinci basış engelli); geçiş bitince bileşen kaldırılır.
    router.push({ pathname: '/medreseler', query: { yakin: '1' } })
  }

  const seciliAdi = secili ? ilceAdi(secili, secili) : ''

  return (
    // .med-grid: telefonda sütun (başlık → harita → en yakın → çipler → liste), ≥701 tek sütun ızgara, ≥1101 iki sütun
    <div className="relative flex flex-col items-stretch md:grid md:grid-cols-1 md:gap-14 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:items-center">
      <MalatyaHaritaKarti secili={secili} onSec={setSecili} noktalar={noktaKumesi} className="mb-[18px] md:mb-0" />

      <div className="contents md:block">
        <div className="order-first mb-[22px] md:order-none md:mb-0">
          <Eyebrow>{t('home.madrasas.eyebrow')}</Eyebrow>
          <h2 className="mt-4 font-serif text-[36px] leading-[1.08] font-semibold wrap-anywhere md:text-[52px]">{t('home.madrasas.title')}</h2>
          <p className="mt-3.5 text-base leading-[1.6] text-white/80 wrap-anywhere md:text-lg md:leading-[1.6]">{t('home.madrasas.lead')}</p>
        </div>

        {/* Yalnızca telefonda. Konum izni → /api/en-yakin → sonuç sessionStorage'a → /medreseler?yakin=1 */}
        <button
          type="button"
          onClick={yakiniBul}
          aria-busy={yakinAraniyor}
          aria-label={t('home.madrasas.near')}
          className="mb-4 flex h-[50px] w-full items-center justify-center gap-2.5 rounded-[14px] border border-gold/55 bg-gold/12 text-[15px] font-semibold text-white md:hidden"
        >
          <Icon name="locate" className="text-gold" />
          {t('home.madrasas.near')}
        </button>

        <div
          ref={cipKabi}
          role="group"
          aria-label={t('home.madrasas.districtLabel')}
          className="mb-5 flex gap-2 overflow-x-auto px-5 pb-2 [-ms-overflow-style:none] [scrollbar-width:none] max-md:-mx-5 md:mt-6 md:flex-wrap md:overflow-visible md:p-0 [&::-webkit-scrollbar]:hidden"
        >
          <DistrictChip on={secili === null} onClick={() => setSecili(null)}>
            {t('districts.all')}
          </DistrictChip>
          {cipler.map((c) => (
            <DistrictChip key={c.kod} on={secili === c.kod} onClick={() => setSecili(c.kod)}>
              {c.ad}
            </DistrictChip>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3.5" aria-live="polite">
          {gorunen.map((m) => (
            <MedreseSatir key={m.slug} m={m} ilce={ilceAdi(m.district, m.districtName)} sayfaDili={locale} />
          ))}
          {secili !== null && gorunen.length === 0 && (
            // reference.css .empty
            <div className="rounded-3xl border border-dashed border-white/24 p-11 text-center text-white/80">
              <p className="wrap-anywhere">{t('home.madrasas.emptyDistrict', { district: seciliAdi })}</p>
              <Optional value={whatsappBaglantisi(genelWa, t('whatsapp.district', { district: seciliAdi }))}>
                {(href) => (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex min-h-11 items-center gap-2 font-semibold text-gold underline underline-offset-4"
                  >
                    <Icon name="wa" />
                    {t('madrasas.emptyDistrictAction')}
                  </a>
                )}
              </Optional>
            </div>
          )}
        </div>

        {/* reference.css .more.med-more */}
        <Link
          href="/medreseler"
          className="mt-[22px] inline-flex items-center gap-2.5 border-b border-current py-2 text-base leading-[1.6] font-semibold whitespace-nowrap"
        >
          {t('home.madrasas.all')}
          <Icon name="arrow" className="size-[18px]" />
        </Link>
      </div>
    </div>
  )
}

// reference.css .mitem: cam satır; ad (→ ayrıntı paneli), adres, etiketler, Haritada aç · Ara · WhatsApp
function MedreseSatir({ m, ilce, sayfaDili }: { m: MedreseSatiri; ilce: string; sayfaDili: string }) {
  const t = useTranslations()
  const mahalle = m.neighborhood ? t('madrasas.neighborhood', { name: m.neighborhood }) : null
  const ad = m.name.text
  const harita = m.hasLocation ? `/api/harita/${encodeURIComponent(m.slug)}` : null

  const eylemler: { anahtar: string; href: string | null; simge: 'map' | 'phone' | 'wa'; etiket: string; metin: string; yeniSekme?: boolean }[] = []
  if (harita) eylemler.push({ anahtar: 'harita', href: harita, simge: 'map', etiket: t('actions.mapsLabel', { name: ad }), metin: t('actions.openInMaps'), yeniSekme: true })
  if (m.telHref || m.telVar) eylemler.push({ anahtar: 'tel', href: m.telHref, simge: 'phone', etiket: t('actions.callLabel', { name: ad }), metin: t('actions.call') })
  if (m.waHref || m.waVar) eylemler.push({ anahtar: 'wa', href: m.waHref, simge: 'wa', etiket: t('actions.whatsappLabel', { name: ad }), metin: t('actions.whatsapp'), yeniSekme: true })

  return (
    <GlassDark as="article" className="flex flex-wrap items-center gap-3 p-4 md:flex-nowrap md:gap-4 md:ps-[18px]">
      <span aria-hidden="true" className="hidden size-[46px] flex-none place-items-center rounded-[15px] bg-white/7 text-gold md:grid">
        <Icon name="mosque" className="size-6" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-serif text-xl leading-[1.2] font-semibold md:text-[21px]">
          <Link
            href={`/medreseler?medrese=${encodeURIComponent(m.slug)}`}
            className="line-clamp-2 wrap-anywhere transition-colors duration-200 hover:text-gold motion-reduce:transition-none"
            {...dilOznitelikleri(m.name, sayfaDili)}
          >
            {ad}
          </Link>
        </h3>
        <p className="mt-1.5 flex items-center gap-2 text-[15px] text-white/76">
          <Icon name="pin" className="size-4 text-gold" />
          <span className="line-clamp-2 min-w-0 wrap-anywhere">{adresSatiri(mahalle, ilce)}</span>
        </p>
        {(m.cardTag || m.cardTime) && (
          <div className="mt-2 flex flex-wrap gap-2">
            <Optional value={m.cardTag}>{(x) => <Etiket {...dilOznitelikleri(x, sayfaDili)}>{x.text}</Etiket>}</Optional>
            <Optional value={m.cardTime}>
              {(x) => (
                <Etiket ton="zaman" {...dilOznitelikleri(x, sayfaDili)}>
                  {x.text}
                </Etiket>
              )}
            </Optional>
          </div>
        )}
      </div>
      {eylemler.length > 0 && (
        <div className="grid w-full grid-cols-3 gap-2 md:flex md:w-auto md:flex-none">
          {eylemler.map((e) => {
            const icerik = (
              <>
                <Icon name={e.simge} className="size-[17px] md:size-[19px]" />
                <span className="min-w-0 truncate md:hidden">{e.metin}</span>
              </>
            )
            // Geçerli numara yoksa (yer tutucu) eylem aynı görünümde ama bağlantısız çizilir.
            return e.href ? (
              <a
                key={e.anahtar}
                href={e.href}
                aria-label={e.etiket}
                className={EYLEM_SINIFI}
                {...(e.yeniSekme ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                {icerik}
              </a>
            ) : (
              <span key={e.anahtar} role="img" aria-label={e.etiket} className={EYLEM_SINIFI}>
                {icerik}
              </span>
            )
          })}
        </div>
      )}
    </GlassDark>
  )
}
