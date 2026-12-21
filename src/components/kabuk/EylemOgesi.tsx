import type { ReactNode } from 'react'
import { Icon } from '@/components/ui/Icon'
import type { Eylem } from './eylemler'

// Bağlantısı olan eylem `<a>`, olmayan (geçersiz numara) aynı görünümde `<span>`.
export function EylemOgesi({ eylem, className, simgeSinifi }: { eylem: Eylem; className: string; simgeSinifi?: string }): ReactNode {
  const icerik = (
    <>
      <Icon name={eylem.simge} className={simgeSinifi} />
      {eylem.etiket}
    </>
  )
  if (!eylem.href) return <span className={className}>{icerik}</span>
  return (
    <a href={eylem.href} className={className} {...(eylem.yeniSekme ? { target: '_blank', rel: 'nofollow noopener' } : {})}>
      {icerik}
    </a>
  )
}
