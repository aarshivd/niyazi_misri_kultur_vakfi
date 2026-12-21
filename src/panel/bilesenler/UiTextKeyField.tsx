'use client'

// Arayüz metni anahtarı seçimi (docs/12 → "Arayüz metinleri"): oluştururken bilinen bütün anahtarlar arasında aranabilir seçim (anahtar adı veya Türkçe metin yazılarak),
// oluşturulduktan sonra salt okunur. Geçersiz anahtar alan doğrulamasında (`arayuzAnahtariVarMi`) zaten reddedilir.
import { FieldDescription, FieldError, useField } from '@payloadcms/ui'
import { useId } from 'react'
import { tumAnahtarlar, varsayilanMetin } from '@/lib/arayuz-varsayilanlari'
import { PANEL_METINLERI } from '../metinler'

type Ozellikler = { path: string; field?: { admin?: { description?: unknown } }; description?: unknown }

const ANAHTARLAR = tumAnahtarlar()

export function UiTextKeyField({ path }: Ozellikler) {
  const { value, setValue, showError, disabled, initialValue } = useField<string>({ path })
  const liste = useId()
  const m = PANEL_METINLERI.arayuzMetni
  // Anahtar KAYDEDİLMİŞSE salt okunurdur (başlangıç değeri doludur); yeni kayıtta ve henüz kaydedilmemiş seçimde düzenlenir (otomatik kayıt `id` verse de).
  const kilitli = typeof initialValue === 'string' && initialValue !== ''
  const varsayilan = typeof value === 'string' && value !== '' ? varsayilanMetin(value, 'tr') : undefined

  return (
    <div data-arayuz-anahtari style={{ marginBlockEnd: '1.5rem' }}>
      <label htmlFor={`field-${path}`} style={{ fontWeight: 600, display: 'block', marginBlockEnd: '0.5rem' }}>
        {m.anahtarEtiket} <span style={{ color: 'var(--theme-error-500)' }}>*</span>
      </label>
      <input
        id={`field-${path}`}
        className="field-type text"
        type="text"
        list={kilitli ? undefined : liste}
        value={typeof value === 'string' ? value : ''}
        readOnly={kilitli}
        disabled={disabled}
        placeholder={kilitli ? undefined : m.anahtarAra}
        autoComplete="off"
        onChange={(e) => setValue(e.target.value)}
        style={{ inlineSize: '100%', maxInlineSize: '36rem', padding: '0.5rem', fontFamily: 'var(--font-mono, monospace)' }}
      />
      {!kilitli ? (
        <datalist id={liste}>
          {ANAHTARLAR.map((anahtar) => (
            <option key={anahtar} value={anahtar}>
              {varsayilanMetin(anahtar, 'tr')}
            </option>
          ))}
        </datalist>
      ) : null}
      {varsayilan ? (
        <p data-anahtar-varsayilani style={{ color: 'var(--theme-elevation-600)', marginBlockStart: '0.5rem' }}>
          {m.varsayilanMetin('Türkçe')}: «{varsayilan}»
        </p>
      ) : null}
      <FieldDescription description={kilitli ? m.anahtarKilitli : m.anahtarAciklama} path={path} />
      <FieldError path={path} showError={showError} />
    </div>
  )
}
