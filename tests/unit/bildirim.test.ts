import { describe, expect, it } from 'vitest'
import { abonelikGovdesi, abonelikSilmeGovdesi, pushAdresiMi } from '@/lib/bildirim/abonelik'
import { bildirimIcerigi } from '@/lib/bildirim/icerik'
import { abonelikGovdesiOlustur, anahtarEsitMi, iosMu, pushDestegi, urlBase64ToUint8Array, type DestekGirdisi } from '@/lib/bildirim/istemci'
import { vapidAyari } from '@/lib/config'

const duyuru = (ek: Record<string, unknown> = {}) => ({
  slug: 'yaz-okulu',
  title: { tr: 'Yaz okulu başlıyor', en: 'Summer school begins', ar: 'تبدأ المدرسة الصيفية' },
  excerpt: { tr: 'Kayıtlar açıldı.', en: 'Registrations are open.' },
  translationStatus: { tr: 'tamam', en: 'tamam', ar: 'taslak' },
  ...ek,
})

describe('bildirimIcerigi', () => {
  it('abonenin dilinde (çevirisi tamam) başlık ve özet; adres abonenin dilinde', () => {
    expect(bildirimIcerigi(duyuru(), 'en')).toEqual({ title: 'Summer school begins', body: 'Registrations are open.', url: '/en/duyurular/yaz-okulu', lang: 'en' })
  })

  it('çevirisi tamam olmayan dilde Türkçe metin, bağlantı yine abonenin dilinde', () => {
    expect(bildirimIcerigi(duyuru(), 'ar')).toEqual({ title: 'Yaz okulu başlıyor', body: 'Kayıtlar açıldı.', url: '/ar/duyurular/yaz-okulu', lang: 'tr' })
  })

  it('durumu tamam ama o dilde başlık yoksa Türkçe; çeviri durumu hiç yoksa Türkçe', () => {
    expect(bildirimIcerigi(duyuru({ translationStatus: { tr: 'tamam', ku: 'tamam' } }), 'ku')?.lang).toBe('tr')
    expect(bildirimIcerigi(duyuru({ translationStatus: undefined }), 'en')?.lang).toBe('tr')
  })

  it('o dilde özet yoksa Türkçe özet; ikisi de yoksa gövde boş', () => {
    expect(bildirimIcerigi(duyuru({ excerpt: { tr: 'Türkçe özet' } }), 'en')?.body).toBe('Türkçe özet')
    expect(bildirimIcerigi(duyuru({ excerpt: {} }), 'en')?.body).toBe('')
  })

  it('uzun başlık ve özet kısaltılır', () => {
    const k = bildirimIcerigi(duyuru({ title: { tr: 'b'.repeat(300) }, excerpt: { tr: 'ö'.repeat(300) } }), 'tr')
    expect(Array.from(k?.title ?? '')).toHaveLength(120)
    expect(Array.from(k?.body ?? '')).toHaveLength(160)
    expect(k?.title.endsWith('…')).toBe(true)
  })

  it('Türkçe başlık veya kısa ad yoksa null (gönderilemez)', () => {
    expect(bildirimIcerigi(duyuru({ title: { en: 'Only English' } }), 'en')).toBeNull()
    expect(bildirimIcerigi(duyuru({ slug: '' }), 'tr')).toBeNull()
    expect(bildirimIcerigi({}, 'tr')).toBeNull()
  })

  it('kısa ad adreste kaçışlanır', () => {
    expect(bildirimIcerigi(duyuru({ slug: 'a b/c' }), 'tr')?.url).toBe('/tr/duyurular/a%20b%2Fc')
  })
})

describe('pushAdresiMi', () => {
  it('bilinen push servisleri', () => {
    for (const a of [
      'https://fcm.googleapis.com/fcm/send/abc',
      'https://updates.push.services.mozilla.com/wpush/v2/abc',
      'https://web.push.apple.com/abc',
      'https://wns2-par02p.notify.windows.com/w/?token=abc',
    ])
      expect(pushAdresiMi(a)).toBe(true)
  })

  it('bilinmeyen alan, http, bağlantı noktası, kullanıcı bilgisi, IP ve uzun adres reddedilir', () => {
    for (const a of [
      'http://fcm.googleapis.com/x',
      'https://ornek.org/x',
      'https://fcm.googleapis.com.kotu.example/x',
      'https://fcm.googleapis.com@kotu.example/x',
      'https://user:pw@fcm.googleapis.com/x',
      'https://fcm.googleapis.com:444/x',
      'https://127.0.0.1/x',
      'https://localhost/x',
      'ftp://fcm.googleapis.com/x',
      'bozuk',
      '',
      `https://fcm.googleapis.com/${'a'.repeat(2100)}`,
    ])
      expect(pushAdresiMi(a)).toBe(false)
  })
})

describe('abonelik gövdeleri', () => {
  const gecerli = { subscription: { endpoint: 'https://fcm.googleapis.com/fcm/send/a', keys: { p256dh: 'p', auth: 'a' } }, locale: 'tr' }

  it('geçerli gövde; fazla alanlar atılır', () => {
    const s = abonelikGovdesi.safeParse({ ...gecerli, ekstra: 1, subscription: { ...gecerli.subscription, expirationTime: null } })
    expect(s.success).toBe(true)
    expect(s.data).toEqual(gecerli)
  })

  it('eksik anahtar, boş anahtar, fazla uzun anahtar ve geçersiz dil reddedilir', () => {
    for (const g of [
      { ...gecerli, locale: 'de' },
      { subscription: gecerli.subscription },
      { ...gecerli, subscription: { endpoint: gecerli.subscription.endpoint } },
      { ...gecerli, subscription: { ...gecerli.subscription, keys: { p256dh: '', auth: 'a' } } },
      { ...gecerli, subscription: { ...gecerli.subscription, keys: { p256dh: 'p'.repeat(257), auth: 'a' } } },
      null,
      'x',
    ])
      expect(abonelikGovdesi.safeParse(g).success).toBe(false)
  })

  it('silme gövdesi yalnızca adres alır', () => {
    expect(abonelikSilmeGovdesi.safeParse({ endpoint: 'https://x' }).success).toBe(true)
    for (const g of [{}, { endpoint: '' }, { endpoint: 5 }, { endpoint: 'a'.repeat(2049) }]) expect(abonelikSilmeGovdesi.safeParse(g).success).toBe(false)
  })
})

