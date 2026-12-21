import { describe, expect, it } from 'vitest'
import { geriSayim, isOpen } from '@/lib/kayit'
import type { PublicProgram } from '@/lib/public-dto'
import { dilOzellikleri, gecerliTarih, programKartiVerisi, sonBasvuruTarihi } from '@/sections/home/kayit-yardimcilari'

const metin = (text: string) => ({ text, lang: 'tr' as const })
const kisi = (whatsapp: string, phone: string) => ({
  role: metin('Merkez sorumlusu'),
  personName: '',
  programs: [],
  regions: [],
  areaText: null,
  phone,
  whatsapp,
  hours: null,
  messageTemplate: null,
  order: 0,
})
const program = (ek: Partial<PublicProgram> = {}): PublicProgram => ({
  key: 'kuran',
  tabLabel: metin("Kur'an-ı Kerim"),
  title: metin("Kur'an-ı Kerim Eğitimi"),
  subtitle: null,
  status: 'open',
  statusText: metin('Kayıtlar açık'),
  statusTone: 'green',
  deadline: '2026-11-15T23:59:00+03:00',
  stamp: null,
  image: null,
  showHousingItem: false,
  showParentItem: false,
  registrationNote: null,
  defaultContact: null,
  order: 1,
  ...ek,
})

describe('kayıt kartı yardımcıları', () => {
  it('27 Ekim 16.28 → 19 gün; tarih tasarımdaki gibi', () => {
    const an = new Date('2026-10-27T16:28:00+03:00')
    const p = program()
    expect(isOpen(p, an)).toBe(true)
    expect(geriSayim(p, an)).toBe(19)
    expect(sonBasvuruTarihi(gecerliTarih(p.deadline)!, 'tr')).toBe('15 Kasım 2026 Pazar')
  })

  it('iletişim noktası numarası geçerliyse onu, yer tutucuysa genel hattı kullanır', () => {
    const genel = { phone: '+905550000000', whatsapp: '+905550000000' }
    const a = programKartiVerisi(program({ defaultContact: kisi('+905321112233', '+905321112233') }), genel, 'Merhaba')
    expect(a.waHref).toContain('wa.me/905321112233')
    expect(a.telHref).toBe('tel:+905321112233')
    const b = programKartiVerisi(program({ defaultContact: kisi('[Telefon]', '') }), genel, 'Merhaba')
    expect(b.waHref).toContain('wa.me/905550000000')
    expect(b.telHref).toBe('tel:+905550000000')
  })

  it('numara geçerli değilse bağlantı null (düğme yer tutucuda görünür)', () => {
    const k = programKartiVerisi(program(), { phone: '[Telefon]', whatsapp: '' }, 'Merhaba')
    expect(k.waHref).toBeNull()
    expect(k.telHref).toBeNull()
    // Yer tutucu dolu sayılır: düğme çizilir ama bağlantısız (docs/04/00 → "Bağlantı biçimleri").
    expect(k.telVar).toBe(true)
  })

  it('statusTone green → ok', () => {
    expect(programKartiVerisi(program(), { phone: '', whatsapp: '' }, '').statusTone).toBe('ok')
    expect(programKartiVerisi(program({ statusTone: 'warm' }), { phone: '', whatsapp: '' }, '').statusTone).toBe('warm')
  })

  it('dilOzellikleri: yalnızca farklı dilde lang, Arapçada dir', () => {
    expect(dilOzellikleri({ lang: 'tr' }, 'tr')).toEqual({})
    expect(dilOzellikleri({ lang: 'tr' }, 'en')).toEqual({ lang: 'tr' })
    expect(dilOzellikleri({ lang: 'tr' }, 'ar')).toEqual({ lang: 'tr', dir: 'ltr' })
  })
})
