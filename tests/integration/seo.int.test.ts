import { describe, expect, it } from 'vitest'
import { ayarlariOku, gorunumOku, vakfimizOku } from '@/lib/duzen-verisi'
import * as q from '@/lib/queries'

// Meta veri okumaları (docs/04-sayfalar/00 → "SEO ve paylaşım"): populate edilen medyada `og` boyutu (1200 × 630 JPEG) gelir.
// Seed'de yalnızca paylaşım görseli (1200 × 630) `og` boyutu üretir; duyuru kapakları 700 px olduğundan `og` boyutları oluşmaz.

describe('paylaşım görseli: populate içinde sizes.og', () => {
  it('Görünüm ve düzen paylaşım görselinde ogUrl 1200×630 JPEG adresidir', async () => {
    const gorunum = await gorunumOku('tr', false)
    expect(gorunum.shareImage?.ogUrl).toMatch(/-1200x630\.jpg$/)
  })

  it('og boyutu oluşmayan küçük kaynakta ogUrl anahtarı hiç yoktur (özgün dosyaya düşülmez)', async () => {
    const liste = await q.duyuruListesi({ dil: 'tr' }, 60)
    const kapaklar = liste.map((d) => d.coverImage).filter((g) => g !== null)
    expect(kapaklar.length).toBeGreaterThan(0)
    for (const g of kapaklar) expect(g).not.toHaveProperty('ogUrl')
  })

  it('populate yalnızca og boyutunu getirir: diğer boyutların adresi DTO\'ya girmez', async () => {
    const metin = JSON.stringify([await gorunumOku('tr', false), await q.duyuruListesi({ dil: 'tr' }, 60)])
    expect(metin).not.toMatch(/-400x\d+\.webp|-800x\d+\.webp|"sizes"|"thumb"|"card"|"wide"/)
  })
})

describe('meta veri için ortak okumalar', () => {
  it('Vakfımız, Görünüm ve Site ayarları okumaları çalışır (ceviriTamam, paylaşım görseli, açıklama)', async () => {
    const [vakfimiz, ayarlar] = await Promise.all([vakfimizOku('tr', false), ayarlariOku('tr', false)])
    expect(vakfimiz.ceviriTamam).toContain('tr')
    expect(ayarlar.description === null || typeof ayarlar.description.text === 'string').toBe(true)
  })

  it('yayındaki Türkçe Vakfımız kaydının çevirisi tamam olmayan dilleri hreflang dışında bırakır (seed: yalnızca tr)', async () => {
    const vakfimiz = await vakfimizOku('tr', false)
    expect(vakfimiz.ceviriTamam).toEqual(['tr'])
  })
})
