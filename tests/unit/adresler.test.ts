import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { adresDenetle, ayristir, kisaAdAyrilmisMi, otomatikYazi } from '@/lib/adresler'
import tr from '@/messages/tr.json'

const seviyeler = (adres: string, secenek = {}) => adresDenetle(adres, secenek).map((b) => `${b.seviye}:${b.kod}`)

describe('adresDenetle', () => {
  it('geçerli iç adresler sorunsuz', () => {
    for (const adres of [
      '/',
      '/programlar',
      '/programlar?tur=kuran',
      '/programlar?donem=donemlik',
      '/medreseler?medrese=darende',
      '/duyurular?kategori=etkinlik',
      '/kayit-ve-iletisim?program=kuran#kayit',
      '/vakfimiz#tarihce',
      '/risale-i-nur#eserler',
      '/#vecize',
    ]) {
      expect(seviyeler(adres), adres).toEqual([])
    }
  })

  it('boş adres denetlenmez; baş-son boşluk engeldir', () => {
    expect(seviyeler('')).toEqual([])
    expect(seviyeler(' /programlar')).toEqual(['engel:adres-bosluk'])
  })

  it('dış adres yalnızca izinli alanlarda kabul edilir', () => {
    expect(seviyeler('https://example.org/x')).toEqual(['engel:adres-dis'])
    expect(seviyeler('https://example.org/x', { disAdres: true })).toEqual([])
    expect(seviyeler('http://example.org')).toEqual(['engel:adres-bicim'])
    expect(seviyeler('javascript:alert(1)')).toEqual(['engel:adres-bicim'])
    expect(seviyeler('//example.org')).toEqual(['engel:adres-bicim'])
    expect(seviyeler('programlar')).toEqual(['engel:adres-bicim'])
  })

  it('boşluk veya Türkçe harf içeren adres engeldir', () => {
    expect(seviyeler('/programlar?tur=kur an')).toEqual(['engel:adres-karakter'])
    expect(seviyeler('/medreseler?medrese=şehir')).toEqual(['engel:adres-karakter'])
  })

  it('bilinmeyen sayfa engel, bilinmeyen parametre ve çapa uyarıdır', () => {
    expect(seviyeler('/yok/boyle/sayfa')).toEqual(['engel:adres-hedef-yok'])
    expect(seviyeler('/api')).toEqual(['engel:adres-hedef-yok'])
    expect(seviyeler('/programlar?baska=1')).toEqual(['uyari:adres-parametre'])
    expect(seviyeler('/programlar#yok')).toEqual(['uyari:adres-capa'])
    expect(seviyeler('/vakfimiz?x=1')).toEqual(['uyari:adres-parametre'])
  })

  it('duyuru ve Sayfalar hedefi yayında olmalı (küme verilmişse)', () => {
    const duyurular = new Set(['kuran-i-kerim-kis-donemi-kayitlari-basladi'])
    const sayfalar = new Set(['ornek-yaz-okulu'])
    expect(seviyeler('/duyurular/kuran-i-kerim-kis-donemi-kayitlari-basladi', { yayindakiDuyurular: duyurular })).toEqual([])
    expect(seviyeler('/duyurular/yok', { yayindakiDuyurular: duyurular })).toEqual(['engel:adres-hedef-yok'])
    expect(seviyeler('/ornek-yaz-okulu', { yayindakiSayfalar: sayfalar })).toEqual([])
    expect(seviyeler('/baska-sayfa', { yayindakiSayfalar: sayfalar })).toEqual(['engel:adres-hedef-yok'])
    // küme verilmediyse hedef denetlenmez
    expect(seviyeler('/baska-sayfa')).toEqual([])
  })

  it('gizli ana sayfa bölümünün çapası engeldir', () => {
    const gorunur = new Set(['risale', 'kayit', 'dersler', 'hizmetler', 'medreseler', 'vecize'])
    expect(seviyeler('/#akis', { gorunurBolumler: gorunur })).toEqual(['engel:adres-gizli-bolum'])
    expect(seviyeler('/#vakitler', { gorunurBolumler: gorunur })).toEqual([])
    expect(seviyeler('/#film', { gorunurBolumler: new Set(['risale']) })).toEqual(['engel:adres-gizli-bolum'])
  })
})

