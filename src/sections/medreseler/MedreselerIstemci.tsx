'use client'

// Medreseler sayfasının istemci kısmı (docs/04-sayfalar/05-medreseler.md). Sunucu sayfası `searchParams` okumaz: durum adreste
// (`?ilce ?q ?yakin`, panel için `?medrese`) tutulur, `useSearchParams` ile okunur; ilçe ve "yakın" `router.replace` ile (geçmişe kayıt
// eklemeden), arama yazıldıkça `history.replaceState` ile yazılır (her tuşta gezinti yapılmaz). `MedreselerVarsayilan`, `<Suspense>` yedeğidir:
// aynı görünümün varsayılan (süzgeçsiz) hâli. "Şimdi" (Bu hafta) istemcide `useSimdi` ile hesaplanır.
// Düzen (reference.css .mlayout): ≥1101 px iki sütun (liste · yan sütun), altında tek sütun; telefonda harita listeden ÖNCE gelir
// (`.mside{display:contents}` + `.mapbig{order:-1}`): araçlar → çipler → harita → kartlar → Bu hafta → bilgi kutusu.
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MalatyaHaritaKarti } from '@/components/map/MalatyaMap'
import { useQueryPanel } from '@/components/panel/useQueryPanel'
import { usePathname, useRouter } from '@/i18n/navigation'
import { sorguNesnesi } from '@/lib/sorgu'
import { useSimdi } from '@/sections/home/useSimdi'
import type { ProgramDersi } from '@/sections/programlar/program-verisi'
import { Araclar, type YakinDurumu } from './Araclar'
import { BosDurum } from './BosDurum'
import { BuHafta } from './BuHafta'
import { MedreseKartiOgesi } from './MedreseKartiOgesi'
import {
  ARAMA_EN_FAZLA,
  VARSAYILAN_FILTRE,
  filtreParametreleri,
  filtreyiOku,
  medreseleriSuz,
  medreseliIlceler,
  yakinSirala,
  type MedreseKarti,
  type MedreselerFiltresi,
} from './medrese-verisi'
import { useEnYakin } from './useEnYakin'
import { ZiyaretKutusu } from './ZiyaretKutusu'

export type MedreselerVerisi = {
  /** Sunucunun "şimdi"si (ISO). */
  an: string
  kartlar: readonly MedreseKarti[]
  dersler: readonly ProgramDersi[]
  /** Genel hattın `+90…` WhatsApp numarası (medresesiz ilçe iletisi için); yoksa null. */
  genelWa: string | null
}

export type GovdeProps = MedreselerVerisi & {
  filtre: MedreselerFiltresi
  /** Arama kutusundaki ham metin. */
  girdi: string
  onGirdi?: (deger: string) => void
  onIlce?: (kod: string | null) => void
  yakin?: YakinDurumu
  yukleniyor?: boolean
  onYakin?: () => void
  yakinHatasi?: boolean
  /** "Bana en yakın" sonucu (kısa ad → tam sayı km); yoksa sıralama ve etiket yok. */
  km?: ReadonlyMap<string, number> | null
  /** Paneli açık medrese (kısa ad); kartı vurgulanır. */
  seciliMedrese?: string | null
  ac?: (slug: string) => void
}

// reference.css .sec.med: night-2 zemin + sağ üstte altın parıltı; inline padding-top 44 px, alt 80 (telefonda 64)
const BOLUM =
  'relative bg-night-2 bg-[radial-gradient(55%_70%_at_88%_8%,color-mix(in_srgb,var(--color-gold)_8%,transparent),transparent_60%)] pt-11 pb-16 text-white md:pb-20'

export function MedreselerGovde({
  an: anIso,
  kartlar,
  dersler,
  genelWa,
  filtre,
  girdi,
  onGirdi,
  onIlce,
  yakin = 'kapali',
  yukleniyor,
  onYakin,
  yakinHatasi,
  km = null,
  seciliMedrese = null,
  ac,
}: GovdeProps) {
  const t = useTranslations()
  const an = useSimdi(anIso)

  const ilceAdi = useCallback(
    (kod: string): string | null => (t.has(`districts.${kod}` as 'districts.kale') ? t(`districts.${kod}` as 'districts.kale') : null),
    [t],
  )
  const noktalar = useMemo(() => new Set(medreseliIlceler(kartlar)), [kartlar])
  const medreseAdlari = useMemo(() => new Map(kartlar.map((k) => [k.slug, k.ad.text] as const)), [kartlar])
  const liste = useMemo(
    () => yakinSirala(medreseleriSuz(kartlar, { ilce: filtre.ilce, q: girdi }, ilceAdi), km),
    [kartlar, filtre.ilce, girdi, ilceAdi, km],
  )
  const seciliIlceAdi = filtre.ilce ? (ilceAdi(filtre.ilce) ?? filtre.ilce) : ''

  return (
    <section className={BOLUM}>
      <div className="wrap">
        <Araclar
          girdi={girdi}
          onGirdi={onGirdi}
          secili={filtre.ilce}
          onIlce={onIlce}
          yakin={yakin}
          yukleniyor={yukleniyor}
          onYakin={onYakin}
          yakinHatasi={yakinHatasi}
        />

        {/* .mlayout */}
        <div className="grid grid-cols-1 gap-[18px] md:gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-start">
          {/* .mcol */}
          <div className="grid min-w-0 gap-3.5" aria-live="polite">
            {liste.map((k) => (
              <MedreseKartiOgesi
                key={k.slug}
                kart={k}
                ilce={ilceAdi(k.ilce) ?? k.ilceAdi}
                secili={seciliMedrese === k.slug}
                km={km?.get(k.slug)}
                onAc={ac}
              />
            ))}
            {liste.length === 0 &&
              (girdi.trim() !== '' ? (
                <BosDurum tur="arama" />
              ) : filtre.ilce !== null ? (
                <BosDurum tur="ilce" ilceAdi={seciliIlceAdi} genelWa={genelWa} />
              ) : null)}
          </div>

          {/* .mside: telefonda `display:contents` (harita listeden önce gelsin diye `.mapbig{order:-1}`) */}
          <div className="contents md:grid md:min-w-0 md:content-start md:gap-5">
            {/* .mapbig: 22 px iç boşluk (telefonda 14), başlık altı 10 px; telefonda `.mapc{margin-bottom:18px}` (reference.css) ızgara aralığının üstüne biner */}
            <MalatyaHaritaKarti
              secili={filtre.ilce}
              onSec={onIlce}
              noktalar={noktalar}
              className="order-first max-md:mb-[18px] md:order-none md:p-[22px]! [&>div:first-child]:mb-2.5"
            />
            <BuHafta dersler={dersler} an={an} ilce={filtre.ilce} medreseAdlari={medreseAdlari} />
            <ZiyaretKutusu />
          </div>
        </div>
      </div>
    </section>
  )
}

