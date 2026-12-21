'use client'

// reference.css .share: "Paylaş:" + WhatsApp, X, Facebook, bağlantıyı kopyala. Yalnızca bağlantılar: sayfaya dış betik yüklenmez.
// Adresler paylaşım hizmetlerinin genel paylaşım biçimleridir (docs/04-sayfalar/06-duyurular.md); `url` sunucunun bildiği tam adrestir.
import { useTranslations } from 'next-intl'
import { usePanoyaKopyala } from '@/components/sayfa/usePanoyaKopyala'
import { Icon } from '@/components/ui/Icon'
import type { IconAdi } from '@/components/ui/icon-adlari'
import { cn } from '@/lib/cn'

const DUGME = 'grid size-[42px] flex-none place-items-center rounded-full border border-[rgba(16,25,23,.14)] bg-white text-ink hover:border-ink'

export function PaylasBaglantilari({ url, baslik, className }: { url: string; baslik: string; className?: string }) {
  const t = useTranslations('announcements')
  const tEylem = useTranslations('actions')
  const { kopyalandi, kopyala } = usePanoyaKopyala()

  const baglantilar: { ad: string; href: string; simge: IconAdi }[] = [
    { ad: t('shareWhatsapp'), href: `https://wa.me/?text=${encodeURIComponent(`${baslik} ${url}`)}`, simge: 'wa' },
    { ad: t('shareX'), href: `https://x.com/intent/post?url=${encodeURIComponent(url)}&text=${encodeURIComponent(baslik)}`, simge: 'x' },
    { ad: t('shareFacebook'), href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, simge: 'fb' },
  ]

  return (
    <div className={cn('flex flex-wrap items-center gap-2.5 border-t border-[rgba(16,25,23,.1)] pt-6 text-[14.5px] text-ink-3 md:mt-[34px]', className)}>
      <span>{t('shareLabel')}</span>
      {baglantilar.map((b) => (
        <a key={b.simge} href={b.href} aria-label={b.ad} target="_blank" rel="noopener noreferrer" className={DUGME}>
          <Icon name={b.simge} className="size-[18px]" />
        </a>
      ))}
      <button type="button" aria-label={tEylem('copyLink')} onClick={() => kopyala(url)} className={DUGME}>
        <Icon name="link" className="size-[18px]" />
      </button>
      <span role="status" aria-live="polite" className="text-[14px] text-gold-ink wrap-anywhere">
        {kopyalandi ? tEylem('linkCopied') : ''}
      </span>
    </div>
  )
}
