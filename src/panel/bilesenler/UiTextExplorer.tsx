'use client'

// Arayüz metinleri gezgini (docs/12 → "Arayüz metinleri"): liste görünümünün üstünde (`beforeListTable`) bütün anahtarlar ad alanına göre gruplu, aranabilir bir tabloda durur:
// anahtar, açık dildeki öntanımlı metin, varsa değişiklik ve durum (değişmedi · değişti · taslak · öntanımlı değişti · çöp kutusunda). "Değiştir" kaydı açar (yoksa oluşturur,
// çöpteyse geri yükler); "Varsayılana dön" kaydı çöp kutusuna atar. Yalnızca yönetici (koleksiyon zaten yöneticiye açık).
import { Button, toast, useConfig, useLocale } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { adAlani, tumAnahtarlar, varsayilanMetin } from '@/lib/arayuz-varsayilanlari'
import { DILLER } from '@/lib/dil-kodlari'
import { PANEL_METINLERI } from '../metinler'
import { uiMetniKaydiniHazirla } from '../ui-metni-ac'

type Ham = { id: string | number; key?: string; _status?: string; deletedAt?: string | null; value?: Record<string, string | null> | string | null; defaultAtSave?: Record<string, string | null> | string | null }
type Durum = 'degismedi' | 'degisti' | 'taslak' | 'varsayilanDegisti' | 'copte'
type Satir = { anahtar: string; id?: string | number; durum: Durum; varsayilan: string; degisiklik: string }

const ANAHTARLAR = tumAnahtarlar()
const dilDegeri = (alan: Ham['value'], dil: string): string => (alan && typeof alan === 'object' ? (alan[dil] ?? '') : typeof alan === 'string' ? alan : '')

async function oku(taslak: boolean): Promise<Ham[]> {
  const y = await fetch(`/api/ui-texts?limit=2000&depth=0&trash=true&locale=all&fallback-locale=none${taslak ? '&draft=true' : ''}`, { credentials: 'include' })
  if (!y.ok) throw new Error(String(y.status))
  return ((await y.json()) as { docs?: Ham[] }).docs ?? []
}

function durumHesapla(yayinda: Ham | undefined, taslak: Ham | undefined): Durum {
  const kayit = taslak ?? yayinda
  if (!kayit) return 'degismedi'
  if (kayit.deletedAt) return 'copte'
  if (taslak && (taslak._status === 'draft' || (yayinda && taslak._status !== 'published'))) return 'taslak'
  const anahtar = kayit.key ?? ''
  const degisti = DILLER.some((dil) => {
    const yeni = dilDegeri(yayinda?.value ?? kayit.value, dil)
    if (yeni === '') return false
    const kaydedilen = dilDegeri(yayinda?.defaultAtSave ?? kayit.defaultAtSave, dil)
    return kaydedilen !== '' && kaydedilen !== (varsayilanMetin(anahtar, dil) ?? '')
  })
  return degisti ? 'varsayilanDegisti' : 'degisti'
}