/** Adrese bağlı sürüm: `<Suspense>` içinde çizilir (`useSearchParams`, `useQueryPanel`, `useEnYakin`). */
export function MedreselerIstemci(veri: MedreselerVerisi) {
  const arama = useSearchParams()
  const router = useRouter()
  const yol = usePathname()
  const adlar = useMemo(() => veri.kartlar.flatMap((k) => k.slugAdlari), [veri.kartlar])
  const guncelAd = useMemo(() => new Map(veri.kartlar.flatMap((k) => k.slugAdlari.map((ad) => [ad, k.slug] as const))), [veri.kartlar])
  const panel = useQueryPanel('medrese', adlar, guncelAd)
  const filtre = useMemo(() => filtreyiOku(arama), [arama])
  // Arama metni yerel durumdur (her tuşta anında süzülür); adrese `replaceState` ile yansır. İlk değer adresten gelir.
  const [girdi, setGirdi] = useState(filtre.q)
  // Adrese en son kendimizin yazdığı arama metni: adres başka yoldan değişince (menü, geri tuşu) kutu da eşlenir; kendi yazımımız kutuyu ezmez.
  const yazilanQ = useRef(filtre.q)
  const bagli = useRef(true)
  const enYakin = useEnYakin(filtre.yakin)

  useEffect(() => {
    bagli.current = true
    return () => {
      bagli.current = false
    }
  }, [])

  useEffect(() => {
    if (filtre.q === yazilanQ.current) return
    yazilanQ.current = filtre.q
    setGirdi(filtre.q)
  }, [filtre.q])

  const degistir = useCallback(
    (parca: Partial<MedreselerFiltresi>) => {
      const sorgu = filtreParametreleri({ ...filtre, q: girdi, ...parca })
      // Konum izni beklenirken panel açılmış olabilir: açık panel adresten okunur (bayat kapanıştaki `arama` değil).
      const medrese = new URLSearchParams(window.location.search).get('medrese')
      if (medrese !== null) sorgu.set('medrese', medrese)
      yazilanQ.current = sorgu.get('q') ?? ''
      router.replace({ pathname: yol, query: sorguNesnesi(sorgu) }, { scroll: false })
    },
    [filtre, girdi, router, yol],
  )

  const girdiDegisti = useCallback((deger: string) => {
    setGirdi(deger)
    yazilanQ.current = deger.trim() !== '' ? deger.slice(0, ARAMA_EN_FAZLA) : ''
    const adres = new URL(window.location.href)
    if (deger.trim() !== '') adres.searchParams.set('q', deger)
    else adres.searchParams.delete('q')
    window.history.replaceState(window.history.state, '', adres)
  }, [])

  const yakinTikla = useCallback(async () => {
    // Etkinken tekrar basış sıralamayı kaldırır; aksi hâlde (ilk basış ya da `?yakin=1` ile gelip sonuç yoksa) konum istenir.
    if (filtre.yakin && enYakin.km !== null) {
      enYakin.temizle()
      degistir({ yakin: false })
      return
    }
    const basarili = await enYakin.getir()
    // İzin penceresi beklenirken başka sayfaya geçildiyse (bileşen söküldüyse) kullanıcıyı geri getirme.
    if (basarili && bagli.current) {
      setGirdi('')
      degistir({ yakin: true, ilce: null, q: '' })
    }
  }, [filtre.yakin, enYakin, degistir])

  const yakin: YakinDurumu = filtre.yakin ? (enYakin.km !== null ? 'etkin' : 'vurgulu') : 'kapali'
  const secili = panel.deger === null ? null : (veri.kartlar.find((k) => k.slugAdlari.includes(panel.deger as string))?.slug ?? null)

  return (
    <MedreselerGovde
      {...veri}
      filtre={filtre}
      girdi={girdi}
      onGirdi={girdiDegisti}
      onIlce={(ilce) => degistir({ ilce })}
      yakin={yakin}
      yukleniyor={enYakin.yukleniyor}
      onYakin={yakinTikla}
      yakinHatasi={enYakin.hata !== null}
      km={enYakin.km}
      seciliMedrese={secili}
      ac={panel.ac}
    />
  )
}

/** `<Suspense>` yedeği ve ISR HTML'i: süzgeçsiz, etkileşimsiz (bağlanınca adrese bağlı sürüm devralır). */
export function MedreselerVarsayilan(veri: MedreselerVerisi) {
  return <MedreselerGovde {...veri} filtre={VARSAYILAN_FILTRE} girdi="" />
}
