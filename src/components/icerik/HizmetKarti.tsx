import type { ReactNode } from 'react'
import { Icon } from '@/components/ui/Icon'
import { Photo } from '@/components/ui/Photo'
import { Link } from '@/i18n/navigation'
import type { Dil } from '@/lib/diller'
import type { PublicGorsel } from '@/lib/public-dto'
import type { Yerel } from '@/lib/yerel'
import { dilOznitelikleri, icAdres } from '@/lib/yerel-gosterim'

export type HizmetKartiVerisi = {
  title: Yerel<string>
  description: Yerel<string> | null
  image: PublicGorsel | null
  /** İç adres; boşsa veya geçersizse kart bağlantısız çizilir. */
  href: string | null
  linkLabel?: Yerel<string> | null
}

// reference.css .scard: üstte 190 px görsel, altında başlık, açıklama ve bağlantı yazısı. Telefonda 112 px görselli yatay kart.
// Vakfımız "Neler yapıyoruz" ve Sayfalar `cards` bloğu aynı kartı kullanır.
const KART = 'glass flex min-w-0 flex-col overflow-hidden text-ink max-md:grid max-md:grid-cols-[112px_minmax(0,1fr)]'

export function HizmetKarti({ hizmet, dil, varsayilanEtiket }: { hizmet: HizmetKartiVerisi; dil: Dil; varsayilanEtiket: string }) {
  const href = icAdres(hizmet.href)
  const gorsel = hizmet.image
  const icerik: ReactNode = (
    <>
      <Photo
        src={gorsel?.url}
        alt={gorsel?.alt ?? ''}
        focalX={gorsel?.focalX} blur={gorsel?.blurDataURL}
        focalY={gorsel?.focalY}
        sizes="(min-width: 1101px) 33vw, (min-width: 701px) 50vw, 112px"
        className="h-[190px] flex-none max-md:h-auto max-md:min-h-full"
      />
      <div className="flex flex-1 flex-col gap-1.5 p-4 md:gap-2.5 md:px-[26px] md:py-6">
        <h3
          {...dilOznitelikleri(hizmet.title, dil)}
          className="font-serif text-[19px] leading-[1.25] font-semibold wrap-anywhere md:text-[23px]"
        >
          {hizmet.title.text}
        </h3>
        {hizmet.description && (
          <p {...dilOznitelikleri(hizmet.description, dil)} className="text-[14.5px] text-pretty text-ink-2 wrap-anywhere md:text-[16px]">
            {hizmet.description.text}
          </p>
        )}
        {href && (
          <span className="mt-auto inline-flex items-center gap-2 pt-2 text-[15.5px] font-semibold text-ink">
            <span {...(hizmet.linkLabel ? dilOznitelikleri(hizmet.linkLabel, dil) : {})} className="min-w-0 wrap-anywhere">
              {hizmet.linkLabel?.text ?? varsayilanEtiket}
            </span>
            <Icon name="arrow" className="size-[17px]" />
          </span>
        )}
      </div>
    </>
  )
  return href ? (
    <Link href={href} className={KART}>
      {icerik}
    </Link>
  ) : (
    <div className={KART}>{icerik}</div>
  )
}
