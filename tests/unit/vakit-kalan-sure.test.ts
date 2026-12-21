import { readFileSync } from 'node:fs'
import path from 'node:path'
import { createTranslator } from 'next-intl'
import { describe, expect, it } from 'vitest'
import { DILLER, type Dil } from '@/lib/diller'
import { mesajlariBirlestir, type MesajAgaci } from '@/lib/mesajlar'
import { kalanSure } from '../../src/sections/home/vakit-karti'

// Kartın "Akşam namazına 1 sa 12 dk kaldı" metni her dilde gerçek ileti dosyalarıyla biçimlenir (docs/04 → bölüm 8; `NamazVakitleriKarti`).
const oku = (ad: string) => JSON.parse(readFileSync(path.resolve('src/messages', ad), 'utf8')) as MesajAgaci
const tr = oku('tr.json')

type Cevirici = {
  (anahtar: string): string
  rich: (anahtar: string, degerler: Record<string, unknown>) => unknown
}

function cevirici(dil: Dil): Cevirici {
  const messages = mesajlariBirlestir({ trVarsayilan: tr, dilVarsayilan: dil === 'tr' ? undefined : oku(`${dil}.json`) })
  return createTranslator({ locale: dil, messages }) as unknown as Cevirici
}

function metin(parcalar: unknown): string {
  return Array.isArray(parcalar) ? parcalar.flat(Infinity).join('') : String(parcalar)
}

const an = new Date('2026-10-27T16:28:00+03:00')

describe('kalan süre metni (5 dil)', () => {
  it('Türkçe: "Akşam namazına 1 sa 12 dk kaldı"', () => {
    const t = cevirici('tr')
    const kalan = kalanSure({ ad: 'aksam', saat: '17:40', yarin: false }, an)
    const sonuc = metin(t.rich(`prayer.${kalan.anahtar}`, { name: t(`prayer.names.${kalan.vakit}`), hours: kalan.hours, minutes: kalan.minutes, b: (p: unknown) => p }))
    expect(sonuc).toBe('Akşam namazına 1 sa 12 dk kaldı')
  })

  const DURUMLAR = [
    { ad: 'aksam', saat: '17:40', yarin: false, an: '2026-10-27T16:28:00+03:00' },
    { ad: 'ikindi', saat: '15:12', yarin: false, an: '2026-10-27T14:42:00+03:00' },
    { ad: 'imsak', saat: '05:20', yarin: true, an: '2026-10-27T22:00:00+03:00' },
    { ad: 'imsak', saat: '05:19', yarin: false, an: '2026-10-27T05:00:00+03:00' },
    { ad: 'gunes', saat: '06:41', yarin: false, an: '2026-10-27T05:30:00+03:00' },
    { ad: 'gunes', saat: '06:41', yarin: false, an: '2026-10-27T06:20:00+03:00' },
  ] as const

  for (const dil of DILLER) {
    it(`${dil}: altı durumun hepsi dolu, değişkensiz ve sayı içerir`, () => {
      const t = cevirici(dil)
      for (const durum of DURUMLAR) {
        const kalan = kalanSure({ ad: durum.ad, saat: durum.saat, yarin: durum.yarin }, new Date(durum.an))
        const sonuc = metin(
          t.rich(`prayer.${kalan.anahtar}`, { name: t(`prayer.names.${kalan.vakit}`), hours: kalan.hours, minutes: kalan.minutes, b: (p: unknown) => p }),
        )
        expect(sonuc, `${dil} ${durum.ad} ${kalan.anahtar}`).not.toBe('')
        expect(sonuc, `${dil} ${durum.ad}`).not.toMatch(/undefined|\{|\}|prayer\./)
        expect(sonuc, `${dil} ${durum.ad}`).toMatch(/\p{Nd}/u)
      }
    })
  }
})
