'use client'

// `?medrese=<kısa-ad>` paneli (docs/04-sayfalar/05-medreseler.md → "Medrese paneli"). Masaüstünde sağdan 620 px, telefonda alttan; iskelet
// `DetailPanel` (diyalog, odak hapsi, Esc, geri tuşu). Kullanan bileşen `<Suspense fallback={null}>` içinde olmalı (`useQueryPanel` →
// `useSearchParams`). Sıra: fotoğraf · ilçe etiketi · ad · adres · tanıtım · 4 eylem · BU MEDRESEDE · HAFTALIK PROGRAM · AYLIK VE DÖNEMLİK ·
// FOTOĞRAFLAR · İLETİŞİM · kayıt bağlantısı. Boş bölüm hiç çizilmez; yer tutucu değerler (`[Telefon]`) veridir, olduğu gibi gösterilir.
// KONUM GİZLİLİĞİ: koordinat ve açık adres yok; "Haritada Aç" yalnızca `/api/harita/<kısa-ad>` yönlendirmesine gider.
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { DetailPanel } from '@/components/panel/DetailPanel'
import { useQueryPanel } from '@/components/panel/useQueryPanel'
import { Icon } from '@/components/ui/Icon'
import type { IconAdi } from '@/components/ui/icon-adlari'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/cn'
import type { GunAnahtari } from '@/lib/ders-takvimi'
import type { Dil } from '@/lib/diller'
import { paylas } from '@/lib/share'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { rozetParcalari } from '@/sections/home/ders-verisi'
import { useSimdi } from '@/sections/home/useSimdi'
import type { ProgramDersi, YerelParca } from '@/sections/programlar/program-verisi'
import { YerelParcalar } from '@/sections/programlar/YerelParcalar'
import { FotoGaleri } from './FotoGaleri'
import type { MedreseKarti } from './medrese-verisi'
import { MedreseRozeti } from './MedreseRozeti'
import {
  aylikDonemlikListe,
  galeriVarMi,
  haftalikSatirlar,
  hizmetSatirlari,
  iletisimVarMi,
  medreseDersleri,
  panelEylemleri,
  paylasimBasligi,
} from './panel-verisi'

export type MedresePaneliProps = {
  kartlar: readonly MedreseKarti[]
  dersler: readonly ProgramDersi[]
  /** Sunucunun "şimdi"si (ISO); bağlanınca `useSimdi` tarayıcı saatine geçer. */
  an: string
}

const GERI_BILDIRIM_MS = 2500

// reference.css .dr-acts a/button (+ .pri): 50 px, 14 px köşe, 15 px yazı. Sabit yükseklik yerine min-h: uzun çeviri sarılabilir.
const EYLEM_SINIFI =
  'inline-flex min-h-[50px] min-w-0 items-center justify-center gap-[9px] rounded-[14px] border px-1 py-2 text-center text-[15px] leading-tight font-semibold wrap-anywhere transition-colors duration-200 motion-reduce:transition-none'
const EYLEM_ACIK = 'border-ink/14 bg-white text-ink hover:border-ink'
// .dr-acts .pri: koyu (tasarım; docs/04'teki "altın" ifadesi düzeltildi)
const EYLEM_BIRINCIL = 'border-ink bg-ink text-white hover:bg-[#25302D]'

/** Panelin gövdesi: kartlar `?medrese=<kısa-ad>` adresini açar (`useQueryPanel('medrese').ac`); bu bileşen adresi dinler. */
export function MedresePaneli({ kartlar, dersler, an }: MedresePaneliProps) {
  const t = useTranslations()
  const adlar = useMemo(() => kartlar.flatMap((k) => k.slugAdlari), [kartlar])
  const guncelAd = useMemo(() => new Map(kartlar.flatMap((k) => k.slugAdlari.map((ad) => [ad, k.slug] as const))), [kartlar])
  const { deger, kapat } = useQueryPanel('medrese', adlar, guncelAd)
  const kimlik = useId()
  const kart = deger === null ? null : (kartlar.find((k) => k.slugAdlari.includes(deger)) ?? null)

  return (
    <DetailPanel
      acik={kart !== null}
      onKapat={kapat}
      // Diyalog adı tasarımdaki gibi "{ad} ayrıntıları"; görünen başlık (h2) yalnızca ad olduğundan ayrı, görünmez bir etiket
      baslikKimligi={`${kimlik}-etiket`}
      genis
      gorsel={
        kart?.foto
          ? { src: kart.foto.url, alt: kart.foto.alt, focalX: kart.foto.focalX, focalY: kart.foto.focalY, blurDataURL: kart.foto.blurDataURL }
          : { src: null, alt: '' }
      }
    >
      {kart && (
        <>
          <span id={`${kimlik}-etiket`} className="sr-only">
            {t('madrasas.panel.label', { name: kart.ad.text })}
          </span>
          <PanelIcerigi kart={kart} dersler={dersler} an={an} kimlik={kimlik} />
        </>
      )}
    </DetailPanel>
  )
}

