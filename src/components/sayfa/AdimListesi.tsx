import { cn } from '@/lib/cn'

export type AdimVerisi = {
  baslik: string
  metin?: string | null
  /** Türkçeye düşen metin için `dilOznitelikleri(...)` çıktısı (`lang="tr"`, Arapçada `dir="ltr"`). */
  baslikOznitelik?: { lang?: string; dir?: 'ltr' | 'rtl' }
  metinOznitelik?: { lang?: string; dir?: 'ltr' | 'rtl' }
}

// Üçten fazla adımda satır sayısı dengelenir (4 → 2×2 / 4'lü, 5 → 3+2); üç adım tasarımdaki gibi tek satır.
const SUTUNLAR: Record<number, string> = {
  1: 'md:grid-cols-1',
  2: 'md:grid-cols-2',
  3: 'md:grid-cols-3',
  4: 'md:grid-cols-2 lg:grid-cols-4',
  5: 'md:grid-cols-2 lg:grid-cols-3',
}

// reference.css .ksteps: numaralı adım kartları (Kayıt ve İletişim "Üç adımda kayıt"; Sayfalar `steps` bloğu).
export function AdimListesi({ adimlar, className }: { adimlar: readonly AdimVerisi[]; className?: string }) {
  if (adimlar.length === 0) return null
  return (
    <ol className={cn('grid grid-cols-1 gap-2.5 md:gap-4', SUTUNLAR[Math.min(adimlar.length, 5)], className)}>
      {adimlar.map((adim, sira) => (
        <li
          key={sira}
          className="flex min-w-0 items-start gap-3.5 rounded-[20px] border border-white/90 bg-white/62 p-4 shadow-[0_14px_34px_rgba(38,58,76,.08)] md:px-[22px] md:py-5"
        >
          <b className="grid size-9 flex-none place-items-center rounded-full bg-ink font-sans text-base leading-none font-semibold text-gold">
            {sira + 1}
          </b>
          <div className="min-w-0">
            <strong
              {...adim.baslikOznitelik}
              className="block font-serif text-[17px] leading-[1.25] font-semibold text-ink wrap-anywhere md:text-[19px]"
            >
              {adim.baslik}
            </strong>
            {adim.metin && (
              <span {...adim.metinOznitelik} className="mt-1 block text-[15px] text-ink-2 wrap-anywhere">
                {adim.metin}
              </span>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}
