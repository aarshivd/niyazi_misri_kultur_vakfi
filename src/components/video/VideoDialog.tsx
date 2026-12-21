'use client'

import { useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { IconButton } from '@/components/ui/IconButton'
import { youtubeGommeAdresi } from '@/lib/youtube'

type Props = {
  /** Panelden gelen YouTube adresi (Site ayarları → tanıtım filmi). Geçersiz veya boşsa hiçbir şey çizilmez. */
  url: string | null | undefined
  /** Düğmenin erişilebilir adı (ör. "Tanıtım filmini izle"); pencerenin adı da budur. */
  ariaLabel: string
  className?: string
  /** Düğmenin içeriği (simge + metin). */
  children: ReactNode
}

// Tanıtım filmi düğmesi + video penceresi. Çerezsiz gömme (youtube-nocookie); iframe YALNIZCA pencere açılınca yüklenir, kapanınca kaldırılır:
// kullanıcı oynatmadan YouTube'a hiçbir istek gitmez. Esc, arka plan tıklaması ve odak hapsi `ui/Dialog`'dandır.
export function VideoDugmesi({ url, ariaLabel, className, children }: Props) {
  const t = useTranslations('actions')
  const [acik, setAcik] = useState(false)
  const adres = youtubeGommeAdresi(url)
  if (!adres) return null

  return (
    <>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        className={className}
        onClick={() => setAcik(true)}
      >
        {children}
      </button>
      <Dialog
        acik={acik}
        onKapat={() => setAcik(false)}
        aria-label={ariaLabel}
        data-video-penceresi=""
        className="inset-x-0 top-[8vh] mx-auto w-[min(960px,calc(100%-24px))] rounded-[20px] bg-hero p-2 text-white shadow-[0_30px_70px_rgba(0,0,0,.5)] md:p-3"
      >
        <div className="mb-2 flex justify-end">
          <IconButton icon="close" label={t('close')} onClick={() => setAcik(false)} />
        </div>
        <div className="aspect-video w-full overflow-hidden rounded-[14px] bg-black">
          {acik && (
            <iframe
              src={adres}
              title={ariaLabel}
              className="size-full border-0"
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          )}
        </div>
      </Dialog>
    </>
  )
}
