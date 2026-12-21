'use client'
/* eslint-disable @next/next/no-img-element -- Payload paneli kendi kabuğunda çalışır; next/image burada gerekmez */

// Renk teması ve ana gösterim tonu seçici (docs/12 → "Tema ve ton"): select alanının yerine küçük görselli kartlar. Görseller `public/panel/temalar/`'dadır
// (onaylı tema görüntülerinin kırpılmışı; `scripts/tema-kucukleri.mjs`). Aynı bileşen `theme` ve `heroTone` alanlarında çalışır; seçenekler alanın kendisinden gelir.
import { FieldDescription, useDocumentInfo, useField } from '@payloadcms/ui'
import { PANEL_METINLERI } from '../metinler'

type Secenek = { label?: unknown; value: string }
type Ozellikler = {
  path: string
  readOnly?: boolean
  field?: { name?: string; options?: Secenek[]; admin?: { description?: unknown } }
  description?: unknown
}

const ONAYLI = new Set(['zumrut', 'gunbatimi'])

function metin(deger: unknown, yedek: string): string {
  return typeof deger === 'string' ? deger : yedek
}

export function ThemePicker({ path, field, description, readOnly }: Ozellikler) {
  const { value, setValue, disabled: formPasif } = useField<string>({ path })
  // Editör Görünüm'ü yalnızca okur: belge izinlerinde `update` yoksa kartlar pasiftir (sunucu ayrıca reddeder).
  const { docPermissions } = useDocumentInfo()
  const disabled = formPasif || readOnly === true || docPermissions?.update !== true
  const m = PANEL_METINLERI.gorunum
  const secenekler = (field?.options ?? []).filter((o): o is Secenek => typeof o === 'object' && o !== null && 'value' in o)
  const ton = field?.name === 'heroTone'
  const etiket = ton ? m.tonEtiket : m.temaEtiket
  const acik = field?.admin?.description ?? description

  return (
    <div data-tema-secici={field?.name ?? path} style={{ marginBlockEnd: '1.5rem' }}>
      <div style={{ fontWeight: 600, marginBlockEnd: '0.5rem' }} id={`${path}-etiket`}>
        {etiket}
      </div>
      <div
        role="radiogroup"
        aria-labelledby={`${path}-etiket`}
        style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem', maxInlineSize: '44rem' }}
      >
        {secenekler.map((o) => {
          const secili = value === o.value
          const ad = m.temaAdlari[o.value as keyof typeof m.temaAdlari] ?? metin(o.label, o.value)
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={secili}
              disabled={disabled}
              data-secenek={o.value}
              onClick={() => setValue(o.value)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
                padding: '0.5rem',
                textAlign: 'start',
                cursor: disabled ? 'not-allowed' : 'pointer',
                borderRadius: 'var(--style-radius-m, 6px)',
                background: 'var(--theme-elevation-50)',
                color: 'var(--theme-text)',
                border: secili ? '2px solid var(--theme-success-500)' : '2px solid var(--theme-elevation-150)',
                opacity: disabled ? 0.6 : 1,
              }}
            >
              <img
                src={`/panel/temalar/${o.value}.jpg`}
                alt=""
                width={360}
                height={225}
                style={{ inlineSize: '100%', blockSize: 'auto', borderRadius: 'var(--style-radius-s, 4px)', display: 'block' }}
              />
              <span style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', fontWeight: 600 }}>
                <span>{ad}</span>
                {secili ? <span style={{ color: 'var(--theme-success-500)' }}>{m.secili}</span> : null}
              </span>
              {ONAYLI.has(o.value) ? <small style={{ color: 'var(--theme-elevation-500)' }}>{m.onayli}</small> : null}
            </button>
          )
        })}
      </div>
      {disabled ? <small style={{ color: 'var(--theme-elevation-500)' }}>{m.salt}</small> : null}
      <FieldDescription description={typeof acik === 'string' ? acik : undefined} path={path} />
    </div>
  )
}
