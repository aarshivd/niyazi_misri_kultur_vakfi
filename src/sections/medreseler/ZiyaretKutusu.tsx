'use client'

import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/Button'
import { GlassDark } from '@/components/ui/Glass'
import { Icon } from '@/components/ui/Icon'

// reference.css .visit: "Tam konum haritalar uygulamasında" bilgi kutusu + İletişim düğmesi (/kayit-ve-iletisim#iletisim).
// Telefonda sarar, düğme tam genişlik olur.
export function ZiyaretKutusu() {
  const t = useTranslations('madrasas')
  return (
    <GlassDark className="flex flex-wrap items-center gap-[18px] p-5 md:flex-nowrap md:px-[26px] md:py-[22px]">
      <Icon name="mosque" className="size-7 flex-none text-gold" />
      <div className="min-w-0 md:flex-1 md:basis-[200px]">
        <b className="block font-serif text-[21px] leading-[1.25] font-semibold wrap-anywhere">{t('visitTitle')}</b>
        <span className="mt-1 block text-[15px] text-white/76 wrap-anywhere">{t('visitText')}</span>
      </div>
      <Button href="/kayit-ve-iletisim#iletisim" size="sm" className="w-full md:ms-auto md:w-auto">
        {t('visitContact')}
      </Button>
    </GlassDark>
  )
}
