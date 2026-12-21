'use client'

// "Nerede görünür?" (docs/12 → "Nerede görünür?"): değişikliğin hangi sayfalarda görüneceğini bağlantılarıyla listeler. Liste, yayından sonra yenilenen adreslerle AYNI
// işlevden (`etki.ts → etkilenenAdresler`) gelir; sunucu uç noktası (`/api/panel/yayin-ozeti?yalnizEtki=1`) adresleri hesaplar, burada yalnızca etiketlenir.
// Bağlantılar açık dilde yayındaki sayfayı yeni sekmede açar. Çevirmen uç noktaya erişemez; kutu çizilmez.
import { useAuth, useDocumentInfo, useLocale } from '@payloadcms/ui'
import { useEffect, useState } from 'react'
import { etkiSatirlari } from '@/lib/etki-etiket'
import { PANEL_METINLERI } from '../metinler'
import type { YayinOzeti } from '@/payload/panel-uc-noktalari'

export function ImpactBox() {
  const { collectionSlug, globalSlug, id, lastUpdateTime } = useDocumentInfo()
  const { code: dil } = useLocale()
  const { user } = useAuth()
  const cevirmen = (user as { role?: string } | null)?.role === 'translator'
  const [ozet, setOzet] = useState<YayinOzeti | null>(null)
  const m = PANEL_METINLERI.etki

  useEffect(() => {
    if (cevirmen || (collectionSlug && !id)) return
    const sorgu = collectionSlug ? `koleksiyon=${collectionSlug}&id=${id}` : `global=${globalSlug}`
    let iptal = false
    void fetch(`/api/panel/yayin-ozeti?${sorgu}&yalnizEtki=1`, { credentials: 'include' })
      .then((y) => (y.ok ? (y.json() as Promise<YayinOzeti>) : null))
      .then((o) => {
        if (!iptal) setOzet(o)
      })
      .catch(() => undefined)
    return () => {
      iptal = true
    }
  }, [cevirmen, collectionSlug, globalSlug, id, lastUpdateTime])

  if (cevirmen || !ozet) return null
  const satirlar = etkiSatirlari({ yollar: ozet.etki.yollar, tum: ozet.etki.tum }, ozet.bununSayfasi)
  if (satirlar.length === 0) return null

  return (
    <section data-etki-kutusu aria-label={m.baslik} style={{ marginBlockEnd: '1.5rem' }}>
      <h4 style={{ margin: 0 }}>{m.baslik}</h4>
      <p style={{ marginBlock: '0.25rem 0.5rem', opacity: 0.8 }}>{ozet.yayinda ? m.yayindaAciklama : m.taslakAciklama}</p>
      <ul style={{ margin: 0, paddingInlineStart: '1.1rem', display: 'grid', gap: '0.25rem' }}>
        {satirlar.map((s) => (
          <li key={`${s.yol ?? 'x'}-${s.etiket}`}>
            {s.yol ? (
              <a href={s.yol === '/' ? `/${dil}` : `/${dil}${s.yol}`} target="_blank" rel="noreferrer">
                {s.etiket}
              </a>
            ) : (
              s.etiket
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
