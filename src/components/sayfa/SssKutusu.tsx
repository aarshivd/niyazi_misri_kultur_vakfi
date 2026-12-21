import { Icon } from '@/components/ui/Icon'
import { sssLd } from '@/lib/json-ld'
import { JsonLd } from './JsonLd'
import type { Dil } from '@/lib/diller'
import type { Yerel } from '@/lib/yerel'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'

export type SssSorusu = { question: Yerel<string>; answer: Yerel<string> }

// reference.css .faq: cam kutuda `<details>` listesi (ilk soru açık) ve `FAQPage` yapısal verisi. Kayıt ve İletişim "Sık sorulanlar" ile
// Sayfalar `faq` bloğu aynı kutuyu kullanır. Yer tutucu (`[…]`) içeren soru ve cevaplar yapılandırılmış veriye girmez (yayından önce panelde
// doldurulur); hiç soru yoksa kutu ve veri çizilmez.
export function SssKutusu({ dil, sorular, baslik, baslikId }: { dil: Dil; sorular: readonly SssSorusu[]; baslik?: string | null; baslikId?: string }) {
  if (sorular.length === 0) return null

  const yayinlanabilir = sorular.filter((s) => !s.question.text.includes('[') && !s.answer.text.includes('['))
  const jsonLd = sssLd(yayinlanabilir.map((s) => ({ soru: s.question.text, cevap: s.answer.text })))

  return (
    <div className="glass min-w-0 px-6 py-3">
      {baslik && (
        <h2 id={baslikId} className="pt-3 pb-1.5 font-serif text-[23px] leading-[1.2] font-semibold wrap-anywhere">
          {baslik}
        </h2>
      )}
      {sorular.map((s, i) => (
        <details key={i} open={i === 0} className="group border-t border-[rgba(16,25,23,.1)] first-of-type:border-t-0">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 text-[15.5px] font-semibold [&::-webkit-details-marker]:hidden">
            <span {...dilOznitelikleri(s.question, dil)} className="min-w-0 wrap-anywhere">
              {s.question.text}
            </span>
            <Icon
              name="down"
              className="size-[18px] flex-none transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
            />
          </summary>
          <p {...dilOznitelikleri(s.answer, dil)} className="pb-4 text-[15px] text-ink-2 wrap-anywhere">
            {s.answer.text}
          </p>
        </details>
      ))}
      <JsonLd veri={jsonLd} />
    </div>
  )
}