export function UiTextExplorer() {
  const locale = useLocale()
  const { config } = useConfig()
  const router = useRouter()
  const dil = locale?.code ?? 'tr'
  const m = PANEL_METINLERI.gezgin
  const [veri, setVeri] = useState<{ yayinda: Ham[]; taslak: Ham[] } | 'hata' | null>(null)
  const [yenile, setYenile] = useState(0)
  const [ara, setAra] = useState('')
  const [yalnizDegisen, setYalnizDegisen] = useState(false)
  const [calisan, setCalisan] = useState<string | null>(null)

  useEffect(() => {
    let iptal = false
    Promise.all([oku(false), oku(true)])
      .then(([yayinda, taslak]) => {
        if (!iptal) setVeri({ yayinda, taslak })
      })
      .catch(() => {
        if (!iptal) setVeri('hata')
      })
    return () => {
      iptal = true
    }
  }, [yenile])

  const satirlar = useMemo<Satir[]>(() => {
    if (!veri || veri === 'hata') return []
    const yayinda = new Map(veri.yayinda.map((k) => [k.key ?? '', k]))
    const taslak = new Map(veri.taslak.map((k) => [k.key ?? '', k]))
    return ANAHTARLAR.map((anahtar) => {
      const y = yayinda.get(anahtar)
      const t = taslak.get(anahtar)
      const kayit = t ?? y
      return {
        anahtar,
        id: kayit?.id,
        durum: durumHesapla(y, t),
        varsayilan: varsayilanMetin(anahtar, dil) ?? '',
        degisiklik: kayit ? dilDegeri(kayit.value, dil) : '',
      }
    })
  }, [veri, dil])

  const gruplar = useMemo(() => {
    const kucuk = ara.trim().toLocaleLowerCase('tr')
    const sonuc = new Map<string, Satir[]>()
    for (const s of satirlar) {
      if (yalnizDegisen && s.durum === 'degismedi') continue
      if (kucuk && !`${s.anahtar} ${s.varsayilan} ${s.degisiklik}`.toLocaleLowerCase('tr').includes(kucuk)) continue
      const grup = adAlani(s.anahtar)
      sonuc.set(grup, [...(sonuc.get(grup) ?? []), s])
    }
    return [...sonuc.entries()]
  }, [satirlar, ara, yalnizDegisen])

  async function degistir(anahtar: string) {
    setCalisan(anahtar)
    try {
      const id = await uiMetniKaydiniHazirla(anahtar)
      router.push(`${config.routes.admin}/collections/ui-texts/${id}`)
    } catch {
      toast.error(m.acilamadi)
      setCalisan(null)
    }
  }

  async function varsayilanaDon(id: string | number, anahtar: string) {
    setCalisan(anahtar)
    try {
      const y = await fetch('/api/panel/varsayilana-don', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hedef: 'ui-texts', id }),
      })
      if (!y.ok) throw new Error(String(y.status))
      toast.success(m.dondu)
      setYenile((n) => n + 1)
    } catch {
      toast.error(m.donulemedi)
    } finally {
      setCalisan(null)
    }
  }

  const degisenSayisi = satirlar.filter((s) => s.durum !== 'degismedi').length

  return (
    <section data-arayuz-gezgini aria-label={m.baslik} style={{ marginBlockEnd: '2rem' }}>
      <h3>{m.baslik}</h3>
      <p style={{ color: 'var(--theme-elevation-600)', marginBlockEnd: '0.75rem' }}>{m.aciklama}</p>
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap', marginBlockEnd: '0.75rem' }}>
        <input
          type="search"
          aria-label={m.araEtiket}
          placeholder={m.ara}
          value={ara}
          onChange={(e) => setAra(e.target.value)}
          style={{ padding: '0.5rem', minInlineSize: '18rem' }}
        />
        <label style={{ display: 'inline-flex', gap: '0.4rem', alignItems: 'center' }}>
          <input type="checkbox" checked={yalnizDegisen} onChange={(e) => setYalnizDegisen(e.target.checked)} />
          {m.sadeceDegisenler} ({degisenSayisi})
        </label>
      </div>
      {veri === null ? <p>{m.yukleniyor}</p> : null}
      {veri === 'hata' ? <p role="alert">{m.hata}</p> : null}
      {veri && veri !== 'hata' && gruplar.length === 0 ? <p data-gezgin-bos>{m.sonucYok}</p> : null}
      {gruplar.map(([grup, liste]) => (
        <details key={grup} open={ara.trim() !== '' || yalnizDegisen} data-gezgin-grup={grup} style={{ marginBlockEnd: '0.5rem' }}>
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>{m.grup(grup, liste.length, liste.filter((s) => s.durum !== 'degismedi').length)}</summary>
          <table style={{ inlineSize: '100%', borderCollapse: 'collapse', marginBlockStart: '0.5rem' }}>
            <thead>
              <tr style={{ textAlign: 'start' }}>
                <th scope="col">{m.sutunAnahtar}</th>
                <th scope="col">{m.sutunVarsayilan}</th>
                <th scope="col">{m.sutunDegisiklik}</th>
                <th scope="col">{m.sutunDurum}</th>
                <th scope="col" />
              </tr>
            </thead>
            <tbody>
              {liste.map((s) => (
                <tr key={s.anahtar} data-gezgin-satir={s.anahtar} data-durum={s.durum} style={{ borderBlockStart: '1px solid var(--theme-elevation-100)', verticalAlign: 'top' }}>
                  <td style={{ fontFamily: 'var(--font-mono, monospace)', padding: '0.4rem 0.5rem 0.4rem 0' }}>{s.anahtar}</td>
                  <td style={{ padding: '0.4rem 0.5rem' }}>{s.varsayilan}</td>
                  <td style={{ padding: '0.4rem 0.5rem' }}>{s.degisiklik}</td>
                  <td style={{ padding: '0.4rem 0.5rem', whiteSpace: 'nowrap' }}>{m.durumlar[s.durum]}</td>
                  <td style={{ padding: '0.4rem 0', whiteSpace: 'nowrap', display: 'flex', gap: '0.5rem' }}>
                    <Button buttonStyle="secondary" size="small" disabled={calisan !== null} onClick={() => void degistir(s.anahtar)}>
                      {m.degistir}
                    </Button>
                    {s.id !== undefined && s.durum !== 'degismedi' && s.durum !== 'copte' ? (
                      <Button buttonStyle="secondary" size="small" disabled={calisan !== null} onClick={() => void varsayilanaDon(s.id!, s.anahtar)}>
                        {m.varsayilanaDon}
                      </Button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      ))}
    </section>
  )
}
