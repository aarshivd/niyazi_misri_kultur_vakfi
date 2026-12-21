'use client'

// Karakter sayacı (docs/12 → "Karakter sayacı"): sınırlı her metin alanının açıklamasının altında "54 / 160 · en fazla 220". Önerilen aşılınca sarı, en fazla aşılınca
// kırmızı olur. `admin.components.Description` olarak bağlanır (afterInput her form isteğinde yeniden çizilir; Description çizilmez). Alanın kendi açıklaması korunur.
import { FieldDescription, useFormFields } from '@payloadcms/ui'
import { PANEL_METINLERI } from '../metinler'

type Ozellikler = {
  path: string
  field?: { maxLength?: number; admin?: { description?: unknown; custom?: { onerilen?: number } } }
  description?: unknown
}

export function CharacterCounter({ path, field, description }: Ozellikler) {
  const deger = useFormFields(([alanlar]) => alanlar?.[path]?.value)
  const acik = field?.admin?.description ?? description
  const aciklama = typeof acik === 'string' ? acik : undefined
  const enFazla = field?.maxLength
  const onerilen = field?.admin?.custom?.onerilen
  const uzunluk = typeof deger === 'string' ? deger.length : 0
  const m = PANEL_METINLERI.sayac

  let seviye: 'tamam' | 'uyari' | 'engel' = 'tamam'
  if (enFazla !== undefined && uzunluk > enFazla) seviye = 'engel'
  else if (onerilen !== undefined && uzunluk > onerilen) seviye = 'uyari'
  const renk = seviye === 'engel' ? 'var(--theme-error-500)' : seviye === 'uyari' ? 'var(--theme-warning-500)' : 'var(--theme-elevation-500)'

  return (
    <>
      <FieldDescription description={aciklama} path={path} />
      {enFazla !== undefined ? (
        <div data-karakter-sayaci data-seviye={seviye} style={{ color: renk, fontSize: 'var(--base-font-size-small, 0.85rem)', marginBlockStart: '0.25rem' }}>
          {onerilen !== undefined ? m.onerilenli(uzunluk, onerilen, enFazla) : m.yalnizEnFazla(uzunluk, enFazla)}
          {seviye === 'engel' ? <strong> · {m.asildi}</strong> : null}
        </div>
      ) : null}
    </>
  )
}
