'use client'

import { Button, toast, useAllFormFields, useLocale } from '@payloadcms/ui'
import { reduceFieldsToValues } from 'payload/shared'
import { useMemo, useSyncExternalStore } from 'react'
import { PANEL_METINLERI } from '../metinler'

// Duyuru düzenleme ekranında "WhatsApp metnini kopyala" (docs/06 → `announcements`): başlık, özet ve duyuru bağlantısından hazır
// metin üretir. Panel ile site aynı alanda çalıştığı için bağlantı `window.location.origin` ile kurulur.
const abonelikYok = () => () => {}

export function WhatsappMetniKopyala() {
  const [alanlar] = useAllFormFields()
  // Panelin kökeni yalnızca tarayıcıda bilinir; sunucu çıktısında (kayıt açıkken form durumu dolu gelir) `window` yoktur.
  const kok = useSyncExternalStore(abonelikYok, () => window.location.origin, () => '')
  const { code: dil } = useLocale()
  const m = PANEL_METINLERI.whatsappMetni

  const metin = useMemo(() => {
    const veri = reduceFieldsToValues(alanlar, true) as { title?: string; excerpt?: string; slug?: string }
    if (!veri.title) return null
    const baglanti = veri.slug && kok ? `${kok}/${dil}/duyurular/${veri.slug}` : null
    return [`*${veri.title}*`, veri.excerpt, baglanti].filter(Boolean).join('\n\n')
  }, [alanlar, dil, kok])

  const kopyala = async () => {
    if (!metin) return toast.error(m.baslikYok)
    try {
      await navigator.clipboard.writeText(metin)
      toast.success(m.kopyalandi)
    } catch {
      toast.error(m.kopyalanamadi)
    }
  }

  return (
    <div style={{ marginBlock: '1rem' }}>
      <h4 style={{ margin: 0 }}>{m.baslik}</h4>
      <p style={{ marginBlock: '0.25rem 0.75rem' }}>{m.aciklama}</p>
      <Button buttonStyle="secondary" size="small" onClick={kopyala} disabled={!metin}>
        {m.kopyala}
      </Button>
      {metin && (
        <pre style={{ whiteSpace: 'pre-wrap', marginBlock: '0.75rem 0', fontFamily: 'inherit' }}>{metin}</pre>
      )}
      {metin && !metin.includes('/duyurular/') && <p style={{ marginBlock: '0.5rem 0' }}>{m.kaydedinOnce}</p>}
    </div>
  )
}
