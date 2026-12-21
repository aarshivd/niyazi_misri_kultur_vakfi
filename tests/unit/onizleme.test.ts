import { describe, expect, it } from 'vitest'
import { dilliOnizlemeYolu, onizlemeAdresi, onizlemeYoluGecerliMi, onizlemeYolu, onizlemeYoluSemasi } from '@/lib/onizleme'

describe('onizlemeYolu (docs/12 adres tablosu)', () => {
  it('duyuru: kısa ad varsa ayrıntı sayfası, yoksa liste', () => {
    expect(onizlemeYolu('announcements', { slug: 'kis-donemi' })).toBe('/duyurular/kis-donemi')
    expect(onizlemeYolu('announcements', {})).toBe('/duyurular')
    expect(onizlemeYolu('announcements', { slug: '  ' })).toBe('/duyurular')
  })

  it('ders ve takvim notu', () => {
    expect(onizlemeYolu('lessons', { slug: 'iman-ve-ahlak' })).toBe('/programlar?ders=iman-ve-ahlak')
    expect(onizlemeYolu('lessons', {})).toBe('/programlar')
    expect(onizlemeYolu('calendar-notes', { slug: 'x' })).toBe('/programlar')
  })

  it('medrese ve kayıt programı', () => {
    expect(onizlemeYolu('madrasas', { slug: 'merkez' })).toBe('/medreseler?medrese=merkez')
    expect(onizlemeYolu('registration-programs', { key: 'kuran' })).toBe('/kayit-ve-iletisim?program=kuran#kayit')
    expect(onizlemeYolu('registration-programs', {})).toBe('/kayit-ve-iletisim#kayit')
  })

  it('iletişim noktası: bölge her zaman, program anahtarı yalnızca nesne gelirse', () => {
    expect(onizlemeYolu('contact-points', { programs: [{ key: 'lise' }], regions: ['darende'] })).toBe('/kayit-ve-iletisim?program=lise&bolge=darende#kayit')
    expect(onizlemeYolu('contact-points', { programs: [12], regions: ['darende'] })).toBe('/kayit-ve-iletisim?bolge=darende#kayit')
    expect(onizlemeYolu('contact-points', {})).toBe('/kayit-ve-iletisim#kayit')
  })

  it('eser, günün sözü, yönetim kurulu, tekil sayfalar', () => {
    expect(onizlemeYolu('works', { kind: 'baslangic' })).toBe('/risale-i-nur#baslangic')
    expect(onizlemeYolu('works', { kind: 'eser' })).toBe('/risale-i-nur#eserler')
    expect(onizlemeYolu('daily-quotes', { showInHero: true })).toBe('/')
    expect(onizlemeYolu('daily-quotes', { showInHero: false })).toBe('/#vecize')
    expect(onizlemeYolu('board-members', {})).toBe('/vakfimiz#yonetim')
    expect(onizlemeYolu('about-page', {})).toBe('/vakfimiz')
    expect(onizlemeYolu('risale-page', {})).toBe('/risale-i-nur')
    expect(onizlemeYolu('site-settings', {})).toBe('/')
    expect(onizlemeYolu('appearance', {})).toBe('/')
    expect(onizlemeYolu('admin-settings', {})).toBe('/kvkk')
  })

  it('sayfalar: kısa ad, yoksa ana sayfa', () => {
    expect(onizlemeYolu('pages', { slug: 'yaz-okulu' })).toBe('/yaz-okulu')
    expect(onizlemeYolu('pages', {})).toBe('/')
  })

  it('arayüz metni anahtarının ilk parçasına göre sayfa', () => {
    const yol = (key: string) => onizlemeYolu('ui-texts', { key })
    expect(yol('home.hero.title')).toBe('/')
    expect(yol('about.subnav.board')).toBe('/vakfimiz')
    expect(yol('risale.lead')).toBe('/risale-i-nur')
    for (const k of ['programs.x', 'lessonTypes.x', 'periods.x', 'days.short.mon']) expect(yol(k)).toBe('/programlar')
    for (const k of ['madrasas.x', 'map.x', 'districts.x']) expect(yol(k)).toBe('/medreseler')
    for (const k of ['announcements.x', 'categories.x']) expect(yol(k)).toBe('/duyurular')
    for (const k of ['registration.x', 'regions.x', 'whatsapp.x']) expect(yol(k)).toBe('/kayit-ve-iletisim')
    for (const k of ['nav.risale', 'footer.about', 'actions.call', 'brand.line1']) expect(yol(k)).toBe('/')
    expect(onizlemeYolu('ui-texts', { key: { tr: 'madrasas.title', en: 'madrasas.title' } })).toBe('/medreseler')
    expect(onizlemeYolu('ui-texts', {})).toBe('/')
  })

  it('kısa adı adres parçası olarak kodlar', () => {
    expect(onizlemeYolu('lessons', { slug: 'a b&c' })).toBe('/programlar?ders=a%20b%26c')
  })
})

