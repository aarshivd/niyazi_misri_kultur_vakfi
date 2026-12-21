'use client'

// Ana sayfa bölümleri satır başlığı (docs/12 → "Ana sayfa bölümleri"): bölümün Türkçe adı; gizliyse "Gizli", kapatılamıyorsa "Kapatılamaz" etiketi.
import { useRowLabel } from '@payloadcms/ui'
import { BOLUM_ADLARI, KAPATILAMAZ_BOLUMLER, type Bolum } from '@/lib/ana-sayfa-bolumleri'
import { PANEL_METINLERI } from '../metinler'

export function SectionRowLabel() {
  const { data, rowNumber } = useRowLabel<{ section?: string; visible?: boolean }>()
  const m = PANEL_METINLERI.gorunum
  const bolum = data?.section as Bolum | undefined
  const ad = bolum && bolum in BOLUM_ADLARI ? BOLUM_ADLARI[bolum] : `Bölüm ${(rowNumber ?? 0) + 1}`
  const gizli = data?.visible === false
  const kapatilamaz = bolum !== undefined && KAPATILAMAZ_BOLUMLER.includes(bolum)
  return (
    <span data-bolum-satiri={bolum} style={{ display: 'inline-flex', gap: '0.5rem', alignItems: 'center' }}>
      <span>{ad}</span>
      {gizli ? (
        <span data-bolum-gizli style={{ fontSize: '0.8em', padding: '0 0.4em', borderRadius: '4px', background: 'var(--theme-warning-100)', color: 'var(--theme-warning-800, var(--theme-text))' }}>
          {m.bolumGizli}
        </span>
      ) : null}
      {kapatilamaz ? <small style={{ color: 'var(--theme-elevation-500)' }}>{m.bolumKapatilamaz}</small> : null}
    </span>
  )
}
