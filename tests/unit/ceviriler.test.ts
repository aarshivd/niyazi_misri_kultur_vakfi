import { readFileSync } from 'node:fs'
import path from 'node:path'
import { parse, TYPE, type MessageFormatElement } from '@formatjs/icu-messageformat-parser'
import { createTranslator } from 'next-intl'
import { describe, expect, it } from 'vitest'
import { DILLER, type Dil } from '@/lib/diller'
import { mesajlariBirlestir, type MesajAgaci } from '@/lib/mesajlar'

const klasor = path.resolve('src/messages')
const oku = (ad: string) => JSON.parse(readFileSync(path.join(klasor, ad), 'utf8')) as MesajAgaci

function duzlestir(nesne: MesajAgaci, onek = ''): Map<string, string> {
  const sonuc = new Map<string, string>()
  for (const [anahtar, deger] of Object.entries(nesne)) {
    if (typeof deger === 'string') sonuc.set(onek + anahtar, deger)
    else for (const [k, v] of duzlestir(deger, `${onek}${anahtar}.`)) sonuc.set(k, v)
  }
  return sonuc
}

function degiskenler(ogeler: MessageFormatElement[], kume = new Set<string>()): Set<string> {
  for (const oge of ogeler) {
    if (oge.type === TYPE.argument || oge.type === TYPE.number || oge.type === TYPE.date || oge.type === TYPE.time) {
      kume.add(oge.value)
    } else if (oge.type === TYPE.select || oge.type === TYPE.plural) {
      kume.add(oge.value)
      for (const secenek of Object.values(oge.options)) degiskenler(secenek.value, kume)
    } else if (oge.type === TYPE.tag) {
      kume.add(`<${oge.value}>`)
      degiskenler(oge.children, kume)
    }
  }
  return kume
}

const tr = oku('tr.json')
const trDuz = duzlestir(tr)
const DIGER_DILLER = DILLER.filter((d): d is Exclude<Dil, 'tr'> => d !== 'tr')

describe('arayüz çevirileri', () => {
  it('Türkçe kaynakta ICU hatası yok', () => {
    for (const [anahtar, metin] of trDuz) {
      expect(() => parse(metin), anahtar).not.toThrow()
    }
  })

  describe.each(DIGER_DILLER)('%s', (dil) => {
    const dosya = duzlestir(oku(`${dil}.json`))

    it('tr.json\'un bütün anahtarlarına sahip, fazla anahtar yok', () => {
      expect([...trDuz.keys()].filter((k) => !dosya.has(k))).toEqual([])
      expect([...dosya.keys()].filter((k) => !trDuz.has(k))).toEqual([])
    })

    it('hiçbir değer boş değil ve ICU geçerli, değişken adları Türkçeyle aynı', () => {
      for (const [anahtar, metin] of dosya) {
        expect(metin.trim(), anahtar).not.toBe('')
        const beklenen = degiskenler(parse(trDuz.get(anahtar) ?? ''))
        const gercek = degiskenler(parse(metin))
        expect([...gercek].sort(), anahtar).toEqual([...beklenen].sort())
      }
    })

    it('birleşik mesajlarda her anahtar biçimleniyor; sonuç boş ve ham anahtar değil', () => {
      const messages = mesajlariBirlestir({ trVarsayilan: tr, dilVarsayilan: oku(`${dil}.json`) })
      const ceviri = createTranslator({ locale: dil, messages }) as unknown as {
        rich: (anahtar: string, degerler?: Record<string, unknown>) => unknown
      }
      for (const [anahtar, metin] of trDuz) {
        const tumu = [...degiskenler(parse(metin))]
        const adlar = tumu.filter((d) => !d.startsWith('<'))
        // Etiketler (<b>…</b>) bileşende `t.rich` ile işlenir; testte içeriği olduğu gibi döndüren işleyiciyle biçimlenir.
        const etiketler = tumu.filter((d) => d.startsWith('<')).map((d) => [d.slice(1, -1), (parca: unknown) => parca])
        const degerler = { ...Object.fromEntries(adlar.map((ad) => [ad, 3])), ...Object.fromEntries(etiketler) }
        const ham = ceviri.rich(anahtar, degerler)
        const sonuc = Array.isArray(ham) ? ham.flat(Infinity).join('') : String(ham)
        expect(sonuc, anahtar).not.toBe('')
        expect(sonuc, anahtar).not.toBe(anahtar)
        expect(sonuc, anahtar).not.toMatch(/undefined|\{|\}/)
      }
    })

    it('dil menüsü adları her dilde aynı (her dil kendi adıyla yazılır)', () => {
      for (const kod of DILLER) {
        expect(dosya.get(`language.names.${kod}`)).toBe(trDuz.get(`language.names.${kod}`))
        expect(dosya.get(`language.short.${kod}`)).toBe(trDuz.get(`language.short.${kod}`))
      }
    })
  })

  it('eksik anahtar Türkçeye düşer, ham anahtar adı görünmez', () => {
    const kismi: MesajAgaci = { nav: { home: 'Home' } }
    const messages = mesajlariBirlestir({ trVarsayilan: tr, dilVarsayilan: kismi })
    const t = createTranslator({ locale: 'en', messages }) as unknown as (a: string) => string
    expect(t('nav.home')).toBe('Home')
    expect(t('nav.about')).toBe(trDuz.get('nav.about'))
  })

  it('durum.json: dört dil taslak, kontrol bekleyen anahtarlar tr.json\'da var', () => {
    const durum = JSON.parse(readFileSync(path.join(klasor, 'durum.json'), 'utf8')) as Record<
      string,
      { durum: string; kontrolBekleyen: string[] }
    >
    expect(Object.keys(durum).sort()).toEqual(['ar', 'en', 'ku', 'zza'])
    for (const dil of DIGER_DILLER) {
      expect(durum[dil]?.durum).toBe('taslak')
      for (const anahtar of durum[dil]?.kontrolBekleyen ?? []) expect(trDuz.has(anahtar)).toBe(true)
    }
  })
})
