import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { GORUNUM_VARSAYILANI, varsayilanGorselYolu } from '@/lib/varsayilanlar'
import seed from '../../seed/gorunum.json'

describe('varsayilanlar.ts ↔ seed/gorunum.json', () => {
  it('"Varsayılana dön" ile seed aynı veridir', () => {
    expect(GORUNUM_VARSAYILANI).toEqual(seed.veri)
  })

  it('görsellerin kopyası public/varsayilan altında var', () => {
    const g = GORUNUM_VARSAYILANI
    const dosyalar = [
      g.logo,
      g.appIcon,
      g.shareImage,
      g.hero.image,
      ...Object.values(g.pageImages).map((y) => y.image),
    ]
    for (const dosya of dosyalar) {
      expect(existsSync(`public${varsayilanGorselYolu(dosya)}`), dosya).toBe(true)
    }
  })

  it('öntanımlı tema Zümrüt + Gün batımı, örtü 60', () => {
    expect(GORUNUM_VARSAYILANI.theme).toBe('zumrut')
    expect(GORUNUM_VARSAYILANI.heroTone).toBe('gunbatimi')
    expect(GORUNUM_VARSAYILANI.hero.overlay).toBe(60)
  })
})
