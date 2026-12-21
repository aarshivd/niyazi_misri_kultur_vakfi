import { describe, expect, it } from 'vitest'
import { icerikKurallariniUygula, koordinatBicimleri, kucukHarfDili } from '@/lib/denetim/icerik-kurallari'

const kodlar = (metin: string, dil: Parameters<typeof icerikKurallariniUygula>[1], baglamsal = false) =>
  icerikKurallariniUygula(metin, dil, { baglamsal }).map((e) => `${e.seviye}:${e.kod}`)

describe('kesin liste (engel) · Türkçe', () => {
  it('her kural için kalan örnek', () => {
    expect(kodlar('Erkeklere yönelik bir ders', 'tr')).toEqual(['engel:cinsiyet-kitle'])
    expect(kodlar('Kız öğrencilere özel program', 'tr')).toContain('engel:cinsiyet-kitle')
    expect(kodlar('Dersimiz herkese açıktır', 'tr')).toEqual(['engel:herkese-acik'])
    expect(kodlar('Ücretsiz barınma sağlıyoruz', 'tr')).toEqual(['engel:barinma-vaadi'])
    expect(kodlar('Formu doldurun ve gönderin', 'tr')).toEqual(['engel:form-cagrisi'])
    expect(kodlar('E-posta bültenimize katılın', 'tr')).toEqual([])
    expect(kodlar('E-posta bülteni gönderiyoruz', 'tr')).toEqual(['engel:bulten'])
    expect(kodlar('Canlı ders yapılır', 'tr')).toEqual(['engel:canli-ders'])
    expect(kodlar('IBAN: TR00', 'tr')).toEqual(['engel:bagis'])
  })

  it('her kural için geçen örnek (yanlış pozitif yok)', () => {
    expect(kodlar('Cumhuriyet Bayramı nedeniyle ders cuma günü', 'tr', true)).toEqual([])
    expect(kodlar('Gençler ve lise öğrencileri için haftalık ders', 'tr', true)).toEqual([])
    expect(kodlar('Barınma ihtiyacı için bizimle iletişime geçin', 'tr', true)).toEqual([])
    expect(kodlar('Kayıt için WhatsApp\'tan yazın veya arayın', 'tr', true)).toEqual([])
    expect(kodlar('Kur\'an-ı Kerim eğitimi', 'tr', true)).toEqual([])
  })

  it('tam kelime eşleşmesi: "bay" yasağı Bayram\'da eşleşmez', () => {
    expect(kodlar('Bayram dersi', 'tr', true)).toEqual([])
    expect(kodlar('Bay Ahmet', 'tr', true)).toEqual(['uyari:baglamsal-cinsiyet'])
  })

  it('Türkçe küçük harf kuralı: büyük harfli İBAN ve I/İ', () => {
    expect(kodlar('İBAN', 'tr')).toEqual(['engel:bagis'])
    expect(kodlar('IBAN', 'tr')).toEqual(['engel:bagis'])
    expect(kodlar('HERKESE AÇIK', 'tr')).toEqual(['engel:herkese-acik'])
  })

  it('bağlamsal liste uyarıdır, kesin eşleşmenin içinde ikinci kez bildirilmez', () => {
    expect(kodlar('Ücretsiz kitap', 'tr', true)).toEqual(['uyari:baglamsal-ucretsiz'])
    expect(kodlar('Erkekler için', 'tr', true)).toEqual(['engel:cinsiyet-kitle'])
    expect(kodlar('Ücretsiz kitap', 'tr', false)).toEqual([])
  })

  it('boşlukla ayrılan öbek birden fazla boşlukla da eşleşir', () => {
    expect(kodlar('herkese   açık', 'tr')).toEqual(['engel:herkese-acik'])
  })

  it('izin listesi yanlış pozitifleri susturur', () => {
    expect(icerikKurallariniUygula('Canlı yayın yok', 'tr', { izinliIfadeler: ['canlı yayın'] })).toEqual([])
  })
})

describe('kesin liste (engel) · diğer diller', () => {
  it('İngilizce: "LIVE" Türkçe kuralla "lıve" olmaz', () => {
    expect(kodlar('LIVE CLASS every week', 'en')).toEqual(['engel:canli-ders'])
    expect(kodlar('Open to everyone', 'en')).toEqual(['engel:herkese-acik'])
    expect(kodlar('Classes for men', 'en')).toEqual(['engel:cinsiyet-kitle'])
    expect(kodlar('Please fill out the form', 'en')).toEqual(['engel:form-cagrisi'])
    expect(kodlar('Weekly lessons for students and youth', 'en', true)).toEqual([])
  })

  it('Arapça, Kurmancî ve Zazakî taslak karşılıkları', () => {
    expect(kodlar('دروس للرجال', 'ar')).toEqual(['engel:cinsiyet-kitle'])
    expect(kodlar('مفتوح للجميع', 'ar')).toEqual(['engel:herkese-acik'])
    expect(kodlar('Ders ji bo mêran', 'ku')).toEqual(['engel:cinsiyet-kitle'])
    expect(kodlar('Dersa zindî', 'ku')).toEqual(['engel:canli-ders'])
    expect(kodlar('Dersa zindî', 'zza')).toEqual(['engel:canli-ders'])
  })

  it('küçük harf dili', () => {
    expect(kucukHarfDili('tr')).toBe('tr')
    expect(kucukHarfDili('zza')).toBe('tr')
    expect(kucukHarfDili('en')).toBe('en')
    expect(kucukHarfDili('ar')).toBe('ar')
  })
})

