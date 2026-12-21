import { describe, expect, it } from 'vitest'
import { KAYIT_BOLGELERI } from '@/lib/ilceler'
import { BOLGE_KODLARI, VARSAYILAN_BOLGE, acikIlkProgram, bolgeMi, findContacts, hazirMesaj, seciciOku, varsayilanProgram } from '@/lib/kayit'
import { toPublicIletisim } from '@/lib/public-dto'
import { telBaglantisi } from '@/lib/telefon'
import { whatsappBaglantisi } from '@/lib/whatsapp'
import mesajlar from '../../src/messages/tr.json'
import iletisimSeed from '../../seed/iletisim-noktalari.json'

// docs/04-sayfalar/07 · Kayıt ve İletişim: program × bölge eşleşmesi, adres seçimi, hazır mesaj.
const AN = new Date('2026-10-27T16:28:00+03:00')
const PROGRAMLAR = ['kuran', 'universite', 'lise'] as const
const programAnahtarlari = new Map<string | number, string>(PROGRAMLAR.map((k, i) => [i + 1, k]))

type Kayit = Record<string, unknown>
const seedKayitlari = iletisimSeed.kayitlar as unknown as Kayit[]
// Seed `programs` alanı program anahtarlarıdır; DTO ilişki kimliğinden çözdüğü için kimliğe çevrilir.
const iletisimler = seedKayitlari.flatMap((k) => {
  const dto = toPublicIletisim({ ...k, id: 1, programs: (k.programs as string[]).map((p) => PROGRAMLAR.indexOf(p as (typeof PROGRAMLAR)[number]) + 1) }, 'tr', programAnahtarlari)
  return dto ? [dto] : []
})

const program = (key: string, status: string, deadline: string | null) => ({ key, status, deadline })

describe('findContacts', () => {
  it('seed 6 iletişim noktasını okur', () => {
    expect(iletisimler).toHaveLength(6)
  })

  it.each(PROGRAMLAR.flatMap((p) => KAYIT_BOLGELERI.map((b) => [p, b.value] as const)))('%s × %s tam bir sorumluya eşleşir', (p, b) => {
    const eslesen = findContacts(iletisimler, p, b)
    expect(eslesen).toHaveLength(1)
    expect(eslesen[0]?.programs).toContain(p)
    expect(eslesen[0]?.regions).toContain(b)
  })

  it('görev adı programa ve bölgeye göre ayrışır', () => {
    expect(findContacts(iletisimler, 'kuran', 'merkez')[0]?.role.text).toBe("Kur'an-ı Kerim kayıt sorumlusu")
    expect(findContacts(iletisimler, 'kuran', 'darende')[0]?.role.text).toBe("İlçe Kur'an-ı Kerim sorumlusu")
    expect(findContacts(iletisimler, 'universite', 'diger')[0]?.role.text).toBe('Üniversite programı · ilçeler')
    expect(findContacts(iletisimler, 'lise', 'merkez')[0]?.role.text).toBe('Lise programı sorumlusu')
  })

  it('bilinmeyen program veya bölge boş döner; çağıran genel hatta düşer', () => {
    expect(findContacts(iletisimler, 'yok', 'merkez')).toEqual([])
    expect(findContacts(iletisimler, 'kuran', 'arapgir')).toEqual([])
  })

  it('birden çok eşleşmede gelen sıra korunur', () => {
    const iki = [
      { programs: ['kuran'], regions: ['merkez'], ad: 'a' },
      { programs: ['lise'], regions: ['merkez'], ad: 'x' },
      { programs: ['kuran', 'lise'], regions: ['merkez', 'darende'], ad: 'b' },
    ]
    expect(findContacts(iki, 'kuran', 'merkez').map((i) => i.ad)).toEqual(['a', 'b'])
  })

  it('yayın onayı olmayan kişi: ad ve numara boş (DTO), görev adı kalır', () => {
    const belge = { ...seedKayitlari[0], id: 1, programs: [1], publishConsent: false }
    const dto = toPublicIletisim(belge, 'tr', programAnahtarlari)
    expect(dto).toMatchObject({ personName: '', phone: '', whatsapp: '' })
    expect(dto?.role.text).toBe("Kur'an-ı Kerim kayıt sorumlusu")
  })
})

