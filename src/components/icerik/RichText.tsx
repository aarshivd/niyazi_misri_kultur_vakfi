import type { ReactNode } from 'react'
import { Icon } from '@/components/ui/Icon'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/cn'
import type { Dil } from '@/lib/diller'
import type { Yerel } from '@/lib/yerel'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import type { ZenginMetin, ZenginSatiriciDugum } from '@/lib/zengin-metin'

// reference.css .prose (satır 440-446, telefon 805): 18,5 px / 1,78 (telefon 16,5 / 1,72), en çok 700 px, paragraflar arası 18 px, kalın metin koyu.
// `makale` türü duyuru ve yasal sayfaların gövdesidir (`.art .prose`: tam genişlik, h2 30 px, madde işaretli liste).
const TABAN =
  'max-w-[700px] text-[16.5px] leading-[1.72] text-pretty wrap-anywhere md:text-[18.5px] md:leading-[1.78] [&_p+p]:mt-[18px] ' +
  '[&_a]:font-medium [&_a]:underline [&_a]:underline-offset-4 [&_.rt-h2]:font-serif [&_.rt-h2]:font-semibold [&_.rt-h3]:font-serif [&_.rt-h3]:font-semibold ' +
  '[&_ol]:ps-5 [&_ol]:list-decimal [&_ol>li+li]:mt-2 [&_ul]:mt-[14px] [&_ol]:mt-[14px] [&_p+ul]:mt-[18px] [&_p+ol]:mt-[18px]'

const TON = {
  acik: 'text-ink-2 [&_strong]:font-semibold [&_strong]:text-ink [&_a]:text-gold-ink [&_.rt-h2]:text-ink [&_.rt-h3]:text-ink',
  koyu: 'text-white/82 [&_strong]:font-semibold [&_strong]:text-white [&_a]:text-gold [&_.rt-h2]:text-white [&_.rt-h3]:text-white',
} as const

const TUR = {
  duz: '[&_ul]:ps-5 [&_ul]:list-disc [&_ul>li+li]:mt-2 [&_.rt-h2]:mt-8 [&_.rt-h2]:mb-3 [&_.rt-h2]:text-[26px] [&_.rt-h2]:leading-[1.2] [&_.rt-h3]:mt-6 [&_.rt-h3]:mb-2 [&_.rt-h3]:text-[21px] [&_.rt-h3]:leading-[1.25]',
  makale:
    'max-w-none [&_ul]:grid [&_ul]:list-none [&_ul]:gap-2.5 [&_.rt-h2]:mt-[34px] [&_.rt-h2]:mb-3 [&_.rt-h2]:text-[24px] md:[&_.rt-h2]:text-[30px] [&_.rt-h2]:leading-[1.2] [&_.rt-h3]:mt-6 [&_.rt-h3]:mb-2 [&_.rt-h3]:text-[22px] [&_.rt-h3]:leading-[1.25]',
} as const

function Satirici({ dugumler }: { dugumler: ZenginSatiriciDugum[] }): ReactNode {
  return dugumler.map((d, sira) => {
    if (d.tur === 'satirSonu') return <br key={sira} />
    if (d.tur === 'baglanti') {
      const ic = <Satirici dugumler={d.cocuklar} />
      return d.dis ? (
        <a key={sira} href={d.href} target="_blank" rel="noopener noreferrer">
          {ic}
        </a>
      ) : (
        <Link key={sira} href={d.href}>
          {ic}
        </Link>
      )
    }
    let metin: ReactNode = d.metin
    if (d.italik) metin = <em className="rtl:not-italic">{metin}</em>
    if (d.kalin) metin = <strong>{metin}</strong>
    return <span key={sira}>{metin}</span>
  })
}

type Props = {
  metin: Yerel<ZenginMetin> | null
  dil: Dil
  ton?: keyof typeof TON
  tur?: keyof typeof TUR
  /** Gövdenin yerleştiği başlık düzeyi: bölümün kendi başlığı h2 ise 1 verilir, editördeki h2 → h3, h3 → h4 çizilir (görünüm aynı kalır). */
  baslikKaydir?: 0 | 1
  className?: string
}

// Dönüştürülmüş zengin metin ağacını çizer (ham HTML yok). Metin yoksa ya da boşsa hiçbir şey çizilmez. Türkçeye düşen gövde `lang="tr"` ile işaretlenir.
export function RichText({ metin, dil, ton = 'acik', tur = 'duz', baslikKaydir = 0, className }: Props) {
  if (!metin || metin.text.length === 0) return null
  return (
    <div {...dilOznitelikleri(metin, dil)} className={cn(TABAN, TON[ton], TUR[tur], className)}>
      {metin.text.map((b, sira) => {
        if (b.tur === 'paragraf') {
          return (
            <p key={sira}>
              <Satirici dugumler={b.cocuklar} />
            </p>
          )
        }
        if (b.tur === 'baslik') {
          const Baslik = `h${b.seviye + baslikKaydir}` as 'h2' | 'h3' | 'h4'
          return (
            <Baslik key={sira} className={b.seviye === 2 ? 'rt-h2' : 'rt-h3'}>
              <Satirici dugumler={b.cocuklar} />
            </Baslik>
          )
        }
        const Liste = b.sirali ? 'ol' : 'ul'
        // reference.css `.art .prose li`: makalede madde işareti yerine altın tik (sıralı listede numara kalır).
        const tikli = tur === 'makale' && !b.sirali
        return (
          <Liste key={sira}>
            {b.ogeler.map((o, i) => (
              <li key={i} className={tikli ? 'flex gap-3' : undefined}>
                {tikli && <Icon name="check" className="mt-[5px] size-[18px] flex-none text-gold-ink" />}
                {tikli ? (
                  // reference.css: `text-wrap:pretty` yalnızca `p` içindir; madde metni normal sarılır (kök `text-pretty` mirası kapatılır)
                  <span className="min-w-0 text-wrap">
                    <Satirici dugumler={o} />
                  </span>
                ) : (
                  <Satirici dugumler={o} />
                )}
              </li>
            ))}
          </Liste>
        )
      })}
    </div>
  )
}
