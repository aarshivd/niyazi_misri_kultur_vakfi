import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { haritaAdresleri, seedKoordinatlari, taranacakAdresler } from '../../scripts/denetle/adresler.ts'

// docs/10 → "Denetim betikleri" → "Adres listesi": denetim betiklerinin (içerik, konum) taradığı adresler eksiksiz olmalı. Liste seed'den üretilir; seed değişince test de uyum sağlar.
const seed = (dosya: string) => (JSON.parse(readFileSync(`seed/${dosya}`, 'utf8')) as { kayitlar: { slug: string }[] }).kayitlar
const DILLER = ['tr', 'en', 'ar', 'ku', 'zza']
const SAYFALAR = ['vakfimiz', 'risale-i-nur', 'programlar', 'medreseler', 'duyurular', 'kayit-ve-iletisim']
const YASAL = ['kvkk', 'cerez-politikasi', 'kunye']

describe('denetim adres listesi', () => {
  const adresler = taranacakAdresler()

  it('beş dilin ana sayfası, altı sayfası, üç yasal sayfası ve 404 sayfası var', () => {
    for (const dil of DILLER) {
      for (const yol of ['', ...SAYFALAR.map((s) => `/${s}`), ...YASAL.map((s) => `/${s}`), '/yok-boyle']) {
        expect(adresler, `/${dil}${yol}`).toContain(`/${dil}${yol}`)
      }
    }
  })

  it('her duyuru ayrıntısı beş dilde taranır', () => {
    const duyurular = seed('duyurular.json')
    expect(duyurular.length).toBeGreaterThan(0)
    for (const d of duyurular) for (const dil of DILLER) expect(adresler).toContain(`/${dil}/duyurular/${d.slug}`)
  })

  it('arama, takvim, namaz vakitleri ve site haritası uç noktaları var', () => {
    const medreseler = seed('medreseler.json')
    const dersler = seed('dersler.json')
    expect(adresler.filter((a) => a.startsWith('/api/ara?q=')).length).toBe(medreseler.length)
    expect(adresler).toContain('/api/takvim/tumu.ics')
    for (const m of medreseler) expect(adresler).toContain(`/api/takvim/medrese-${m.slug}.ics`)
    for (const d of dersler) expect(adresler).toContain(`/api/takvim/ders-${d.slug}.ics`)
    expect(adresler).toContain('/api/vakitler?yer=merkez')
    expect(adresler).toContain('/sitemap.xml')
  })

  it('adresler tekrarsızdır', () => {
    expect(new Set(adresler).size).toBe(adresler.length)
  })

  it('harita adresleri her medrese için bir istektir ve hız sınırının (dakikada 20) altında kalır', () => {
    const medreseler = seed('medreseler.json')
    expect(haritaAdresleri()).toEqual(medreseler.map((m) => `/api/harita/${m.slug}`))
    expect(haritaAdresleri().length).toBeLessThanOrEqual(20)
  })

  it('seed koordinatları 5, 4 ve 3 ondalık biçimleriyle aranır', () => {
    const koordinatlar = seedKoordinatlari()
    expect(koordinatlar.length).toBeGreaterThan(0)
    expect(koordinatlar.some((k) => /^\d+\.\d{5}$/.test(k))).toBe(true)
    expect(koordinatlar.some((k) => /^\d+\.\d{3}$/.test(k))).toBe(true)
  })
})
