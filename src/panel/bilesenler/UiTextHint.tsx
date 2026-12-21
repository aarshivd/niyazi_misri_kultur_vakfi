'use client'

// "Yeni metin" alanının açıklaması (docs/12 → "Arayüz metinleri"): seçili anahtarın açık dildeki öntanımlı metnini, korunması gereken yer tutucuları ve etiketleri ile
// uzunluk sınırını gösterir; yazdıkça sayaç güncellenir. Alanın kendi açıklaması korunur.
import { FieldDescription, useFormFields, useLocale } from '@payloadcms/ui'
import { metniCozumle } from '@/lib/arayuz-dogrulama'
import { varsayilanMetin } from '@/lib/arayuz-varsayilanlari'
import { arayuzMetniSiniri } from '@/lib/icerik-sinirlari'
import { PANEL_METINLERI } from '../metinler'

type Ozellikler = { path: string; field?: { admin?: { description?: unknown } }; description?: unknown }

export function UiTextHint({ path, field, description }: Ozellikler) {
  const locale = useLocale()
  const anahtar = useFormFields(([a]) => a?.key?.value)
  const deger = useFormFields(([a]) => a?.[path]?.value)
  const m = PANEL_METINLERI.arayuzMetni
  const acik = field?.admin?.description ?? description
  const dil = locale?.code ?? 'tr'
  const varsayilan = typeof anahtar === 'string' && anahtar !== '' ? varsayilanMetin(anahtar, dil) : undefined
  const cozum = varsayilan ? metniCozumle(varsayilan) : null
  const sinir = varsayilan ? arayuzMetniSiniri(varsayilan.length) : null
  const uzunluk = typeof deger === 'string' ? deger.length : 0

  let seviye: 'tamam' | 'uyari' | 'engel' = 'tamam'
  if (sinir && uzunluk > sinir.enFazla) seviye = 'engel'
  else if (sinir && uzunluk > sinir.onerilen) seviye = 'uyari'
  const renk = seviye === 'engel' ? 'var(--theme-error-500)' : seviye === 'uyari' ? 'var(--theme-warning-500)' : 'var(--theme-elevation-500)'

  return (
    <>
      <FieldDescription description={typeof acik === 'string' ? acik : undefined} path={path} />
      {varsayilan ? (
        <div data-arayuz-ipucu style={{ fontSize: 'var(--base-font-size-small, 0.85rem)', marginBlockStart: '0.25rem', display: 'grid', gap: '0.25rem' }}>
          <div data-ipucu-varsayilan>
            {m.varsayilanMetin(locale?.label && typeof locale.label === 'string' ? locale.label : dil)}: «{varsayilan}»
          </div>
          {cozum && cozum.degiskenler.size > 0 ? <div data-ipucu-yer-tutucu>{m.yerTutucular([...cozum.degiskenler].map((a) => `{${a}}`).join(', '))}</div> : null}
          {cozum && cozum.etiketler.size > 0 ? <div data-ipucu-etiket>{m.etiketler([...cozum.etiketler].map((a) => `<${a}>…</${a}>`).join(', '))}</div> : null}
          {sinir ? (
            <div data-karakter-sayaci data-seviye={seviye} style={{ color: renk }}>
              {m.sayac(uzunluk, sinir.onerilen, sinir.enFazla)}
            </div>
          ) : null}
          <div style={{ color: 'var(--theme-elevation-500)' }}>{m.bosBirak}</div>
        </div>
      ) : (
        <div data-arayuz-ipucu style={{ fontSize: 'var(--base-font-size-small, 0.85rem)', color: 'var(--theme-elevation-500)', marginBlockStart: '0.25rem' }}>
          {m.anahtarSec}
        </div>
      )}
    </>
  )
}
