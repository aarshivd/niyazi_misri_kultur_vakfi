import { getTranslations } from 'next-intl/server'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import type { Dil } from '@/lib/diller'

// reference.css .note: küçük bilgi satırı. Çevirisi tamamlanmamış dilde gövdenin başında "Bu içerik henüz çevrilmedi." (docs/07).
export async function CeviriNotu({ dil, className }: { dil: Dil; className?: string }) {
  const t = await getTranslations({ locale: dil, namespace: 'common' })
  return (
    <p className={cn('mb-5 flex gap-2.5 text-sm leading-normal text-ink-3', className)}>
      <Icon name="info" className="mt-px size-[18px] flex-none text-gold-ink" />
      <span>{t('untranslated')}</span>
    </p>
  )
}
