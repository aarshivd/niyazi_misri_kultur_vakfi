import { describe, expect, it } from 'vitest'
import { sorguNesnesi } from '@/lib/sorgu'
import { telBaglantisi, telefonGoster, telefonNormalize, waNumarasi } from '@/lib/telefon'
import { whatsappBaglantisi } from '@/lib/whatsapp'

describe('telefon', () => {
  it.each(['+905551234567', '0 (555) 123 45 67', '0555 123 45 67', '905551234567', '555 123 45 67', '+90 555 123 45 67'])(
    '%s → +905551234567',
    (girdi) => {
      expect(telefonNormalize(girdi)).toBe('+905551234567')
    },
  )

  it('görüntü ve bağlantı biçimleri', () => {
    expect(telefonGoster('+905551234567')).toBe('0 (555) 123 45 67')
    expect(telBaglantisi('0555 123 45 67')).toBe('tel:+905551234567')
    expect(waNumarasi('+905551234567')).toBe('905551234567')
  })

  it('sabit hat (0422…) geçerlidir', () => {
    expect(telefonNormalize('0422 123 45 67')).toBe('+904221234567')
  })

  it.each(['[Telefon]', '', '   ', null, undefined, '12345', '+1 555 123 4567', 'abc', '0555 123 45'])('%s geçersiz → null', (girdi) => {
    expect(telefonNormalize(girdi)).toBeNull()
    expect(telefonGoster(girdi)).toBeNull()
    expect(telBaglantisi(girdi)).toBeNull()
    expect(waNumarasi(girdi)).toBeNull()
  })
})

describe('whatsapp', () => {
  it('artı ve baştaki sıfır olmadan, mesaj kodlanarak', () => {
    const mesaj = "Merhaba, Kur'an-ı Kerim için kayıt olmak istiyorum. Bölgem: Merkez."
    expect(whatsappBaglantisi('+905551234567', mesaj)).toBe('https://wa.me/905551234567?text=' + encodeURIComponent(mesaj))
  })

  it('Arapça mesaj kodlanır ve ayrıştırılınca aynı metni verir', () => {
    const mesaj = 'مرحبا، أريد التسجيل. منطقتي: المركز.'
    const url = new URL(whatsappBaglantisi('0555 123 45 67', mesaj)!)
    expect(url.pathname).toBe('/905551234567')
    expect(url.searchParams.get('text')).toBe(mesaj)
  })

  it('mesaj boşsa text eklenmez; numara geçersizse null', () => {
    expect(whatsappBaglantisi('+905551234567', '  ')).toBe('https://wa.me/905551234567')
    expect(whatsappBaglantisi('[WhatsApp hattı]', 'Merhaba')).toBeNull()
  })
})

describe('sorguNesnesi', () => {
  it('tek değer metin, tekrarlanan anahtar dizi olur', () => {
    expect(sorguNesnesi(new URLSearchParams('medrese=darende&tur=a&tur=b&bos='))).toEqual({
      medrese: 'darende',
      tur: ['a', 'b'],
      bos: '',
    })
    expect(sorguNesnesi(new URLSearchParams(''))).toEqual({})
  })
})
