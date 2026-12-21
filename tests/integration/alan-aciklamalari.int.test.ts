import { beforeAll, describe, expect, it } from 'vitest'
import type { GezginAlan } from '@/lib/denetim/alan-gezgini'
import { payloadAl, type Payload } from './yardimci'

// docs/12 → "Panel düzeni": editörün gördüğü her veri alanının altında kısa bir Türkçe açıklama bulunur (`admin.description`). Gizli alanlar, sistem alanları ve
// yalnızca düzen kuran alanlar (satır, sekme, grup başlığı) hariçtir.
let payload: Payload
beforeAll(async () => {
  payload = await payloadAl()
})

// Açıklaması gerekmeyen, gerekçeli istisnalar: seçenek etiketi kendini açıklayan onay kutuları ve yalnızca üst alanın içinde anlam kazanan alanlar yoktur; liste boş tutulur.
const ISTISNALAR = new Set<string>([])

// Editörün düzenlemediği sistem koleksiyonları (değişiklik günlüğü, iş kuyruğu, abonelikler, namaz vakitleri, Payload'ın kendi tabloları) ve Payload'ın yönettiği alanlar.
const SISTEM_KOLEKSIYONLARI = /^(payload-|audit-logs$|prayer-times$|push-subscriptions$|users$)/
const SISTEM_ALANLARI = new Set(['reviewStatus', '_status'])

type Alan = GezginAlan & { admin?: { hidden?: boolean; disabled?: boolean; description?: unknown; components?: { Description?: unknown } } }

// Alan ağacını şema olarak dolaşır; açıklamasız yaprak alanların yolunu verir.
function aciklamasiz(alanlar: readonly Alan[], yol: string): string[] {
  const sonuc: string[] = []
  for (const a of alanlar) {
    if (a.type === 'ui') continue
    if (a.type === 'row' || a.type === 'collapsible') {
      sonuc.push(...aciklamasiz((a.fields ?? []) as Alan[], yol))
      continue
    }
    if (a.type === 'tabs') {
      for (const t of a.tabs ?? []) sonuc.push(...aciklamasiz(t.fields as Alan[], t.name ? `${yol}.${t.name}` : yol))
      continue
    }
    if (!a.name || a.admin?.hidden === true || a.admin?.disabled === true) continue
    const bu = `${yol}.${a.name}`
    if (a.type === 'group') {
      sonuc.push(...aciklamasiz((a.fields ?? []) as Alan[], bu))
      continue
    }
    if (a.type === 'array') {
      sonuc.push(...aciklamasiz((a.fields ?? []) as Alan[], bu))
      continue
    }
    if (a.type === 'blocks') {
      for (const b of a.blocks ?? []) sonuc.push(...aciklamasiz(b.fields as Alan[], `${bu}[${b.slug}]`))
      continue
    }
    if (ISTISNALAR.has(bu) || SISTEM_ALANLARI.has(a.name)) continue
    const aciklama = a.admin?.description
    const metin = typeof aciklama === 'string' ? aciklama : aciklama && typeof aciklama === 'object' ? (aciklama as Record<string, string>).tr : ''
    if (!metin && !a.admin?.components?.Description) sonuc.push(bu)
  }
  return sonuc
}

describe('alan açıklamaları', () => {
  it('görünen her veri alanında Türkçe açıklama var', () => {
    const eksik = [
      ...payload.config.collections.filter((c) => !SISTEM_KOLEKSIYONLARI.test(c.slug)).flatMap((c) => aciklamasiz(c.fields as unknown as Alan[], c.slug)),
      ...payload.config.globals.filter((g) => !SISTEM_KOLEKSIYONLARI.test(g.slug)).flatMap((g) => aciklamasiz(g.fields as unknown as Alan[], g.slug)),
    ]
    expect(eksik).toEqual([])
  })
})
