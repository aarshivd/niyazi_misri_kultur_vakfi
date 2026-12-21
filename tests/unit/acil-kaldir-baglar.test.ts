import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// Acil kaldır medya satırını siler ve kullanan kayıtları yeniden yazmaz: bu yalnızca medyaya giden her veritabanı bağı `SET NULL` veya `CASCADE` ise
// ve bağın sütunu boş olabiliyorsa güvenlidir (docs/12 → "Görsel kuralları"). Yeni bir görsel alanı bu kuralı bozarsa test kırmızı olur.
type Sema = { tables: Record<string, { columns: Record<string, { notNull?: boolean }>; foreignKeys?: Record<string, { tableTo: string; columnsFrom: string[]; onDelete?: string }> }> }

const klasor = path.join(process.cwd(), 'src', 'migrations')
const enSon = readdirSync(klasor).filter((a) => a.endsWith('.json')).sort().at(-1)!
const sema = JSON.parse(readFileSync(path.join(klasor, enSon), 'utf8')) as Sema

describe('medyaya giden veritabanı bağları (Acil kaldır güvenliği)', () => {
  const baglar = Object.entries(sema.tables).flatMap(([tablo, t]) =>
    Object.values(t.foreignKeys ?? {})
      .filter((fk) => fk.tableTo === 'media')
      .map((fk) => ({ tablo, sutunlar: fk.columnsFrom, onDelete: fk.onDelete, t })),
  )

  it('medyaya bağlanan alanlar var', () => {
    expect(baglar.length).toBeGreaterThan(10)
  })

  it('hiçbir bağ RESTRICT / NO ACTION değildir: silme yalnızca SET NULL veya CASCADE ile yürür', () => {
    for (const b of baglar) expect(['set null', 'cascade'], `${b.tablo}.${b.sutunlar.join(',')}`).toContain(b.onDelete)
  })

  it('SET NULL bağlarının sütunu boş olabilir (NOT NULL + SET NULL silmeyi bozar)', () => {
    for (const b of baglar.filter((x) => x.onDelete === 'set null')) {
      for (const s of b.sutunlar) expect(b.t.columns[s]?.notNull ?? false, `${b.tablo}.${s}`).toBe(false)
    }
  })
})
