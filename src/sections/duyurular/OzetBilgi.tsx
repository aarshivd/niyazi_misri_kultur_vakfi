// reference.css .keyinfo: özet bilgi kutusu (Son başvuru, Dönem, Yer, Bilgi) ve iki düğme. Yalnızca dolu alanlar çizilir; hiç alan yoksa
// kutu yalnızca düğmelerle görünür. Masaüstünde sağda yapışkan, telefonda kapak görselinin hemen altında.
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import type { IconAdi } from '@/components/ui/icon-adlari'

export type OzetSatiri = {
  simge: IconAdi
  etiket: string
  deger: string
  /** Türkçeye düşen metin için `lang`/`dir` (`dilOzellikleri` çıktısı). */
  oznitelik?: { lang?: string; dir?: 'ltr' }
  /** Değer bağlantıysa (ör. `tel:`). */
  href?: string | null
  /** Sayı/telefon gibi soldan sağa değer: sağdan sola sayfada (Arapça) gruplar ters dizilmesin diye `<bdi dir="ltr">`. */
  ltr?: boolean
}

type Props = {
  baslik: string
  satirlar: readonly OzetSatiri[]
  /** WhatsApp eylemi: `href` yoksa (geçersiz/yer tutucu numara) bağlantısız ama görünür; hiç numara yoksa null. */
  wa: { etiket: string; href: string | null } | null
  kayit: { etiket: string; href: string }
}

const deger = (s: OzetSatiri) => (s.ltr ? <bdi dir="ltr">{s.deger}</bdi> : s.deger)

export function OzetBilgi({ baslik, satirlar, wa, kayit }: Props) {
  return (
    <aside aria-label={baslik} className="glass px-6 pt-6 pb-5 max-md:order-2 lg:sticky lg:top-5">
      {satirlar.length > 0 && (
        <>
          <h3 className="font-serif text-[22px] leading-[1.2] font-semibold">{baslik}</h3>
          <ul className="mt-3.5 grid gap-0.5 overflow-hidden rounded-[14px] border border-[rgba(16,25,23,.08)]">
            {satirlar.map((s) => (
              <li key={s.simge} className="flex items-start gap-3 bg-white/75 px-3.5 py-[13px]">
                <Icon name={s.simge} className="mt-0.5 size-[18px] flex-none text-gold-ink" />
                <div className="min-w-0">
                  <span className="block text-[12.5px] text-ink-3">{s.etiket}</span>
                  <b {...s.oznitelik} className="block text-[15px] font-semibold wrap-anywhere">
                    {s.href ? <a href={s.href}>{deger(s)}</a> : deger(s)}
                  </b>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className={satirlar.length > 0 ? 'mt-4 grid gap-2.5' : 'grid gap-2.5'}>
        {wa &&
          (wa.href ? (
            <Button variant="ink" icon="wa" href={wa.href} target="_blank" rel="noopener noreferrer" className="h-[52px]! w-full text-[15.5px]!">
              {wa.etiket}
            </Button>
          ) : (
            <Button variant="ink" icon="wa" aria-disabled="true" className="h-[52px]! w-full text-[15.5px]!">
              {wa.etiket}
            </Button>
          ))}
        <Button variant="line" iconEnd="arrow" href={kayit.href} className="h-[52px]! w-full text-[15.5px]!">
          {kayit.etiket}
        </Button>
      </div>
    </aside>
  )
}
