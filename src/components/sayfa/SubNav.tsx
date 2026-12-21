'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import type { IconAdi } from '@/components/ui/icon-adlari'
import { cn } from '@/lib/cn'

type Props = {
  ogeler: readonly { id: string; ad: string }[]
  /** Sağdaki düğme (ör. "Bize Ulaşın"); telefonda gizli. `href` null ise (geçersiz numara) düğme bağlantısız ama görünür; dış adres yeni sekmede açılır. */
  eylem?: { href: string | null; ad: string; simge?: IconAdi; yeniSekme?: boolean }
}

// reference.css .subnav: sayfa içi gezinme, yapışkan. Kaydırdıkça görünen bölüm etkin olur (IntersectionObserver). Vakfımız, Risale-i Nur,
// Kayıt ve İletişim sayfalarında kullanılır. Telefonda üst çubuğun (60 px) altında yapışır, sağ uç solar.
export function SubNav({ ogeler, eylem }: Props) {
  const t = useTranslations('nav')
  const [etkin, setEtkin] = useState(ogeler[0]?.id ?? '')

  useEffect(() => {
    const gorunen = new Map<string, boolean>()
    const gozlemci = new IntersectionObserver(
      (kayitlar) => {
        for (const k of kayitlar) gorunen.set(k.target.id, k.isIntersecting)
        // Belge sırasındaki ilk görünen bölüm; hiçbiri görünmüyorsa önceki kalır.
        const ilk = ogeler.find((o) => gorunen.get(o.id))
        if (ilk) setEtkin(ilk.id)
      },
      // Üstteki yapışkan çubuklar kadar pay, alttan %55: bölüm ekranın üst yarısına gelince etkin olur.
      { rootMargin: '-130px 0px -55% 0px' },
    )
    for (const o of ogeler) {
      const eleman = document.getElementById(o.id)
      if (eleman) gozlemci.observe(eleman)
    }
    return () => gozlemci.disconnect()
  }, [ogeler])

  return (
    <nav
      aria-label={t('pageSections')}
      className="sticky top-[60px] z-20 border-b border-white/8 bg-[color-mix(in_srgb,var(--color-night)_90%,transparent)] backdrop-blur-[14px] backdrop-saturate-[1.4] md:top-0"
    >
      <div className="mx-auto flex min-h-14 w-full max-w-[1440px] items-center gap-1.5 overflow-x-auto px-3.5 [mask-image:linear-gradient(90deg,#000_82%,transparent)] [scrollbar-width:none] md:min-h-16 md:px-10 md:[mask-image:none] xl:px-[60px] rtl:[mask-image:linear-gradient(270deg,#000_82%,transparent)] rtl:md:[mask-image:none]">
        {ogeler.map((o) => (
          <a
            key={o.id}
            href={`#${o.id}`}
            aria-current={etkin === o.id ? 'true' : undefined}
            className={cn(
              'inline-flex h-[38px] items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-[14px] font-medium hover:text-white md:h-[42px] md:px-[18px] md:text-[15px]',
              etkin === o.id ? 'bg-white/10 text-white' : 'text-white/78 hover:bg-white/6',
            )}
          >
            {o.ad}
          </a>
        ))}
        {eylem && (
          <>
            <span className="ms-auto max-md:hidden" />
            <Button
              {...(eylem.href
                ? { href: eylem.href, ...(eylem.yeniSekme ? { target: '_blank', rel: 'noopener noreferrer' } : {}) }
                : { type: 'button' as const, 'aria-disabled': true, tabIndex: -1 })}
              size="sm"
              icon={eylem.simge}
              className="h-[42px]! px-5! text-[15px]! max-md:hidden"
            >
              {eylem.ad}
            </Button>
          </>
        )}
      </div>
    </nav>
  )
}
