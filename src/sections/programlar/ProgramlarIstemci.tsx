'use client'

// Programlar sayfasının istemci kısmı (docs/04-sayfalar/04-programlar.md). Sunucu sayfası `searchParams` okumaz: filtre durumu adreste
// (`?donem ?tur ?ilce ?gorunum ?gun`) tutulur, `useSearchParams` ile okunur ve `router.replace` ile (geçmişe kayıt eklemeden) yazılır; `?ders=`
// (ders paneli) korunur. `ProgramlarVarsayilan`, `<Suspense>` yedeğidir: aynı görünümün varsayılan filtreli hâli (ISR HTML'i budur).
// "Şimdi" (bugün sütunu, aylık pencere) istemcide `useSimdi` ile hesaplanır; ilk çizim sunucunun anıyla yapılır.
import { useSearchParams } from 'next/navigation'
import { useCallback, useMemo, type ReactNode } from 'react'
import { useLocale } from 'next-intl'
import { useQueryPanel } from '@/components/panel/useQueryPanel'
import { usePathname, useRouter } from '@/i18n/navigation'
import type { Dil } from '@/lib/diller'
import { sorguNesnesi } from '@/lib/sorgu'
import { istanbulGunu } from '@/lib/tarih'
import { useSimdi } from '@/sections/home/useSimdi'
import { Ajanda } from './Ajanda'
import { BilgiSatiri } from './BilgiSatiri'
import { FiltreCubugu } from './FiltreCubugu'
import {
  etkinGorunum,
  filtreParametreleri,
  filtreyiOku,
  programGorunumu,
  VARSAYILAN_FILTRE,
  type ProgramFiltresi,
} from './filtre'
import { HaftalikTakvim, TurLejanti } from './HaftalikTakvim'
import { ProgramListesi } from './ProgramListesi'
import type { ProgramDersi, ProgramNotu } from './program-verisi'

export type ProgramlarVerisi = {
  /** Sunucunun "şimdi"si (ISO). */
  an: string
  dersler: readonly ProgramDersi[]
  notlar: readonly ProgramNotu[]
  /** Site ayarları `educationTerm`; boşsa dönemlik başlık çizilmez. */
  egitimDonemi: string
  /** Altta çizilen takvim bandı (sunucu bileşeni). */
  children?: ReactNode
}

export type GovdeProps = ProgramlarVerisi & {
  filtre: ProgramFiltresi
  degistir?: (parca: Partial<ProgramFiltresi>) => void
  /** Ders panelini açar (`?ders=<kısa-ad>`). */
  ac?: (slug: string) => void
}

export function ProgramlarGovde({
  an: anIso,
  dersler,
  notlar,
  egitimDonemi,
  filtre,
  degistir,
  ac,
  children,
}: GovdeProps) {
  const dil = useLocale() as Dil
  const an = useSimdi(anIso)
  const gorunum = useMemo(
    () => programGorunumu(dersler, notlar, filtre, an),
    [dersler, notlar, filtre, an],
  )
  const etkin = etkinGorunum(filtre)
  const aylikGunler = useMemo(
    () => (filtre.donem === 'aylik' ? gorunum.liste.map((o) => o.gun) : []),
    [filtre.donem, gorunum.liste],
  )

  return (
    <>
      <FiltreCubugu filtre={filtre} degistir={degistir} />
      {/* .sec.dark: üst boşluk 36 px (tasarımda satır içi padding-top) */}
      <section className="relative bg-night pt-9 pb-16 text-white md:pb-20">
        <div className="wrap">
          <BilgiSatiri
            filtre={filtre}
            an={an}
            dil={dil}
            aylikGunler={aylikGunler}
            egitimDonemi={egitimDonemi}
            degistir={degistir}
          />
          <div aria-live="polite">
            {etkin === 'takvim' ? (
              <>
                <HaftalikTakvim
                  hafta={gorunum.hafta}
                  bugun={istanbulGunu(an)}
                  dil={dil}
                  onAc={ac}
                />
                <TurLejanti />
                <Ajanda
                  hafta={gorunum.hafta}
                  gun={filtre.gun}
                  dil={dil}
                  onGun={(gun) => degistir?.({ gun })}
                  onAc={ac}
                />
              </>
            ) : (
              <ProgramListesi liste={gorunum.liste} dil={dil} onAc={ac} />
            )}
          </div>
          {children}
        </div>
      </section>
    </>
  )
}

/** Adrese bağlı sürüm: `<Suspense>` içinde çizilir (`useSearchParams`, `useQueryPanel`). */
export function ProgramlarIstemci(veri: ProgramlarVerisi) {
  const arama = useSearchParams()
  const router = useRouter()
  const yol = usePathname()
  const panel = useQueryPanel('ders')
  const filtre = useMemo(() => filtreyiOku(arama), [arama])

  const degistir = useCallback(
    (parca: Partial<ProgramFiltresi>) => {
      const yeni: ProgramFiltresi = { ...filtre, ...parca }
      // Dönem değişince gün seçimi sıfırlanır (aylık ve dönemlikte gün anlamsızdır).
      if (parca.donem !== undefined && parca.donem !== filtre.donem)
        yeni.gun = VARSAYILAN_FILTRE.gun
      const sorgu = new URLSearchParams(filtreParametreleri(yeni))
      const ders = arama.get('ders')
      if (ders !== null) sorgu.set('ders', ders)
      router.replace({ pathname: yol, query: sorguNesnesi(sorgu) }, { scroll: false })
    },
    [filtre, arama, router, yol],
  )

  return <ProgramlarGovde {...veri} filtre={filtre} degistir={degistir} ac={panel.ac} />
}

/** `<Suspense>` yedeği ve ISR HTML'i: varsayılan filtre, etkileşimsiz (bağlanınca adrese bağlı sürüm devralır). */
export function ProgramlarVarsayilan(veri: ProgramlarVerisi) {
  return <ProgramlarGovde {...veri} filtre={VARSAYILAN_FILTRE} />
}
