'use client'

// Alt bilgi satırı yazısı açıklaması (docs/12 → "Alt bilgi bağlantıları"): yazı boşsa adresten otomatik gelir; bu açıklama otomatik yazının ne olacağını gösterir
// (bilinen site adresinde arayüz metni, Sayfalar kaydında sayfanın başlığı). Alanın kendi açıklaması ve sayacı korunur.
import { FieldDescription, useFormFields } from '@payloadcms/ui'
import { otomatikYazi } from '@/lib/adresler'
import tr from '@/messages/tr.json'
import { PANEL_METINLERI } from '../metinler'

type Ozellikler = { path: string; field?: { maxLength?: number; admin?: { description?: unknown; custom?: { onerilen?: number } } }; description?: unknown }

function mesaj(anahtar: string): string | undefined {
  let d: unknown = tr
  for (const parca of anahtar.split('.')) d = d && typeof d === 'object' ? (d as Record<string, unknown>)[parca] : undefined
  return typeof d === 'string' ? d : undefined
}

export function FooterLabelHint({ path, field, description }: Ozellikler) {
  // `footerLinks.about.2.label` → kardeş alan `footerLinks.about.2.href`.
  const href = useFormFields(([a]) => a?.[path.replace(/label$/, 'href')]?.value)
  const yazi = useFormFields(([a]) => a?.[path]?.value)
  const m = PANEL_METINLERI.gorunum.altBilgiYazisi
  const acik = field?.admin?.description ?? description
  const enFazla = field?.maxLength
  const uzunluk = typeof yazi === 'string' ? yazi.length : 0

  let ipucu: string | null = null
  if (typeof href === 'string' && href !== '') {
    const oto = otomatikYazi(href)
    if (!oto) ipucu = m.otomatikYok
    else if (oto.tur === 'sayfa') ipucu = m.otomatikSayfa
    else ipucu = mesaj(oto.anahtar) ? m.otomatik(mesaj(oto.anahtar)!) : m.otomatikYok
  }
  const asildi = enFazla !== undefined && uzunluk > enFazla

  return (
    <>
      <FieldDescription description={typeof acik === 'string' ? acik : undefined} path={path} />
      {uzunluk === 0 && ipucu ? (
        <div data-alt-bilgi-ipucu style={{ color: 'var(--theme-elevation-600)', fontSize: 'var(--base-font-size-small, 0.85rem)', marginBlockStart: '0.25rem' }}>
          {ipucu}
        </div>
      ) : null}
      {enFazla !== undefined && uzunluk > 0 ? (
        <div data-karakter-sayaci style={{ color: asildi ? 'var(--theme-error-500)' : 'var(--theme-elevation-500)', fontSize: 'var(--base-font-size-small, 0.85rem)', marginBlockStart: '0.25rem' }}>
          {PANEL_METINLERI.sayac.yalnizEnFazla(uzunluk, enFazla)}
        </div>
      ) : null}
    </>
  )
}
