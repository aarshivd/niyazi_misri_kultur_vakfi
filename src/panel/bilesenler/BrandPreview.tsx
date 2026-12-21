'use client'
/* eslint-disable @next/next/no-img-element -- Payload paneli kendi kabuğunda çalışır; next/image burada gerekmez */

// Marka önizlemesi (docs/12 → "Marka"): seçili uygulama simgesinin ana ekran ve tarayıcı sekmesi görünümü, paylaşım görselinin WhatsApp bağlantı kartı ve logonun üst çubuktaki hâli.
// Önizleme FORMDA seçili görsellerle çizilir (kaydedilmemiş seçim de görünür); site simgeleri yayınlanınca `/simge/<ad>`'dan sunulur. Yazılar koddaki öntanımlı marka yazısıdır.
import { useFormFields } from '@payloadcms/ui'
import { useEffect, useState } from 'react'
import tr from '@/messages/tr.json'
import { PANEL_METINLERI } from '../metinler'

type MedyaOzeti = { url: string | null; width: number | null; height: number | null }

function kimlik(deger: unknown): string | undefined {
  if (deger === null || deger === undefined || deger === '') return undefined
  if (typeof deger === 'object') {
    const id = (deger as { id?: string | number }).id
    return id === undefined ? undefined : String(id)
  }
  return String(deger as string | number)
}

function useMedya(id: string | undefined): MedyaOzeti | null {
  // Sonuç kimliğiyle saklanır: seçim değişince eski görsel kendiliğinden düşer (efektte eşzamanlı setState yok).
  const [alinan, setAlinan] = useState<{ id: string; medya: MedyaOzeti | null } | null>(null)
  useEffect(() => {
    if (!id) return
    let iptal = false
    fetch(`/api/media/${id}?depth=0`, { credentials: 'include' })
      .then((y) => (y.ok ? y.json() : null))
      .then((d: { url?: string | null; filename?: string | null; width?: number | null; height?: number | null } | null) => {
        // `url` sanal alandır; yoksa dosya adından Payload'ın dosya adresi kurulur.
        const url = d?.url ?? (d?.filename ? `/api/media/file/${encodeURIComponent(d.filename)}` : null)
        if (!iptal) setAlinan({ id, medya: d ? { url, width: d.width ?? null, height: d.height ?? null } : null })
      })
      .catch(() => {
        if (!iptal) setAlinan({ id, medya: null })
      })
    return () => {
      iptal = true
    }
  }, [id])
  return id && alinan?.id === id ? alinan.medya : null
}

const kutu = { border: '1px solid var(--theme-elevation-150)', borderRadius: 'var(--style-radius-m, 6px)', padding: '0.75rem', background: 'var(--theme-elevation-50)' } as const

export function BrandPreview() {
  const logo = useMedya(useFormFields(([a]) => kimlik(a?.logo?.value)))
  const simge = useMedya(useFormFields(([a]) => kimlik(a?.appIcon?.value)))
  const paylasim = useMedya(useFormFields(([a]) => kimlik(a?.shareImage?.value)))
  const yaziGoster = useFormFields(([a]) => a?.showBrandText?.value) !== false
  const m = PANEL_METINLERI.gorunum.markaOnizleme
  const yazi1 = tr.brand.line1
  const yazi2 = tr.brand.line2
  const kareDegil = simge?.width && simge.height && simge.width !== simge.height

  return (
    <section data-marka-onizleme aria-label={m.baslik} style={{ marginBlockEnd: '1.5rem', maxInlineSize: '44rem' }}>
      <h3 style={{ marginBlockEnd: '0.75rem' }}>{m.baslik}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        <figure style={{ ...kutu, margin: 0 }} data-onizleme="logo">
          <div style={{ background: '#0b1511', padding: '0.5rem', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '0.5rem', minBlockSize: '3rem' }}>
            {logo?.url ? <img src={logo.url} alt="" style={{ blockSize: '2rem', inlineSize: 'auto', maxInlineSize: '6rem' }} /> : <small style={{ color: '#fff' }}>{m.logoYok}</small>}
            {yaziGoster ? (
              <span style={{ color: '#fff', fontSize: '0.7rem', lineHeight: 1.1, letterSpacing: '0.04em' }}>
                {yazi1}
                <br />
                {yazi2}
              </span>
            ) : null}
          </div>
        </figure>

        <figure style={{ ...kutu, margin: 0 }} data-onizleme="ana-ekran">
          <figcaption style={{ fontWeight: 600, marginBlockEnd: '0.5rem' }}>{m.anaEkran}</figcaption>
          {simge?.url ? (
            <img src={simge.url} alt="" width={72} height={72} style={{ borderRadius: '16px', objectFit: 'cover', display: 'block' }} />
          ) : (
            <small>{m.simgeYok}</small>
          )}
          {kareDegil ? <small style={{ display: 'block', color: 'var(--theme-warning-500)', marginBlockStart: '0.5rem' }}>{m.kareDegil}</small> : null}
        </figure>

        <figure style={{ ...kutu, margin: 0 }} data-onizleme="sekme">
          <figcaption style={{ fontWeight: 600, marginBlockEnd: '0.5rem' }}>{m.sekme}</figcaption>
          <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', background: 'var(--theme-elevation-100)', padding: '0.4rem 0.6rem', borderRadius: '8px 8px 0 0' }}>
            {simge?.url ? <img src={simge.url} alt="" width={16} height={16} /> : <span style={{ inlineSize: 16, blockSize: 16, background: 'var(--theme-elevation-300)' }} />}
            <span style={{ fontSize: '0.8rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Niyazi Mısri Kültür Vakfı</span>
          </div>
        </figure>
      </div>

      <figure style={{ ...kutu, margin: '1rem 0 0', maxInlineSize: '24rem' }} data-onizleme="paylasim">
        <figcaption style={{ fontWeight: 600, marginBlockEnd: '0.5rem' }}>{m.paylasim}</figcaption>
        {paylasim?.url ? (
          <img src={paylasim.url} alt="" style={{ inlineSize: '100%', aspectRatio: '1.91 / 1', objectFit: 'cover', borderRadius: '6px 6px 0 0', display: 'block' }} />
        ) : (
          <small>{m.paylasimYok}</small>
        )}
        <div style={{ padding: '0.5rem', background: 'var(--theme-elevation-100)', borderRadius: '0 0 6px 6px' }}>
          <strong style={{ display: 'block', fontSize: '0.9rem' }}>Niyazi Mısri Kültür Vakfı</strong>
          <small>{m.kartAlt}</small>
        </div>
      </figure>
      <small style={{ display: 'block', marginBlockStart: '0.5rem', color: 'var(--theme-elevation-500)' }}>{m.onizlemeNotu}</small>
    </section>
  )
}
