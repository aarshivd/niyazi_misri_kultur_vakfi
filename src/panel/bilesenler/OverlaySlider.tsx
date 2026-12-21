'use client'

// Ana gösterim örtü koyuluğu kaydırıcısı (docs/12 → "Ana gösterim"): 40–80, 5'er adım. Seçili ana gösterim görselinin parlaklığıyla beyaz başlığın tahmini okunurluğunu
// canlı gösterir ve 4,5:1'e ulaşan en küçük değeri önerir. Hesap `lib/denetim/okunurluk.ts`'tedir (sunucudaki yayın engeliyle aynı fonksiyonlar).
import { FieldDescription, useDocumentInfo, useField, useFormFields } from '@payloadcms/ui'
import { useEffect, useState } from 'react'
import { anaGosterimOkunurlugu, parlaklikOku, type OkunurlukSeviyesi, type OrtuTemasi } from '@/lib/denetim/okunurluk'
import { SAYI_SINIRLARI } from '@/lib/icerik-sinirlari'
import { PANEL_METINLERI } from '../metinler'

type Ozellikler = { path: string; readOnly?: boolean; field?: { admin?: { description?: unknown } }; description?: unknown }
type Parlaklik = { start: number; end: number } | null | 'yukleniyor'

const SINIR = SAYI_SINIRLARI['appearance.hero.overlay']
const TEMALAR: readonly OrtuTemasi[] = ['zumrut', 'lacivert', 'komur']

function kimlik(deger: unknown): string | undefined {
  if (deger === null || deger === undefined || deger === '') return undefined
  if (typeof deger === 'object') {
    const id = (deger as { id?: string | number }).id
    return id === undefined ? undefined : String(id)
  }
  return String(deger as string | number)
}

const RENKLER: Record<OkunurlukSeviyesi, string> = {
  tamam: 'var(--theme-success-500)',
  uyari: 'var(--theme-warning-500)',
  engel: 'var(--theme-error-500)',
}

export function OverlaySlider({ path, field, description, readOnly }: Ozellikler) {
  const { value, setValue, disabled: formPasif } = useField<number>({ path })
  const { docPermissions } = useDocumentInfo()
  const disabled = formPasif || readOnly === true || docPermissions?.update !== true
  // `hero.overlay` → kardeş alan `hero.image`.
  const gorselYolu = path.replace(/overlay$/, 'image')
  const gorsel = useFormFields(([alanlar]) => alanlar?.[gorselYolu]?.value)
  const temaDegeri = useFormFields(([alanlar]) => alanlar?.theme?.value)
  const tema: OrtuTemasi = TEMALAR.includes(temaDegeri as OrtuTemasi) ? (temaDegeri as OrtuTemasi) : 'zumrut'
  const gorselKimligi = kimlik(gorsel)
  // Sonuç, hangi görsel için alındığıyla birlikte saklanır: görsel değişince eski sonuç kendiliğinden geçersiz sayılır (efektte eşzamanlı setState yok).
  const [alinan, setAlinan] = useState<{ kimlik: string; parlaklik: { start: number; end: number } | null } | null>(null)
  const m = PANEL_METINLERI.gorunum
  const deger = typeof value === 'number' ? value : SINIR.onerilen
  const parlaklik: Parlaklik = !gorselKimligi ? null : alinan?.kimlik === gorselKimligi ? alinan.parlaklik : 'yukleniyor'

  useEffect(() => {
    if (!gorselKimligi) return
    let iptal = false
    fetch(`/api/media/${gorselKimligi}?depth=0`, { credentials: 'include' })
      .then((y) => (y.ok ? y.json() : null))
      .then((medya: { luminance?: unknown } | null) => {
        if (!iptal) setAlinan({ kimlik: gorselKimligi, parlaklik: parlaklikOku(medya?.luminance) })
      })
      .catch(() => {
        if (!iptal) setAlinan({ kimlik: gorselKimligi, parlaklik: null })
      })
    return () => {
      iptal = true
    }
  }, [gorselKimligi])

  const sonuc = parlaklik && parlaklik !== 'yukleniyor' ? anaGosterimOkunurlugu(parlaklik, deger, tema) : null
  const acik = field?.admin?.description ?? description

  let durum: string
  if (!gorselKimligi) durum = m.ortuGorselYok
  else if (parlaklik === 'yukleniyor') durum = m.ortuYukleniyor
  else if (!sonuc) durum = m.ortuBilinmiyor
  else durum = sonuc.seviye === 'tamam' ? m.ortuTamam : sonuc.seviye === 'uyari' ? m.ortuUyari : m.ortuEngel

  return (
    <div data-ortu-kaydirici style={{ marginBlockEnd: '1.5rem', maxInlineSize: '32rem' }}>
      <label htmlFor={`${path}-aralik`} style={{ fontWeight: 600, display: 'block', marginBlockEnd: '0.5rem' }}>
        {m.ortuEtiket}: <span data-ortu-degeri>{m.ortuDeger(deger)}</span>
      </label>
      <input
        id={`${path}-aralik`}
        type="range"
        min={SINIR.enAz}
        max={SINIR.enFazla}
        step={SINIR.adim}
        value={deger}
        disabled={disabled}
        onChange={(e) => setValue(Number(e.target.value))}
        style={{ inlineSize: '100%' }}
      />
      <div aria-live="polite" data-ortu-durum={sonuc?.seviye ?? 'bilinmiyor'} style={{ marginBlockStart: '0.5rem', color: sonuc ? RENKLER[sonuc.seviye] : 'var(--theme-elevation-600)' }}>
        {sonuc ? <strong>{m.ortuTahmin(sonuc.kontrast.toFixed(1).replace('.', ','))} · </strong> : null}
        {durum}
      </div>
      {sonuc && sonuc.seviye !== 'tamam' ? (
        <div style={{ marginBlockStart: '0.5rem', display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          {sonuc.onerilenOrtu !== null ? (
            <>
              <span data-ortu-oneri>{m.ortuOneri(sonuc.onerilenOrtu)}</span>
              <button type="button" className="btn btn--style-secondary btn--size-small" disabled={disabled} onClick={() => setValue(sonuc.onerilenOrtu)}>
                {m.ortuOneriUygula(sonuc.onerilenOrtu)}
              </button>
            </>
          ) : (
            <span data-ortu-oneri-yok>{m.ortuOneriYok}</span>
          )}
        </div>
      ) : null}
      {sonuc ? <small style={{ color: 'var(--theme-elevation-500)', display: 'block', marginBlockStart: '0.25rem' }}>{m.ortuNot}</small> : null}
      <FieldDescription description={typeof acik === 'string' ? acik : undefined} path={path} />
    </div>
  )
}
