'use client'

// "Marka yazısını düzenle" (docs/12 → "Marka"): logonun yanındaki yazı bir arayüz metnidir (`brand.line1`, `brand.line2`). Düğme ilgili Arayüz metinleri kaydını açar;
// kayıt yoksa taslak olarak oluşturur, çöpteyse geri yükler. Yalnızca yönetici (Arayüz metinleri onun koleksiyonudur).
import { Button, toast, useAuth, useConfig } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { PANEL_METINLERI } from '../metinler'
import { uiMetniKaydiniHazirla } from '../ui-metni-ac'

const SATIRLAR = [
  { anahtar: 'brand.line1', etiket: 'satir1' },
  { anahtar: 'brand.line2', etiket: 'satir2' },
] as const

export function BrandTextLink() {
  const { user } = useAuth()
  const { config } = useConfig()
  const router = useRouter()
  const [calisan, setCalisan] = useState<string | null>(null)
  const m = PANEL_METINLERI.gorunum.markaYazisi

  if ((user as { role?: string } | null)?.role !== 'admin') return null

  async function ac(anahtar: string) {
    setCalisan(anahtar)
    try {
      const id = await uiMetniKaydiniHazirla(anahtar)
      router.push(`${config.routes.admin}/collections/ui-texts/${id}`)
    } catch {
      toast.error(m.hata)
      setCalisan(null)
    }
  }

  return (
    <section data-marka-yazisi aria-label={m.etiket} style={{ marginBlockEnd: '1.5rem' }}>
      <p style={{ marginBlockEnd: '0.5rem' }}>{m.aciklama}</p>
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        {SATIRLAR.map((s) => (
          <Button key={s.anahtar} buttonStyle="secondary" size="medium" id={`marka-yazisi-${s.anahtar.replace('.', '-')}`} disabled={calisan !== null} onClick={() => void ac(s.anahtar)}>
            {m.etiket} · {m[s.etiket]}
          </Button>
        ))}
      </div>
    </section>
  )
}
