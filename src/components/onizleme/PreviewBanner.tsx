'use client'

// "Taslak önizleme · Çık" hapı (docs/12 → "Canlı önizleme"): sayfanın alt köşesinde sabit, düzeni kaydırmaz; telefonda sekme çubuğunun üstündedir.
// Taslak kipi tarayıcının tamamında geçerlidir; editör önizleme açıkken siteyi başka sekmede açarsa taslağı görür ve bunu buradan anlar.
// Panelin önizleme çerçevesi içinde yalnızca etiket görünür, "Çık" gösterilmez (çıkış panelden yapılır).
import { useSyncExternalStore } from 'react'

type Props = { etiket: string; cik: string }

const abonelikYok = () => () => {}

export function PreviewBanner({ etiket, cik }: Props) {
  // Sunucu çıktısında çerçeve içindeymiş gibi çizilir (bağlantı yok); tarayıcıda gerçek durum okunur.
  const cerceve = useSyncExternalStore(abonelikYok, () => window.top !== window.self, () => true)
  const yol = useSyncExternalStore(abonelikYok, () => `${window.location.pathname}${window.location.search}${window.location.hash}`, () => '')

  return (
    <div
      data-onizleme-hap
      role="status"
      className="fixed bottom-[94px] end-4 z-50 inline-flex min-h-11 items-center gap-2 rounded-full bg-gold px-4 text-[14px] font-semibold text-on-gold md:bottom-4"
    >
      <span>{etiket}</span>
      {!cerceve && yol ? (
        <>
          <span aria-hidden="true">·</span>
          <a href={`/api/onizleme/kapat?yol=${encodeURIComponent(yol)}`} className="underline underline-offset-2">
            {cik}
          </a>
        </>
      ) : null}
    </div>
  )
}
