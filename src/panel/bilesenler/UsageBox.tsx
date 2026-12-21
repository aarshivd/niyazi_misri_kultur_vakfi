'use client'

// "Nerede kullanılıyor?" (docs/12 → "Kullanılan kayıt korunur"): kaydı kullanan, sitede görünen kayıtlar bağlantılarıyla. Silmeden ve yayından kaldırmadan önce görülür.
// Medya ekranında ayrıca medyanın taslaksız olduğu söylenir: alt metin ve odak noktası değişikliği hemen yayına girer. Çevirmen uç noktaya erişemez; kutu çizilmez.
import { useAuth, useDocumentInfo } from '@payloadcms/ui'
import { useEffect, useState } from 'react'
import { PANEL_METINLERI } from '../metinler'
import type { KullanimYaniti } from '@/payload/panel-uc-noktalari'

export function UsageBox() {
  const { collectionSlug, id, lastUpdateTime } = useDocumentInfo()
  const { user } = useAuth()
  const cevirmen = (user as { role?: string } | null)?.role === 'translator'
  const [yanit, setYanit] = useState<KullanimYaniti | null>(null)
  const m = PANEL_METINLERI.kullanim

  useEffect(() => {
    if (cevirmen || !collectionSlug || !id) return
    let iptal = false
    void fetch(`/api/panel/kullanim?koleksiyon=${collectionSlug}&id=${id}`, { credentials: 'include' })
      .then((y) => (y.ok ? (y.json() as Promise<KullanimYaniti>) : null))
      .then((o) => {
        if (!iptal) setYanit(o)
      })
      .catch(() => undefined)
    return () => {
      iptal = true
    }
  }, [cevirmen, collectionSlug, id, lastUpdateTime])

  if (cevirmen || !id) return null
  const medya = collectionSlug === 'media'

  return (
    <section data-kullanim-kutusu aria-label={m.baslik} style={{ marginBlockEnd: '1.5rem' }}>
      <h4 style={{ margin: 0 }}>{m.baslik}</h4>
      {yanit === null ? (
        <p style={{ marginBlock: '0.25rem 0' }}>{m.yukleniyor}</p>
      ) : yanit.kullanimlar.length === 0 ? (
        <p data-kullanilmiyor style={{ marginBlock: '0.25rem 0', opacity: 0.8 }}>
          {m.kullanilmiyor}
        </p>
      ) : (
        <>
          <p style={{ marginBlock: '0.25rem 0.5rem', opacity: 0.8 }}>{m.kullaniliyor(yanit.kullanimlar.length)}</p>
          <ul style={{ margin: 0, paddingInlineStart: '1.1rem', display: 'grid', gap: '0.25rem' }}>
            {yanit.kullanimlar.map((k) => (
              <li key={k.adres}>
                <a href={k.adres} target="_blank" rel="noreferrer">
                  {k.tur_etiketi}: {k.baslik}
                </a>
                {k.alan ? <span style={{ opacity: 0.7 }}> · {k.alan}</span> : null}
              </li>
            ))}
          </ul>
        </>
      )}
      {medya ? (
        <p data-medya-bilgisi style={{ marginBlock: '0.75rem 0', opacity: 0.8 }}>
          {m.medyaBilgisi}
        </p>
      ) : null}
    </section>
  )
}
