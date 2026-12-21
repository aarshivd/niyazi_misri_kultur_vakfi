'use client'

// Duyurular sayfasının istemci kısmı (docs/04-sayfalar/06-duyurular.md). Sunucu sayfası `searchParams` okumaz: kategori ve ay adreste
// (`?kategori`, `?ay`) tutulur, `useSearchParams` ile okunur ve `router.replace` ile yazılır. Kartların tamamı (en çok 60) sayfayla gelir;
// "Daha fazla göster" yalnızca görünen sayıyı artırır (süzgeç değişince 6'ya döner). `DuyurularVarsayilan`, `<Suspense>` yedeği ve ISR HTML'idir:
// aynı görünümün süzgeçsiz hâli.
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { FilterChip } from '@/components/ui/FilterChip'
import { SisZemin } from '@/components/ui/SisZemin'
import { usePathname, useRouter } from '@/i18n/navigation'
import { sorguNesnesi } from '@/lib/sorgu'
import { DUYURU_KATEGORILERI } from '@/components/ui/CategoryLabel'
import { DuyuruKarti } from './DuyuruKarti'
import type { DuyuruKartVerisi, YaklasanEtkinlik } from './duyuru-verisi'
import { arsivAylari, duyuruGorunumu, filtreParametreleri, filtreyiOku, GORUNEN_ADIM, VARSAYILAN_FILTRE, type DuyuruFiltresi } from './filtre'
import { SabitDuyuru } from './SabitDuyuru'
import { YanSutun } from './YanSutun'

export type DuyurularVerisi = {
  /** Sunucunun "şimdi"si (ISO). */
  an: string
  kartlar: readonly DuyuruKartVerisi[]
  etkinlikler: readonly YaklasanEtkinlik[]
  /** Site ayarları → WhatsApp kanalı adresi (boş olabilir). */
  kanalUrl: string
  visualTest: boolean
  /** VAPID açık anahtarı (`lib/config.ts`); boşsa bildirim düğmesi çizilmez. */
  vapidKey: string
}

type GovdeProps = DuyurularVerisi & {
  filtre: DuyuruFiltresi
  /** Görünen ızgara kartı sayısı. */
  adet?: number
  /** "Daha fazla göster"den sonra odağın gideceği kartın ızgaradaki sırası (düğme son basışta kalkar, odak belge başına düşmesin). */
  odak?: number | null
  onKategori?: (kategori: DuyuruFiltresi['kategori']) => void
  onDahaFazla?: () => void
}

const KATEGORI_SECENEKLERI = [null, ...DUYURU_KATEGORILERI] as const

