// Ortak "Takvim bandı" (ana sayfa · Haftalık program ve Programlar sayfası): reference.css `.band` — görsel + örtü + simge + başlık/metin + eylemler.
// Eylem düğmeleri `children` olarak gelir (tasarımda iki sayfada farklı); altlarında "Bağlantıyı kopyala" metin bağlantısı her iki yerde de görünür.
import type { ReactNode } from 'react'
import { Icon } from '@/components/ui/Icon'
import { Photo } from '@/components/ui/Photo'
import type { IconAdi } from '@/components/ui/icon-adlari'
import { cn } from '@/lib/cn'
import type { PublicGorunum } from '@/lib/public-dto'
import { KopyalaBaglantisi } from './KopyalaBaglantisi'
import './TakvimBandi.css'

export type TakvimBandiProps = {
  baslik: string
  /** Boşsa metin satırı çizilmez (Sayfalar çağrı bandı). */
  metin?: string | null
  /** Metin Türkçeye düşmüşse `dilOznitelikleri(...)` çıktısı. */
  metinOznitelik?: { lang?: string; dir?: 'ltr' | 'rtl' }
  baslikOznitelik?: { lang?: string; dir?: 'ltr' | 'rtl' }
  /** Başlığın düzeyi: bölümün kendi başlığı yoksa (Sayfalar çağrı bandı) `h2`; öntanımlı `h3`. */
  baslikEtiketi?: 'h2' | 'h3'
  baslikId?: string
  /** Görünüm ve düzen → `pageImages.bandImage`. */
  gorsel: PublicGorunum['pageImages']['bandImage']
  /** Bant simgesi: ana sayfada `cal`, Programlar'da `calplus` (tasarım: .bi içindeki #i-cal / #i-calplus). */
  simge?: IconAdi
  /** "Bağlantıyı kopyala" bağlantısı (takvim bandında var; Sayfalar çağrı bandında yok). */
  kopyala?: boolean
  /** Bandın üstündeki dış boşluk (bölüm içinde ardışık gelen bantta öntanımlı; kendi bölümünü taşıyan bantta kapatılır). */
  ustBosluk?: boolean
  /** Eylem düğmeleri (tasarıma göre ana sayfada ve Programlar'da farklı). */
  children: ReactNode
}

export function TakvimBandi({ baslik, metin, metinOznitelik, baslikOznitelik, baslikEtiketi: Baslik = 'h3', baslikId, gorsel, simge = 'cal', kopyala = true, ustBosluk = true, children }: TakvimBandiProps) {
  return (
    // reference.css .band
    <div className={cn('relative flex min-h-[196px] items-center overflow-hidden rounded-[26px] text-white shadow-[0_30px_70px_rgba(0,0,0,.35)]', ustBosluk && 'mt-7 md:mt-12')}>
      <div aria-hidden="true" className="absolute inset-0">
        <Photo
          src={gorsel.image.url}
          alt=""
          focalX={gorsel.image.focalX} blur={gorsel.image.blurDataURL}
          focalY={gorsel.image.focalY}
          tasarimKonumu={
            gorsel.position === 'tasarim' ? { masaustu: '100% 60%', telefon: '70% 50%' } : undefined
          }
          sizes="(min-width: 1441px) 1320px, 100vw"
          className="size-full"
        />
      </div>
      <div aria-hidden="true" className="ders-bant-ort" />
      <div className="relative grid w-full grid-cols-1 items-start gap-3 px-5 py-6 md:grid-cols-[auto_minmax(0,560px)] md:justify-start md:gap-x-7 md:gap-y-2 md:px-11 md:py-8">
        {/* .bi */}
        <span className="grid size-[52px] flex-none place-items-center rounded-full border border-gold/55 bg-black/22 text-gold md:size-[66px]">
          <Icon name={simge} className="size-7 [stroke-width:1.5]" />
        </span>
        <div className="min-w-0">
          <Baslik id={baslikId} {...baslikOznitelik} className="font-serif text-[25px] leading-[1.15] font-semibold text-balance wrap-anywhere md:text-[33px]">
            {baslik}
          </Baslik>
          {metin && (
            <p {...metinOznitelik} className="mt-2 text-[17px] text-white/84 text-pretty wrap-anywhere">
              {metin}
            </p>
          )}
        </div>
        {/* .acts + "Bağlantıyı kopyala": bağlantının 44 px hedefi bandın alt boşluğuna taşar (-mb-3), bant yüksekliği ~32 px büyür */}
        <div className="mt-1.5 md:col-start-2 md:mt-[18px]">
          <div className="flex w-full flex-col gap-3.5 md:w-auto md:flex-row md:flex-wrap">
            {children}
          </div>
          {kopyala && <KopyalaBaglantisi className="mt-1 -mb-3" />}
        </div>
      </div>
    </div>
  )
}