describe('varsayılan program ve adres seçimi', () => {
  const acik = (key: string) => program(key, 'open', '2026-11-30T23:59:00+03:00')
  const kapali = (key: string) => program(key, 'closed', null)

  it('varsayılan: isOpen olan ilk program', () => {
    expect(varsayilanProgram([kapali('kuran'), acik('universite'), acik('lise')], AN)?.key).toBe('universite')
  })

  it('son başvurusu geçmiş program açık sayılmaz', () => {
    const gecmis = program('kuran', 'open', '2026-10-01T23:59:00+03:00')
    expect(varsayilanProgram([gecmis, acik('lise')], AN)?.key).toBe('lise')
  })

  it('hiçbiri açık değilse ilk program; liste boşsa null', () => {
    expect(varsayilanProgram([kapali('kuran'), kapali('lise')], AN)?.key).toBe('kuran')
    expect(varsayilanProgram([], AN)).toBeNull()
    expect(acikIlkProgram([kapali('kuran')], AN)).toBeNull()
  })

  it('geçerli adres değerleri olduğu gibi okunur', () => {
    const liste = [acik('kuran'), acik('universite'), acik('lise')]
    expect(seciciOku({ program: 'lise', bolge: 'darende' }, liste, AN)).toEqual({ program: 'lise', bolge: 'darende' })
  })

  it('geçersiz veya boş değer varsayılana düşer', () => {
    const liste = [kapali('kuran'), acik('universite')]
    expect(seciciOku({ program: 'yok', bolge: 'mars' }, liste, AN)).toEqual({ program: 'universite', bolge: VARSAYILAN_BOLGE })
    expect(seciciOku({ program: '', bolge: '' }, liste, AN)).toEqual({ program: 'universite', bolge: 'merkez' })
    expect(seciciOku({}, liste, AN)).toEqual({ program: 'universite', bolge: 'merkez' })
  })

  it('kapalı program adresle seçilebilir (bilgi almak için)', () => {
    expect(seciciOku({ program: 'kuran' }, [kapali('kuran'), acik('lise')], AN).program).toBe('kuran')
  })

  it('program yoksa seçim null', () => {
    expect(seciciOku({ program: 'kuran' }, [], AN).program).toBeNull()
  })

  it('bölge kodları tek kaynaktan: 6 bölge, varsayılan merkez', () => {
    expect(BOLGE_KODLARI).toEqual(['merkez', 'darende', 'akcadag', 'dogansehir', 'hekimhan', 'diger'])
    expect(bolgeMi('darende')).toBe(true)
    expect(bolgeMi('arapgir')).toBe(false)
    expect(bolgeMi(null)).toBe(false)
  })
})

describe('hazirMesaj', () => {
  const varsayilan = 'Merhaba, Lise Gençlik Programı için kayıt olmak istiyorum. Bölgem: Darende.'
  const ortak = { dil: 'tr', varsayilan, program: 'Lise Gençlik Programı', bolge: 'Darende' }

  it('şablon yoksa veya boşsa öntanımlı mesaj', () => {
    expect(hazirMesaj({ ...ortak, sablon: null })).toBe(varsayilan)
    expect(hazirMesaj({ ...ortak, sablon: { text: '  ', lang: 'tr' } })).toBe(varsayilan)
  })

  it('şablon kullanılır ve yer tutucular düz metinle dolar (tekrar eden dahil)', () => {
    expect(hazirMesaj({ ...ortak, sablon: { text: '{program} / {bolge} / {program}', lang: 'tr' } })).toBe('Lise Gençlik Programı / Darende / Lise Gençlik Programı')
  })

  it('Türkçeye düşen şablon başka dilde kullanılmaz (öntanımlı o dildedir)', () => {
    expect(hazirMesaj({ ...ortak, dil: 'en', varsayilan: 'Hello', sablon: { text: 'Merhaba {program}', lang: 'tr' } })).toBe('Hello')
  })

  it("yer tutucudaki '$' gibi özel dizgiler olduğu gibi yazılır", () => {
    expect(hazirMesaj({ ...ortak, program: "A$&B", sablon: { text: '{program}', lang: 'tr' } })).toBe('A$&B')
  })

  it('öntanımlı Türkçe mesaj tasarımdaki biçimde', () => {
    const t = mesajlar.whatsapp.register.replace('{program}', 'Kur\'an-ı Kerim Eğitimi').replace('{bolge}', 'Merkez (Battalgazi · Yeşilyurt)')
    expect(t).toBe("Merhaba, Kur'an-ı Kerim Eğitimi için kayıt olmak istiyorum. Bölgem: Merkez (Battalgazi · Yeşilyurt).")
  })
})

describe('bağlantı biçimleri', () => {
  it('wa.me ve tel: biçimleri; mesaj kodlanır', () => {
    expect(whatsappBaglantisi('+905551112233', 'Merhaba, Darende')).toBe('https://wa.me/905551112233?text=Merhaba%2C%20Darende')
    expect(telBaglantisi('0 (555) 111 22 33')).toBe('tel:+905551112233')
  })

  it('yer tutucu numara bağlantı üretmez', () => {
    expect(whatsappBaglantisi('[WhatsApp]', 'x')).toBeNull()
    expect(telBaglantisi('[Telefon]')).toBeNull()
  })
})
