import { afterEach, describe, expect, it, vi } from 'vitest'
import { gununSozleri } from '@/lib/gunun-sozleri'
import { guvenliBolum, guvenliOku } from '@/lib/guvenli-bolum'
import type { PublicSoz } from '@/lib/public-dto'

function soz(ek: Partial<PublicSoz> & { kind: PublicSoz['kind']; metin: string }): PublicSoz {
  const { metin, lang, ...gerisi } = { lang: 'tr', ...ek } as typeof ek & { lang: string }
  return {
    arabicText: null,
    text: { text: metin, lang: lang as 'tr' },
    source: null,
    translationSource: null,
    date: null,
    showInHero: false,
    ...gerisi,
  } as PublicSoz
}

// `sozler` en yeniden eskiye sıralı gelir.
const SOZLER: PublicSoz[] = [
  soz({ kind: 'vecize', metin: 'Derman arardım', showInHero: true }),
  soz({ kind: 'vecize', metin: 'Hutbe-i Şâmiye vecizesi' }),
  soz({ kind: 'ayet', metin: 'Rabbim ilmimi artır', arabicText: 'وَقُلْ رَبِّ زِدْنِي عِلْمًا' }),
  soz({ kind: 'hadis', metin: 'İlim öğrenmek', arabicText: 'طلب العلم' }),
]

describe('gununSozleri', () => {
  it('Türkçede hero kartı showInHero işaretli vecizedir, Risale-i Nur kartı diğer vecize', () => {
    const s = gununSozleri(SOZLER, '2026-10-27', 'tr')
    expect(s.hero?.tur).toBe('vecize')
    expect(s.hero?.soz.text.text).toBe('Derman arardım')
    expect(s.risale?.text.text).toBe('Hutbe-i Şâmiye vecizesi')
    expect(s.ayet?.arabicText).toBeTruthy()
    expect(s.hadis).not.toBeNull()
  })

  it('vecizenin seçili dilde çevirisi yoksa hero kartında günün ayeti gösterilir (Arapça)', () => {
    const s = gununSozleri(SOZLER, '2026-10-27', 'ar')
    expect(s.hero?.tur).toBe('ayet')
    expect(s.hero?.soz.arabicText).toBeTruthy()
  })

  it('showInHero işaretli vecize yoksa hero kartı gizlidir', () => {
    const s = gununSozleri(SOZLER.map((x) => ({ ...x, showInHero: false })), '2026-10-27', 'tr')
    expect(s.hero).toBeNull()
  })

  it('bugüne atanmış kayıt, en son kayda önceliklidir', () => {
    const atanmis = soz({ kind: 'hadis', metin: 'Bugünün hadisi', date: '2026-10-27T12:00:00.000Z' })
    expect(gununSozleri([...SOZLER, atanmis], '2026-10-27', 'tr').hadis?.text.text).toBe('Bugünün hadisi')
    expect(gununSozleri([...SOZLER, atanmis], '2026-10-28', 'tr').hadis?.text.text).toBe('İlim öğrenmek')
  })

  it('boş havuzda hepsi null', () => {
    expect(gununSozleri([], '2026-10-27', 'tr')).toEqual({ hero: null, ayet: null, hadis: null, risale: null })
  })
})

describe('guvenliBolum', () => {
  afterEach(() => vi.restoreAllMocks())

  it('başarıda veriyi verir', async () => {
    expect(await guvenliBolum('x', async () => 5)).toBe(5)
  })

  it('hatada null verir ve günlüğe yalnızca bölüm adı ile iletiyi yazar', async () => {
    const gunluk = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(
      await guvenliBolum('Medreselerimiz', async () => {
        throw new Error('bağlantı koptu')
      }),
    ).toBeNull()
    expect(gunluk).toHaveBeenCalledWith('[bölüm] Medreselerimiz okunamadı', 'bağlantı koptu')
  })

  it('guvenliOku hatada yedeği verir', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(
      await guvenliOku(
        'x',
        async () => {
          throw new Error('x')
        },
        'yedek',
      ),
    ).toBe('yedek')
  })
})
