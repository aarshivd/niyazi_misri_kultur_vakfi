'use client'

// Denetim kutusu (docs/12 → "Denetim kutusu, sayaçlar ve yayın onayı"): kenar çubuğunun başında, formun anlık değerlerini kural motoruyla (lib/denetim/motor.ts) denetler ve
// engel · uyarı · bilgi satırlarını "Alana git" bağlantılarıyla gösterir. Motor sunucudaki yayın denetimiyle AYNI kodu çalıştırır. Yalnızca Payload'ın arayüz parçaları kullanılır.
// Çevirmen yalnızca saf kuralları görür (`useDenetim`): sunucuya bağlı denetimler ve diğer dillerin özeti çağrılmaz.
// Diğer dillerin özeti, sunucunun son taslağı bütün dillerde denetlediği `/api/panel/yayin-ozeti`'nden gelir ("English: 1 engel · العربية: temiz").
import { useDocumentInfo } from '@payloadcms/ui'
import { useEffect, useRef, useState } from 'react'
import type { Bulgu } from '@/lib/denetim/tipler'
import { alanaGit } from '../alana-git'
import { PANEL_METINLERI } from '../metinler'
import { useDenetimGirdisi, useGecikmeliBulgular } from '../useDenetim'
import type { YayinOzeti } from '@/payload/panel-uc-noktalari'

const RENK: Record<Bulgu['seviye'], string> = {
  engel: 'var(--theme-error-500)',
  uyari: 'var(--theme-warning-500)',
  bilgi: 'var(--theme-elevation-500)',
}

export function ReviewBox() {
  const g = useDenetimGirdisi()
  const { lastUpdateTime } = useDocumentInfo()
  const m = PANEL_METINLERI.denetim
  const bulgular = useGecikmeliBulgular(g)

  // Diğer dillerin özeti: kayıt her kaydedildiğinde (otomatik kayıt dahil) sunucudan yeniden okunur.
  const [diller, setDiller] = useState<YayinOzeti['diller'] | null>(null)
  useEffect(() => {
    if (g.cevirmen || !g.kayit || (g.koleksiyon && !g.id)) return
    const sorgu = g.koleksiyon ? `koleksiyon=${g.koleksiyon}&id=${g.id}` : `global=${g.tekil}`
    let iptal = false
    void fetch(`/api/panel/yayin-ozeti?${sorgu}`, { credentials: 'include' })
      .then((y) => (y.ok ? (y.json() as Promise<YayinOzeti>) : null))
      .then((ozet) => {
        if (!iptal) setDiller(ozet?.diller ?? null)
      })
      .catch(() => undefined)
    return () => {
      iptal = true
    }
  }, [g.cevirmen, g.kayit, g.koleksiyon, g.tekil, g.id, lastUpdateTime])

  // Site durumu "Düzelt" bağlantıları `?alan=<yol>` taşır (docs/12 → "Ekran"): form hazır olunca ilgili alana gidilir (bir kez).
  const alanaGidildi = useRef(false)
  useEffect(() => {
    if (alanaGidildi.current || bulgular === null) return
    const alan = new URLSearchParams(window.location.search).get('alan')
    if (!alan) {
      alanaGidildi.current = true
      return
    }
    const zamanlayici = setTimeout(() => {
      alanaGidildi.current = true
      alanaGit(alan)
    }, 300)
    return () => clearTimeout(zamanlayici)
  }, [bulgular])

  const sayi = (s: Bulgu['seviye']) => (bulgular ?? []).filter((b) => b.seviye === s).length
  const siralama: Bulgu['seviye'][] = ['engel', 'uyari', 'bilgi']
  const siraliBulgular = [...(bulgular ?? [])].sort((a, b) => siralama.indexOf(a.seviye) - siralama.indexOf(b.seviye))
  const digerDiller = (diller ?? []).filter((d) => d.dil !== g.dil)

  return (
    <section data-denetim-kutusu aria-label={m.baslik} style={{ marginBlockEnd: '1.5rem' }}>
      <h4 style={{ margin: 0 }}>{m.baslik}</h4>
      {bulgular === null ? (
        <p style={{ marginBlock: '0.25rem 0' }}>{m.denetleniyor}</p>
      ) : (
        <>
          <p data-denetim-ozeti style={{ marginBlock: '0.25rem 0.5rem', opacity: 0.8 }}>
            {sayi('engel') + sayi('uyari') + sayi('bilgi') === 0 ? m.temiz : m.ozet(sayi('engel'), sayi('uyari'), sayi('bilgi'))}
          </p>
          <ul style={{ margin: 0, paddingInlineStart: '1.1rem', display: 'grid', gap: '0.5rem' }}>
            {siraliBulgular.map((b, i) => (
              <li key={`${b.kod}-${b.alan ?? ''}-${b.dil ?? ''}-${i}`} data-seviye={b.seviye} style={{ color: RENK[b.seviye] }}>
                <strong>{m.seviye[b.seviye]}</strong>
                <span style={{ color: 'var(--theme-text)' }}> · {b.mesaj}</span>
                {b.oneri ? <span style={{ color: 'var(--theme-text)', opacity: 0.8 }}> {b.oneri}</span> : null}
                {b.alan ? (
                  <>
                    {' '}
                    <button
                      type="button"
                      onClick={() => alanaGit(b.alan as string)}
                      style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', textDecoration: 'underline', color: 'var(--theme-text)' }}
                    >
                      {m.alanaGit}
                    </button>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        </>
      )}
      {digerDiller.length > 0 ? (
        <p data-diger-diller style={{ marginBlock: '0.75rem 0', opacity: 0.8 }}>
          <strong>{m.digerDiller}: </strong>
          {digerDiller
            .map((d) => `${d.ad}: ${d.engel + d.uyari === 0 ? m.temizKisa : [d.engel ? `${d.engel} engel` : '', d.uyari ? `${d.uyari} uyarı` : ''].filter(Boolean).join(', ')}`)
            .join(' · ')}
        </p>
      ) : null}
    </section>
  )
}