describe('istemci yardımcıları', () => {
  it('urlBase64ToUint8Array: dolgu ve URL güvenli karakterler', () => {
    expect(Array.from(urlBase64ToUint8Array('AQID'))).toEqual([1, 2, 3])
    // `-` ve `_`, `+` ve `/` yerine; dolgu (=) eksik.
    expect(Array.from(urlBase64ToUint8Array('-_8'))).toEqual([251, 255])
    expect(Array.from(urlBase64ToUint8Array(''))).toEqual([])
  })

  it('anahtarEsitMi', () => {
    const a = new Uint8Array([1, 2, 3])
    expect(anahtarEsitMi(a.buffer, new Uint8Array([1, 2, 3]))).toBe(true)
    expect(anahtarEsitMi(a.buffer, new Uint8Array([1, 2, 4]))).toBe(false)
    expect(anahtarEsitMi(a.buffer, new Uint8Array([1, 2]))).toBe(false)
    expect(anahtarEsitMi(null, a)).toBe(false)
  })

  it('abonelikGovdesiOlustur: eksik anahtar veya geçersiz dil null', () => {
    const json = { endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: 'p', auth: 'a', fazla: 'x' } }
    expect(abonelikGovdesiOlustur(json, 'ku')).toEqual({ subscription: { endpoint: json.endpoint, keys: { p256dh: 'p', auth: 'a' } }, locale: 'ku' })
    expect(abonelikGovdesiOlustur({ endpoint: json.endpoint }, 'tr')).toBeNull()
    expect(abonelikGovdesiOlustur({ ...json, keys: { p256dh: 'p' } }, 'tr')).toBeNull()
    expect(abonelikGovdesiOlustur(json, 'de')).toBeNull()
    expect(abonelikGovdesiOlustur({}, 'tr')).toBeNull()
  })

  it('iosMu: iPhone, iPad ve masaüstü kipindeki iPadOS', () => {
    expect(iosMu('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', 'iPhone', 5)).toBe(true)
    expect(iosMu('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)', 'iPad', 5)).toBe(true)
    expect(iosMu('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 5)).toBe(true)
    expect(iosMu('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 0)).toBe(false)
    expect(iosMu('Mozilla/5.0 (Linux; Android 14; Pixel 7)', 'Linux armv8l', 5)).toBe(false)
  })

  const destek = (ek: Partial<DestekGirdisi> = {}): DestekGirdisi => ({ anahtarVar: true, ios: false, bagimsiz: false, serviceWorker: true, pushManager: true, notification: true, ...ek })

  it('pushDestegi: anahtar yoksa yok; iPhone’da ana ekrana eklenmemişse ana ekran yönergesi; eklenmişse destekli', () => {
    expect(pushDestegi(destek())).toBe('destekli')
    expect(pushDestegi(destek({ anahtarVar: false }))).toBe('yok')
    expect(pushDestegi(destek({ ios: true, serviceWorker: true, pushManager: false }))).toBe('ios-ana-ekran')
    expect(pushDestegi(destek({ ios: true, bagimsiz: true }))).toBe('destekli')
    expect(pushDestegi(destek({ ios: true, anahtarVar: false }))).toBe('yok')
  })

  it('pushDestegi: tarayıcı API’lerinden biri yoksa yok', () => {
    expect(pushDestegi(destek({ serviceWorker: false }))).toBe('yok')
    expect(pushDestegi(destek({ pushManager: false }))).toBe('yok')
    expect(pushDestegi(destek({ notification: false }))).toBe('yok')
  })
})

describe('vapidAyari', () => {
  const tam = { VAPID_PUBLIC_KEY: 'acik', VAPID_PRIVATE_KEY: 'ozel', VAPID_SUBJECT: 'mailto:bilgi@ornek.org' }

  it('üçü de doluysa ayar; boşluklar kırpılır', () => {
    expect(vapidAyari(tam)).toEqual({ publicKey: 'acik', privateKey: 'ozel', subject: 'mailto:bilgi@ornek.org' })
    expect(vapidAyari({ ...tam, VAPID_PUBLIC_KEY: ' acik ' })?.publicKey).toBe('acik')
    expect(vapidAyari({ ...tam, VAPID_SUBJECT: 'https://ornek.org' })?.subject).toBe('https://ornek.org')
  })

  it('biri eksikse veya iletişim adresi mailto:/https: değilse null', () => {
    expect(vapidAyari({ ...tam, VAPID_PUBLIC_KEY: '' })).toBeNull()
    expect(vapidAyari({ ...tam, VAPID_PRIVATE_KEY: undefined })).toBeNull()
    expect(vapidAyari({ ...tam, VAPID_SUBJECT: 'bilgi@ornek.org' })).toBeNull()
    expect(vapidAyari({ ...tam, VAPID_SUBJECT: 'http://ornek.org' })).toBeNull()
    expect(vapidAyari({})).toBeNull()
  })
})
