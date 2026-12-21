import { Photo } from '@/components/ui/Photo'
import type { PublicGorunum } from '@/lib/public-dto'
import './Risale.css'

// reference.css .harch: sayfa başlığının sağ sütunundaki kemer köşeli kütüphane görseli (Görünüm ve düzen → Risale-i Nur görseli).
// Süs görseli sayılmaz: alt metni Medya'dan gelir. Tasarım konumu 82% center.
export function RisaleKemer({ gorsel }: { gorsel: PublicGorunum['pageImages']['risaleImage'] }) {
  return (
    <div className="risale-kemer">
      <Photo
        src={gorsel.image.url}
        alt={gorsel.image.alt}
        focalX={gorsel.image.focalX} blur={gorsel.image.blurDataURL}
        focalY={gorsel.image.focalY}
        tasarimKonumu={gorsel.position === 'tasarim' ? { masaustu: '82% center', telefon: '82% center' } : undefined}
        priority
        sizes="(min-width: 1101px) 440px, (min-width: 701px) 420px, 100vw"
        className="size-full"
      />
    </div>
  )
}