function DuyurularGovde({ an, kartlar, etkinlikler, kanalUrl, visualTest, vapidKey, filtre, adet = GORUNEN_ADIM, odak = null, onKategori, onDahaFazla }: GovdeProps) {
  const t = useTranslations('announcements')
  const tKategori = useTranslations('categories')
  const gorunum = useMemo(() => duyuruGorunumu(kartlar, filtre), [kartlar, filtre])
  const aylar = useMemo(() => arsivAylari(kartlar), [kartlar])
  const gorunen = gorunum.izgara.slice(0, adet)
  const bos = gorunum.sabit === null && gorunum.izgara.length === 0
  const izgaraRef = useRef<HTMLDivElement>(null)

  // Yeni açılan ilk karta odak: "Daha fazla göster" son basışta DOM'dan kalkar, odak belge başına düşmesin (klavye ve ekran okuyucu).
  useEffect(() => {
    if (odak === null) return
    izgaraRef.current?.querySelectorAll<HTMLElement>('a')[odak]?.focus({ preventScroll: false })
  }, [odak, adet])

  return (
    // reference.css .sec.light: sis zemini, üst boşluk 52 px (inline), alt 80 px (telefonda 64)
    <section className="relative bg-mist pt-[52px] pb-16 text-ink md:pb-20">
      <SisZemin />
      <div className="wrap">
        {/* .dbar: telefonda tek satır, yatay kayar (kenardan kenara) */}
        <div
          role="group"
          aria-label={tKategori('label')}
          className="-mx-5 mb-5 flex items-center gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:mx-0 md:mb-[30px] md:flex-wrap md:overflow-visible md:p-0 [&::-webkit-scrollbar]:hidden"
        >
          {KATEGORI_SECENEKLERI.map((k) => (
            <FilterChip key={k ?? 'tumu'} zemin="acik" on={filtre.kategori === k} onClick={() => onKategori?.(k)}>
              {tKategori(k ?? 'tumu')}
            </FilterChip>
          ))}
        </div>

        {/* .dlay */}
        <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0" aria-live="polite">
            {/* Başlık hiyerarşisi: h1 → h2 → kart başlıkları (h3); sabitlenmiş duyuru yokken de düzey atlanmaz */}
            <h2 className="sr-only">{t('title')}</h2>
            {gorunum.sabit && <SabitDuyuru kart={gorunum.sabit} />}
            {gorunen.length > 0 && (
              <div ref={izgaraRef} className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-[22px]">
                {gorunen.map((k) => (
                  <DuyuruKarti key={k.slug} kart={k} />
                ))}
              </div>
            )}
            {bos && <p className="glass px-6 py-10 text-center text-[16.5px] text-ink-2">{t('empty')}</p>}
            {gorunum.izgara.length > adet && (
              <div className="mt-[30px] flex justify-center">
                <Button variant="line" onClick={onDahaFazla}>
                  {t('loadMore')}
                </Button>
              </div>
            )}
          </div>
          <YanSutun kanalUrl={kanalUrl} visualTest={visualTest} vapidKey={vapidKey} etkinlikler={etkinlikler} an={an} aylar={aylar} filtre={filtre} />
        </div>
      </div>
    </section>
  )
}

/** Adrese bağlı sürüm: `<Suspense>` içinde çizilir (`useSearchParams`). */
export function DuyurularIstemci(veri: DuyurularVerisi) {
  const arama = useSearchParams()
  const router = useRouter()
  const yol = usePathname()
  const filtre = useMemo(() => filtreyiOku(arama), [arama])
  const anahtar = filtreParametreleri(filtre).toString()
  // Görünen sayı süzgeçle birlikte tutulur: süzgeç değişince ilk 6'ya döner ve eski sayı geri gelmez (durum da sıfırlanır).
  const [acik, setAcik] = useState<{ anahtar: string; adet: number; odak: number | null }>({ anahtar, adet: GORUNEN_ADIM, odak: null })
  if (acik.anahtar !== anahtar) setAcik({ anahtar, adet: GORUNEN_ADIM, odak: null })
  const adet = acik.anahtar === anahtar ? acik.adet : GORUNEN_ADIM
  const odak = acik.anahtar === anahtar ? acik.odak : null

  const kategoriDegistir = useCallback(
    (kategori: DuyuruFiltresi['kategori']) => {
      router.replace({ pathname: yol, query: sorguNesnesi(filtreParametreleri({ ...filtre, kategori })) }, { scroll: false })
    },
    [filtre, router, yol],
  )
  const dahaFazla = useCallback(() => setAcik({ anahtar, adet: adet + GORUNEN_ADIM, odak: adet }), [anahtar, adet])

  return <DuyurularGovde {...veri} filtre={filtre} adet={adet} odak={odak} onKategori={kategoriDegistir} onDahaFazla={dahaFazla} />
}

/** `<Suspense>` yedeği ve ISR HTML'i: süzgeçsiz, etkileşimsiz (bağlanınca adrese bağlı sürüm devralır). */
export function DuyurularVarsayilan(veri: DuyurularVerisi) {
  return <DuyurularGovde {...veri} filtre={VARSAYILAN_FILTRE} />
}