function PanelIcerigi({ kart, dersler, an: anIso, kimlik }: { kart: MedreseKarti; dersler: readonly ProgramDersi[]; an: string; kimlik: string }) {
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

  const gunAdi = useMemo(() => (g: GunAnahtari) => t(`days.long.${g}`), [t])
  const mDersler = useMemo(() => medreseDersleri(dersler, kart.slug), [dersler, kart.slug])
  const haftalik = useMemo(() => haftalikSatirlar(mDersler, an), [mDersler, an])
  const hizmetler = useMemo(
    () =>
      hizmetSatirlari(kart, mDersler, {
        turAdi: (tur) => (t.has(`lessonTypes.label.${tur}` as 'lessonTypes.label.umumi') ? t(`lessonTypes.label.${tur}` as 'lessonTypes.label.umumi') : null),
        gunAdi,
        ziyaretAdi: t('madrasas.panel.visitService'),
      }),
    [kart, mDersler, gunAdi, t],
  )
  const aylik = useMemo(() => aylikDonemlikListe(mDersler, an, gunAdi), [mDersler, an, gunAdi])
  const eylem = panelEylemleri(kart)

  const ilce = t.has(`districts.${kart.ilce}` as 'districts.kale') ? t(`districts.${kart.ilce}` as 'districts.kale') : kart.ilceAdi
  const mahalle = kart.mahalle ? t('madrasas.neighborhood', { name: kart.mahalle }) : null
  const yabanci = (lang: string) => dilOznitelikleri({ lang: lang as Dil }, dil)
  const parcaOz = (p: YerelParca) => (p.lang ? yabanci(p.lang) : {})

  async function paylasTikla() {
    const sonuc = await paylas({ url: window.location.href, title: paylasimBasligi(kart.ad.text, t('meta.siteName')) })
    if (sonuc !== 'kopyalandi') return
    setKopyalandi(true)
    if (zamanlayici.current !== null) window.clearTimeout(zamanlayici.current)
    zamanlayici.current = window.setTimeout(() => setKopyalandi(false), GERI_BILDIRIM_MS)
  }

  const ad = kart.ad.text
  const iletisim = kart.iletisim

  return (
    // .mdr .dr-bd: bölümler arası 12 px
    <div className="flex flex-col gap-3">
      {/* .drawer .dtag */}
      <span className="inline-flex h-6 items-center self-start rounded-full bg-cat-kayit-bg px-2.5 text-xs font-bold tracking-[.08em] text-cat-kayit">{ilce}</span>
      <h2 id={kimlik} {...yabanci(kart.ad.lang)} className="font-serif text-[26px] leading-[1.15] font-semibold text-balance wrap-anywhere md:text-[32px]">
        {ad}
      </h2>

      {/* .addr{margin-top:6px} + .mdr .addr: "[Mahalle] Mah. · İlçe" + "Tam konum haritalar uygulamasında" (telefonda ayrı satır) */}
      <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] text-ink-2">
        <Icon name="pin" className="size-[17px] flex-none text-gold-ink" />
        <span className="min-w-0 wrap-anywhere">{mahalle ? `${mahalle} · ${ilce}` : ilce}</span>
        <span className="basis-full ps-[25px] text-[13.5px] text-ink-3 md:basis-auto md:ps-0 md:before:me-2 md:before:content-['·']">{t('madrasas.panel.locationNote')}</span>
      </p>

      {/* .dr-about: tanıtım; boşsa varsayılan cümle */}
      {kart.hakkinda ? (
        <p {...yabanci(kart.hakkinda.lang)} className="text-base leading-[1.6] text-ink-2 wrap-anywhere">
          {kart.hakkinda.text}
        </p>
      ) : (
        <p className="text-base leading-[1.6] text-ink-2">{t('madrasas.panel.defaultAbout')}</p>
      )}

      {/* .dr-acts: masaüstünde 4 sütun, telefonda 2. Konum yoksa Haritada Aç, numara yoksa Ara/WhatsApp gizlenir (genel hatta düşülmez). */}
      <div className="mt-1.5 grid grid-cols-2 gap-2.5 md:grid-cols-4">
        {eylem.haritaHref && (
          <a href={eylem.haritaHref} target="_blank" rel="nofollow noopener" aria-label={t('actions.mapsLabel', { name: ad })} className={cn(EYLEM_SINIFI, EYLEM_BIRINCIL)}>
            <Icon name="map" className="size-[18px] flex-none" />
            {t('actions.openInMapsTitle')}
          </a>
        )}
        {eylem.waVar && <EylemBaglantisi href={eylem.waHref} simge="wa" metin={t('actions.whatsapp')} etiket={t('actions.whatsappLabel', { name: ad })} yeniSekme />}
        {eylem.telVar && <EylemBaglantisi href={eylem.telHref} simge="phone" metin={t('actions.call')} etiket={t('actions.callLabel', { name: ad })} />}
        <button type="button" onClick={paylasTikla} className={cn(EYLEM_SINIFI, EYLEM_ACIK)}>
          <Icon name={kopyalandi ? 'check' : 'share'} className="size-[18px] flex-none" />
          {kopyalandi ? t('actions.linkCopied') : t('actions.share')}
        </button>
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {kopyalandi ? t('actions.linkCopied') : ''}
      </span>

      {hizmetler.length > 0 && (
        <Bolum kimlik={`${kimlik}-hizmet`} baslik={t('madrasas.panel.services')}>
          {/* .pv-svc */}
          <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {hizmetler.map((h, i) => (
              <li key={`${h.ad.text}-${i}`} className="grid grid-cols-[18px_minmax(0,1fr)] gap-x-2.5 gap-y-0.5 rounded-[14px] border border-ink/7 bg-white px-3.5 py-3">
                <Icon name="check" className="mt-0.5 size-[18px] flex-none text-gold-ink [grid-row:1/3]" />
                <b {...parcaOz(h.ad)} className="text-[15px] leading-[1.35] font-semibold wrap-anywhere">
                  {h.ad.text}
                </b>
                {h.zaman && (
                  <span {...parcaOz(h.zaman)} className="text-[13.5px] text-ink-3 wrap-anywhere">
                    {h.zaman.text}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Bolum>
      )}

      <Bolum kimlik={`${kimlik}-hafta`} baslik={t('madrasas.panel.weekly')}>
        {/* .pv-week / .pw-row (.off: dersi olmayan gün soluk) */}
        <ul className="grid gap-px overflow-hidden rounded-2xl border border-ink/8 bg-ink/8">
          {haftalik.map((s) => {
            const bos = s.oturumlar.length === 0
            return (
              <li
                key={s.gun}
                className={cn(
                  'grid grid-cols-[86px_minmax(0,1fr)] items-start gap-2.5 px-3.5 py-[11px] md:grid-cols-[104px_minmax(0,1fr)] md:gap-3 md:px-4 md:py-3',
                  // .pw-row.off: #FAF8F4
                  bos ? 'bg-[#FAF8F4]' : 'bg-white',
                )}
              >
                <b className={cn('pt-px text-[15px] font-semibold', bos && 'font-medium text-ink-3')}>{gunAdi(s.gun)}</b>
                <div className="min-w-0">
                  {bos ? (
                    <p className="text-[15px] font-medium text-ink-3">{t('madrasas.panel.noLesson')}</p>
                  ) : (
                    s.oturumlar.map((o, i) => (
                      <p key={o.anahtar} className={cn('flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 text-[15px]', i > 0 && 'mt-2')}>
                        {o.saat && <span className="font-bold text-gold-ink tabular-nums">{o.saat}</span>}
                        <span {...parcaOz(o.baslik)} className="min-w-0 font-semibold wrap-anywhere">
                          {o.baslik.text}
                        </span>
                        {o.kitap && <KitapSatiri kitap={o.kitap} sablon={(kitap) => t('programs.panel.bookPrefix', { book: kitap })} oz={parcaOz(o.kitap)} />}
                      </p>
                    ))
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </Bolum>

      {aylik.length > 0 && (
        <Bolum kimlik={`${kimlik}-aylik`} baslik={t('madrasas.panel.monthly')}>
          {/* .pv-month */}
          <ul className="grid gap-2">
            {aylik.map((o) => {
              const r = rozetParcalari(o.gun, dil)
              return (
                <li key={o.anahtar} className="flex items-center gap-3.5 rounded-[14px] border border-ink/7 bg-white py-2.5 ps-2.5 pe-3.5">
                  <MedreseRozeti gun={r.gun} alt={r.ay} dateTime={o.gun} />
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <b {...parcaOz(o.baslik)} className="text-[15px] font-semibold wrap-anywhere">
                      {o.baslik.text}
                    </b>
                    <small className="text-[13px] text-ink-3 wrap-anywhere">
                      <YerelParcalar parcalar={o.parcalar} dil={dil} />
                    </small>
                  </div>
                </li>
              )
            })}
          </ul>
        </Bolum>
      )}

      {galeriVarMi(kart.fotolar.length) && (
        <Bolum kimlik={`${kimlik}-foto`} baslik={t('madrasas.panel.photos')}>
          <FotoGaleri fotolar={kart.fotolar} />
        </Bolum>
      )}

      {iletisimVarMi(iletisim) && (
        <Bolum kimlik={`${kimlik}-iletisim`} baslik={t('madrasas.panel.contact')}>
          {/* .dr-rows: boş satır gizli */}
          <ul className="mt-1 grid gap-0.5 overflow-hidden rounded-2xl border border-ink/8">
            {iletisim.ad !== '' && (
              <Satir icon="user" etiket={t('madrasas.panel.responsible')}>
                {iletisim.ad}
              </Satir>
            )}
            {iletisim.telefon && (
              <Satir icon="phone" etiket={t('madrasas.panel.phone')}>
                {/* Telefon numarası sağdan sola dilde de soldan sağa okunur */}
                <bdi dir="ltr">{iletisim.telefon}</bdi>
              </Satir>
            )}
            {iletisim.ziyaret && (
              <Satir icon="clock" etiket={t('madrasas.panel.visit')} oz={parcaOz({ text: iletisim.ziyaret.text, lang: iletisim.ziyaret.lang })}>
                {iletisim.ziyaret.text}
              </Satir>
            )}
          </ul>
        </Bolum>
      )}

      {/* .dr-link */}
      <Link
        href="/kayit-ve-iletisim"
        className="mt-2 inline-flex items-center gap-2 self-start border-b border-current pb-1 text-sm font-semibold text-ink md:text-[15px]"
      >
        <span className="wrap-anywhere">{t('madrasas.panel.registerLink')}</span>
        <Icon name="arrow" className="size-4 flex-none" />
      </Link>
    </div>
  )
}

// reference.css .dr-sub + altındaki liste; ilk satır `.mdr .dr-sub{margin-top:14px}`
function Bolum({ kimlik, baslik, children }: { kimlik: string; baslik: string; children: ReactNode }) {
  return (
    <section aria-labelledby={kimlik} className="mt-3.5 flex flex-col gap-3">
      <h3 id={kimlik} className="font-sans text-[13px] leading-none font-semibold tracking-[.14em] text-gold-ink">
        {baslik}
      </h3>
      {children}
    </section>
  )
}

function EylemBaglantisi({ href, simge, metin, etiket, yeniSekme }: { href: string | null; simge: IconAdi; metin: string; etiket: string; yeniSekme?: boolean }) {
  const icerik = (
    <>
      <Icon name={simge} className="size-[18px] flex-none" />
      {metin}
    </>
  )
  // Geçerli numara yoksa (yer tutucu) eylem aynı görünümde ama bağlantısız çizilir.
  return href ? (
    <a href={href} aria-label={etiket} className={cn(EYLEM_SINIFI, EYLEM_ACIK)} {...(yeniSekme ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {icerik}
    </a>
  ) : (
    <span role="img" aria-label={etiket} className={cn(EYLEM_SINIFI, EYLEM_ACIK)}>
      {icerik}
    </span>
  )
}

// "Okunan eser: <eser>" — önek arayüz metnindedir (`programs.panel.bookPrefix`), eser kendi diliyle işaretlenir
function KitapSatiri({ kitap, sablon, oz }: { kitap: YerelParca; sablon: (kitap: string) => string; oz: { lang?: string; dir?: 'ltr' } }) {
  const IS = '\u0001'
  const [once = '', sonra = ''] = sablon(IS).split(IS)
  return (
    <small className="basis-full text-[13px] text-ink-3 wrap-anywhere">
      {once}
      <span {...oz}>{kitap.text}</span>
      {sonra}
    </small>
  )
}

// reference.css .dr-rows li / .ico / span / b
function Satir({ icon, etiket, oz, children }: { icon: IconAdi; etiket: string; oz?: { lang?: string; dir?: 'ltr' }; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3.5 bg-white px-4 py-3.5">
      <Icon name={icon} className="size-[19px] flex-none text-gold-ink" />
      <span className="min-w-24 flex-none text-[13px] text-ink-3">{etiket}</span>
      <b {...oz} className="min-w-0 text-[15.5px] font-semibold wrap-anywhere">
        {children}
      </b>
    </li>
  )
}