describe('dilliOnizlemeYolu ve onizlemeAdresi', () => {
  it('dil önekini ekler; ana sayfa ve çapa doğru birleşir', () => {
    expect(dilliOnizlemeYolu('announcements', { slug: 'x' }, 'en')).toBe('/en/duyurular/x')
    expect(dilliOnizlemeYolu('site-settings', {}, 'ar')).toBe('/ar')
    expect(dilliOnizlemeYolu('daily-quotes', {}, 'ku')).toBe('/ku#vecize')
    expect(dilliOnizlemeYolu('madrasas', { slug: 'merkez' }, 'zza')).toBe('/zza/medreseler?medrese=merkez')
  })

  it('bilinmeyen veya boş dil Türkçeye düşer', () => {
    expect(dilliOnizlemeYolu('pages', { slug: 'a' }, 'de')).toBe('/tr/a')
    expect(dilliOnizlemeYolu('pages', { slug: 'a' }, undefined)).toBe('/tr/a')
  })

  it('önizleme adresi göreli ve kodlanmış yol taşır', () => {
    const adres = onizlemeAdresi({ hedef: 'madrasas', data: { slug: 'merkez' }, dil: 'tr' })
    expect(adres).toBe('/api/onizleme?yol=%2Ftr%2Fmedreseler%3Fmedrese%3Dmerkez')
    expect(adres.startsWith('/')).toBe(true)
    expect(adres).not.toMatch(/^https?:/)
    const yol = new URL(adres, 'http://x.test').searchParams.get('yol')
    expect(yol).toBe('/tr/medreseler?medrese=merkez')
    expect(onizlemeYoluGecerliMi(yol as string)).toBe(true)
  })

  it('eksik veri ve dil ile de geçerli bir yol üretir', () => {
    const yol = new URL(onizlemeAdresi({ hedef: 'announcements' }), 'http://x.test').searchParams.get('yol')
    expect(yol).toBe('/tr/duyurular')
  })
})

describe('onizlemeYoluGecerliMi (açık yönlendirme koruması)', () => {
  it('beş dilden biriyle başlayan kendi yollarını kabul eder', () => {
    for (const yol of ['/tr', '/en', '/ar', '/ku', '/zza', '/tr/duyurular/x', '/ar/medreseler?medrese=merkez', '/tr#vecize', '/en/kayit-ve-iletisim?program=kuran#kayit']) {
      expect(onizlemeYoluGecerliMi(yol), yol).toBe(true)
    }
  })

  it('başka alana götürebilecek her biçimi reddeder', () => {
    for (const yol of [
      '//evil.com',
      '//evil.com/tr',
      'https://evil.com',
      'http://evil.com/tr',
      'javascript:alert(1)',
      '/\\evil.com',
      '/tr/../admin',
      '/tr/%2e%2e/admin',
      '\\\\evil.com',
      '/%2f%2fevil.com',
      'tr/duyurular',
      '',
      '/',
      '/admin',
      '/api/onizleme',
      '/de/duyurular',
      '/tr\n/x',
      '/tr\u0000',
    ]) {
      expect(onizlemeYoluGecerliMi(yol), JSON.stringify(yol)).toBe(false)
    }
  })

  it('çok uzun yolu reddeder', () => {
    expect(onizlemeYoluGecerliMi(`/tr/${'a'.repeat(3000)}`)).toBe(false)
  })

  it('zod şeması aynı kuralı uygular', () => {
    expect(onizlemeYoluSemasi.safeParse('/tr/vakfimiz').success).toBe(true)
    expect(onizlemeYoluSemasi.safeParse('//evil.com').success).toBe(false)
    expect(onizlemeYoluSemasi.safeParse(undefined).success).toBe(false)
  })
})
