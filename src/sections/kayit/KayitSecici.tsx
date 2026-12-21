'use client'

// Kayıt ve İletişim · program ve bölge seçimi, size en yakın sorumlu, görüşme kutusu (docs/04-sayfalar/07 → 3).
// Sunucu sayfası `searchParams` okumaz: seçim adreste (`?program ?bolge`) tutulur, `useSearchParams` ile okunur ve `router.replace` ile yazılır.
// `KayitSeciciVarsayilan` `<Suspense>` yedeğidir: aynı görünümün varsayılan seçimli hâli (ISR HTML'i budur).
// Formsuzdur: seçimler yalnızca adrese yazılır, hiçbir yere gönderilmez.
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { useCallback, type KeyboardEvent } from 'react'
import { Icon } from '@/components/ui/Icon'
import { Optional } from '@/components/ui/Optional'
import { okTusuIleGez } from '@/components/ui/secim'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { usePathname, useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/cn'
import type { Dil } from '@/lib/diller'
import { dersSaati } from '@/lib/intl'
import {
  findContacts,
  hazirMesaj,
  isOpen,
  seciciOku,
  VARSAYILAN_BOLGE,
  type BolgeKodu,
} from '@/lib/kayit'
import { KAYIT_BOLGELERI } from '@/lib/ilceler'
import { dilOzellikleri, gecerliTarih, sonBasvuruTarihi } from '@/sections/home/kayit-yardimcilari'
import { useSimdi } from '@/sections/home/useSimdi'
import type { GenelHatVerisi, KayitProgramiVerisi, KayitSorumlusuVerisi } from './kayit-verisi'
import { SorumluKarti, type SorumluKartiVerisi } from './SorumluKarti'

export type KayitSeciciVerisi = {
  programlar: readonly KayitProgramiVerisi[]
  sorumlular: readonly KayitSorumlusuVerisi[]
  genelHat: GenelHatVerisi
  /** Sunucunun "şimdi"si (ISO). */
  anISO: string
}

type Secim = { program: string | null; bolge: BolgeKodu }

// Rozet dar kartta (701–850 px) uzun metinle taşmasın: sarılır, kart içinde küçülebilir.
const ROZET = 'h-auto! min-h-8 min-w-0 py-1 whitespace-normal!'
const ETIKET =
  'font-sans text-[12.5px] leading-none font-bold tracking-[.16em] text-gold-ink uppercase mt-1.5'

export function KayitGovdesi({
  veri,
  secim,
  sec,
}: {
  veri: KayitSeciciVerisi
  secim: Secim
  sec?: (yeni: Secim) => void
}) {
  const t = useTranslations('registration')
  const tWa = useTranslations('whatsapp')
  const tBolge = useTranslations('regions')
  const dil = useLocale() as Dil
  const an = useSimdi(veri.anISO)

  const program = veri.programlar.find((p) => p.key === secim.program) ?? veri.programlar[0] ?? null
  const bolgeAdi = tBolge(secim.bolge)
  const programAdi = program?.title ?? null

  const programSec = (key: string) => sec?.({ program: key, bolge: secim.bolge })
  const bolgeSec = (kod: BolgeKodu) => sec?.({ program: program?.key ?? null, bolge: kod })

  // Hazır mesaj ve genel hat: numara sorumluda boşsa (yayın onayı yok) genel hattan alınır.
  const kartlar: SorumluKartiVerisi[] = []
  if (program && programAdi) {
    const varsayilanMesaj = tWa('register', { program: programAdi.text, bolge: bolgeAdi })
    const eslesen = findContacts(veri.sorumlular, program.key, secim.bolge)
    for (const s of eslesen) {
      kartlar.push({
        baslik: s.personName.trim() !== '' ? { text: s.personName, lang: dil } : s.role,
        gorev: s.personName.trim() !== '' ? s.role : null,
        program: programAdi,
        bolge: s.areaText,
        saatler: s.hours,
        telefon: s.phone.trim() !== '' ? s.phone : veri.genelHat.phone,
        whatsapp: s.whatsapp.trim() !== '' ? s.whatsapp : veri.genelHat.whatsapp,
        mesaj: hazirMesaj({
          sablon: s.messageTemplate,
          dil,
          varsayilan: varsayilanMesaj,
          program: programAdi.text,
          bolge: bolgeAdi,
        }),
      })
    }
    // Eşleşen sorumlu yoksa kart yerine genel hat (docs/04: "genel WhatsApp hattı ve telefonu gösterilir").
    if (kartlar.length === 0) {
      kartlar.push({
        baslik: { text: t('hqTitle'), lang: null },
        gorev: null,
        program: programAdi,
        bolge: null,
        saatler: null,
        telefon: veri.genelHat.phone,
        whatsapp: veri.genelHat.whatsapp,
        mesaj: varsayilanMesaj,
      })
    }
  }

  const radyoTusu = (olay: KeyboardEvent<HTMLElement>, sira: number) =>
    okTusuIleGez(olay, veri.programlar.length, sira, (yeni) => {
      const p = veri.programlar[yeni]
      if (p) programSec(p.key)
    })

  return (
    <>
      <div className="grid gap-3">
        <p className={ETIKET}>{t('program')}</p>
        {/* .kopts: telefonda tek sütun; seçili olmayan programın da bilgisi alınabilsin diye kapalı program seçilebilir */}
        <div
          role="radiogroup"
          aria-label={t('programLabel')}
          className="mb-2 grid grid-cols-1 gap-2.5 md:grid-cols-3 md:gap-4"
        >
          {veri.programlar.map((p, sira) => {
            const secili = p.key === program?.key
            const acik = isOpen(p, an)
            const bitis = gecerliTarih(p.deadline)
            const bitisMetni = bitis
              ? t('deadline', {
                  date: t('deadlineDateTime', {
                    date: sonBasvuruTarihi(bitis, dil),
                    time: dersSaati(bitis),
                  }),
                })
              : null
            return (
              <button
                key={p.key}
                type="button"
                role="radio"
                aria-checked={secili}
                tabIndex={secili ? 0 : -1}
                onClick={() => programSec(p.key)}
                onKeyDown={(o) => radyoTusu(o, sira)}
                className={cn(
                  'glass flex min-w-0 flex-col gap-2 border-[1.5px]! p-4 text-start text-ink transition-[border-color,box-shadow] duration-200 motion-reduce:transition-none md:px-5 md:pt-5 md:pb-[18px]',
                  secili
                    ? 'border-ink! shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-gold)_45%,transparent),0_20px_40px_rgba(38,58,76,.14)]'
                    : 'border-white/90!',
                )}
              >
                <span className="flex w-full items-center justify-between gap-3">
                  {acik ? (
                    <Optional value={p.statusText}>
                      {(r) => (
                        <StatusBadge tone={p.statusTone} className={ROZET}>
                          <span {...dilOzellikleri(r, dil)}>{r.text}</span>
                        </StatusBadge>
                      )}
                    </Optional>
                  ) : (
                    <StatusBadge tone="warm" className={ROZET}>
                      {t('statusClosed')}
                    </StatusBadge>
                  )}
                  <i
                    aria-hidden="true"
                    className={cn(
                      "ms-auto grid size-[22px] flex-none place-items-center rounded-full border-2 after:size-2.5 after:rounded-full after:content-['']",
                      secili ? 'border-ink after:bg-ink' : 'border-[rgba(16,25,23,.3)]',
                    )}
                  />
                </span>
                <b
                  {...dilOzellikleri(p.title, dil)}
                  className="font-serif text-[20px] leading-[1.2] font-semibold wrap-anywhere"
                >
                  {p.title.text}
                </b>
                {bitisMetni && (
                  <span className="text-sm text-ink-3 wrap-anywhere">{bitisMetni}</span>
                )}
              </button>
            )
          })}
        </div>

        <p className={ETIKET}>{t('region')}</p>
        {/* .kregs: telefonda yatay kayan tek satır */}
        <div
          role="group"
          aria-label={t('regionLabel')}
          className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0"
        >
          {KAYIT_BOLGELERI.map((b) => {
            const secili = b.value === secim.bolge
            return (
              <button
                key={b.value}
                type="button"
                aria-pressed={secili}
                onClick={() => bolgeSec(b.value)}
                className={cn(
                  'h-[38px] flex-none rounded-full border px-[15px] text-sm whitespace-nowrap transition-colors duration-200 motion-reduce:transition-none md:h-[34px] md:px-[13px]',
                  secili
                    ? 'border-ink bg-ink font-semibold text-white'
                    : 'border-[rgba(16,25,23,.16)] bg-white/72 font-medium text-ink hover:bg-white',
                )}
              >
                {tBolge(b.value)}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-[26px] grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div aria-live="polite" className="grid gap-3">
          <p className={ETIKET}>{t('nearestContact')}</p>
          {kartlar.map((k, i) => (
            <SorumluKarti
              key={`${program?.key}-${secim.bolge}-${i}`}
              veri={k}
              dil={dil}
              etiket={{
                hazirMesaj: t('readyMessage'),
                whatsapp: t('writeWhatsapp'),
                ara: t('call'),
              }}
            />
          ))}
          <p className="flex items-start gap-2.5 text-[14.5px] text-ink-2">
            <Icon name="info" className="mt-0.5 size-[18px] flex-none text-gold-ink" />
            <span className="min-w-0 wrap-anywhere">{t('fallback')}</span>
          </p>
        </div>

        <aside className="grid gap-5">
          <div className="glass px-6 pt-6 pb-[22px]">
            <h3 className="font-serif text-[23px] leading-[1.2] font-semibold">
              {t('checklistTitle')}
            </h3>
            <ul className="mt-3.5 grid gap-3">
              {[
                t('checklist1'),
                t('checklist2'),
                t('checklist3'),
                ...(program?.showHousingItem ? [t('checklistHousing')] : []),
                ...(program?.showParentItem ? [t('checklistParent')] : []),
              ].map((madde) => (
                <li key={madde} className="flex items-start gap-2.5 text-[15px] text-ink-2">
                  <Icon name="check" className="mt-0.5 size-[18px] flex-none text-[#2E7D5B]" />
                  <span className="min-w-0 wrap-anywhere">{madde}</span>
                </li>
              ))}
            </ul>
          </div>
          <Optional value={program?.registrationNote}>
            {(n) => (
              <div className="glass flex items-start gap-3 px-5 py-[18px]">
                <Icon name="info" className="mt-0.5 size-5 flex-none text-gold-ink" />
                <p
                  {...dilOzellikleri(n, dil)}
                  className="min-w-0 text-[15px] text-ink-2 wrap-anywhere"
                >
                  {n.text}
                </p>
              </div>
            )}
          </Optional>
        </aside>
      </div>
    </>
  )
}

/** Adrese bağlı sürüm: `<Suspense>` içinde çizilir. Seçim her değişimde program ve bölgeyi birlikte adrese yazar (paylaşılan bağlantı sabit kalır). */
export function KayitSecici(veri: KayitSeciciVerisi) {
  const arama = useSearchParams()
  const router = useRouter()
  const yol = usePathname()
  const an = useSimdi(veri.anISO)
  const secim = seciciOku(
    { program: arama.get('program'), bolge: arama.get('bolge') },
    veri.programlar,
    an,
  )

  const sec = useCallback(
    (yeni: Secim) => {
      const sorgu = new URLSearchParams(arama.toString())
      if (yeni.program) sorgu.set('program', yeni.program)
      sorgu.set('bolge', yeni.bolge)
      // next-intl nesne adresinde `hash` alanını yok sayar: adres tek dize olarak verilir (dil önekini next-intl ekler).
      router.replace(`${yol}?${sorgu.toString()}${window.location.hash}`, { scroll: false })
    },
    [arama, router, yol],
  )

  return <KayitGovdesi veri={veri} secim={secim} sec={sec} />
}

/** `<Suspense>` yedeği ve ISR HTML'i: varsayılan seçim, etkileşimsiz (bağlanınca adrese bağlı sürüm devralır). */
export function KayitSeciciVarsayilan(veri: KayitSeciciVerisi) {
  const secim = seciciOku({}, veri.programlar, new Date(veri.anISO))
  return <KayitGovdesi veri={veri} secim={{ program: secim.program, bolge: VARSAYILAN_BOLGE }} />
}