describe('konum gizliliği (dilden bağımsız engel)', () => {
  it('koordinat çifti engeldir', () => {
    expect(kodlar('Konum: 38.42597, 38.36257', 'tr')).toEqual(['engel:koordinat'])
    expect(kodlar('38.42597 38.36257', 'en')).toEqual(['engel:koordinat'])
    expect(kodlar('38.4260;38.3626', 'ar')).toEqual(['engel:koordinat'])
  })

  it('binlik ayırıcı ve kısa ondalıklar eşleşmez', () => {
    expect(kodlar('1.500 öğrenci, 2.000 kitap', 'tr')).toEqual([])
    expect(kodlar('Saat 19.30, 20.45', 'tr')).toEqual([])
    expect(kodlar('38.4, 38.3', 'tr')).toEqual([])
  })

  it('harita bağlantıları engeldir', () => {
    for (const metin of [
      'https://www.google.com/maps/place/x',
      'https://maps.google.com/?q=1',
      'https://goo.gl/maps/abc',
      'https://maps.app.goo.gl/abc',
      'https://maps.apple.com/?ll=1',
      'https://yandex.com.tr/maps/?ll=1',
      'geo:38.4,38.3',
    ]) {
      expect(kodlar(metin, 'tr'), metin).toContain('engel:harita-baglantisi')
    }
    expect(kodlar('https://www.youtube.com/watch?v=1', 'tr')).toEqual([])
  })

  it('koordinatBicimleri 5, 4 ve 3 ondalık biçimini verir', () => {
    expect(koordinatBicimleri(38.42597)).toEqual(['38.42597', '38.4260', '38.426'])
  })
})

describe('bağlamsal liste (uyarı) · beş dil ve kapsam dışı terimler', () => {
  it('Türkçe ve İngilizce: okuma odası, lügat, PDF ve kapasite uyarı verir; engel vermez', () => {
    expect(kodlar('Okuma odamız yakında açılacak, okuma odası ve lügat', 'tr', true)).toContain('uyari:baglamsal-kapsam-disi')
    expect(kodlar('Kitabın PDF sürümü', 'tr', true)).toEqual(['uyari:baglamsal-kapsam-disi'])
    expect(kodlar('Salon kapasitesi 50 kişi', 'tr', true)).toEqual([])
    expect(kodlar('Salon kapasite bilgisi', 'tr', true)).toEqual(['uyari:baglamsal-kapsam-disi'])
    expect(kodlar('Our reading room and glossary', 'en', true)).toEqual(['uyari:baglamsal-kapsam-disi', 'uyari:baglamsal-kapsam-disi'])
  })

  it('Arapça ve Kurmancî bağlamsal liste cinsiyet, ücretsiz ve barınma kelimelerini uyarır', () => {
    expect(kodlar('درس نساء الحي', 'ar', true)).toContain('uyari:baglamsal-cinsiyet')
    expect(kodlar('كتاب مجاني', 'ar', true)).toEqual(['uyari:baglamsal-ucretsiz'])
    expect(kodlar('سكن الطلاب', 'ar', true)).toEqual(['uyari:baglamsal-yurt'])
    // kesin kalıbın ("سكن مجاني") içinde kalan bağlamsal eşleşmeler ikinci kez bildirilmez
    expect(kodlar('سكن مجاني', 'ar', true)).toEqual(['engel:barinma-vaadi'])
    expect(kodlar('Dersa jinan', 'ku', true)).toContain('uyari:baglamsal-cinsiyet')
    expect(kodlar('Xanî belaş', 'ku', true).sort()).toEqual(['uyari:baglamsal-ucretsiz', 'uyari:baglamsal-yurt'])
    // bağlamsal liste kapalıyken uyarı yok
    expect(kodlar('درس للنساء', 'ar')).toEqual(['engel:cinsiyet-kitle'])
  })

  it('Zazakî taslak metinde kalan Türkçe kesin ifadeler de engeldir', () => {
    expect(kodlar('Pêro rê akerde. Herkese açık ders', 'zza')).toContain('engel:herkese-acik')
    expect(kodlar('Ön başvuru yapın', 'zza')).toContain('engel:form-cagrisi')
  })
})