describe('ayristir', () => {
  it('yol, sorgu ve çapayı ayırır', () => {
    const a = ayristir('/programlar/?tur=kuran&gun=pzt#liste')
    expect(a?.yol).toBe('/programlar')
    expect(a?.sorgu.get('tur')).toBe('kuran')
    expect(a?.capa).toBe('liste')
    expect(ayristir('programlar')).toBeNull()
  })
})

describe('kisaAdAyrilmisMi', () => {
  it('ayrılmış adlar, dil kodları ve _ ~ . içerenler', () => {
    for (const ad of ['admin', 'api', 'kvkk', 'tr', 'zza', 'a_b', 'a~b', 'a.b']) expect(kisaAdAyrilmisMi(ad), ad).toBe(true)
    expect(kisaAdAyrilmisMi('yaz-okulu')).toBe(false)
  })
})

describe('otomatikYazi', () => {
  it('bilinen adresler arayüz metni anahtarına eşlenir ve anahtarlar tr.json\'da vardır', () => {
    const beklenen: Record<string, string> = {
      '/vakfimiz#tarihce': 'footer.historyAims',
      '/vakfimiz#neler': 'footer.services',
      '/vakfimiz#yonetim': 'footer.board',
      '/risale-i-nur': 'nav.risale',
      '/duyurular': 'nav.announcements',
      '/programlar': 'footer.schedule',
      '/programlar?tur=kuran': 'footer.quran',
      '/programlar?tur=genclik': 'footer.youth',
      '/medreseler': 'nav.madrasas',
      '/kayit-ve-iletisim': 'nav.registration',
      '/kvkk': 'footer.kvkk',
      '/cerez-politikasi': 'footer.cookies',
      '/kunye': 'footer.imprint',
    }
    for (const [adres, anahtar] of Object.entries(beklenen)) {
      expect(otomatikYazi(adres), adres).toEqual({ tur: 'mesaj', anahtar })
      const [grup, ad] = anahtar.split('.') as [string, string]
      expect((tr as unknown as Record<string, Record<string, string>>)[grup]?.[ad], anahtar).toBeTruthy()
    }
  })

  it('Sayfalar kaydına giden adres sayfa başlığını kullanır', () => {
    expect(otomatikYazi('/ornek-yaz-okulu')).toEqual({ tur: 'sayfa', slug: 'ornek-yaz-okulu' })
    expect(otomatikYazi('/admin')).toBeNull()
    expect(otomatikYazi('dış')).toBeNull()
  })
})

describe('seed adresleri', () => {
  function adresleriTopla(deger: unknown, kayit: string[]): void {
    if (Array.isArray(deger)) deger.forEach((d) => adresleriTopla(d, kayit))
    else if (deger && typeof deger === 'object') {
      for (const [k, v] of Object.entries(deger as Record<string, unknown>)) {
        if ((k === 'href' || k === 'link') && typeof v === 'string') kayit.push(v)
        else adresleriTopla(v, kayit)
      }
    }
  }

  it('seed\'deki her iç adres adresler.ts\'ten geçer', () => {
    const adresler: string[] = []
    for (const dosya of readdirSync('seed').filter((d) => d.endsWith('.json'))) {
      adresleriTopla(JSON.parse(readFileSync(`seed/${dosya}`, 'utf8')), adresler)
    }
    expect(adresler.length).toBeGreaterThan(10)
    for (const adres of adresler) {
      if (adres.startsWith('https://')) continue
      expect(adresDenetle(adres), adres).toEqual([])
    }
  })
})
