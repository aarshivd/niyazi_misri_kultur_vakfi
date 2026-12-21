// İç adres kuralları (docs/12 → "Biçim ve tutarlılık"). Üst şerit bağlantısı, Vakfımız hizmet bağlantıları, alt bilgi bağlantıları,
// blok düğmeleri ve zengin metin bağlantıları buradan denetlenir. Adres dil öneki olmadan yazılır (`/programlar?tur=kuran`).
// Saf modül: hedefin var olup olmadığı dışarıdan verilen kümelerle sorulur (veri okuması çağıranda).
import type { Bulgu } from './denetim/tipler'

export const SABIT_SAYFALAR = [
  '/',
  '/vakfimiz',
  '/risale-i-nur',
  '/programlar',
  '/medreseler',
  '/duyurular',
  '/kayit-ve-iletisim',
  '/kvkk',
  '/cerez-politikasi',
  '/kunye',
] as const

// Sayfalar koleksiyonunda kullanılamayan kısa adlar (docs/12 → "Yeni sayfalar ve bloklar"); dil kodları da eklenir.
export const AYRILMIS_KISA_ADLAR = [
  'vakfimiz',
  'risale-i-nur',
  'programlar',
  'medreseler',
  'duyurular',
  'kayit-ve-iletisim',
  'kvkk',
  'cerez-politikasi',
  'kunye',
  'admin',
  'api',
  'simge',
  'panel',
  // Geliştirmede açık bileşen örnek sayfası (statik rota adresi tutar; bu adla panel sayfası hiç açılmazdı).
  'bilesenler',
  'tr',
  'en',
  'ar',
  'ku',
  'zza',
] as const

export function kisaAdAyrilmisMi(ad: string): boolean {
  return (
    (AYRILMIS_KISA_ADLAR as readonly string[]).includes(ad) || /[_~.]/.test(ad)
  )
}

// Sayfa başına tanınan sorgu parametreleri.
export const TANINAN_PARAMETRELER: Record<string, readonly string[]> = {
  '/programlar': ['donem', 'tur', 'ilce', 'gorunum', 'gun', 'ders'],
  '/medreseler': ['ilce', 'medrese', 'yakin'],
  '/duyurular': ['kategori', 'ay'],
  '/kayit-ve-iletisim': ['program', 'bolge'],
}

// Sayfa başına tanınan çapalar.
export const TANINAN_CAPALAR: Record<string, readonly string[]> = {
  '/': ['risale', 'kayit', 'dersler', 'hizmetler', 'film', 'medreseler', 'akis', 'vecize', 'vakitler'],
  '/vakfimiz': ['tarihce', 'amac', 'neler', 'yonetim'],
  '/risale-i-nur': ['nedir', 'icerik', 'bediuzzaman', 'tarihce', 'eserler', 'baslangic', 'dersler'],
  '/kayit-ve-iletisim': ['kayit', 'iletisim', 'sss'],
}

// Ana sayfa çapası → o çapayı taşıyan bölüm (`appearance.homeSections.section`). Gizli bölümün çapası engeldir.
export const ANA_SAYFA_CAPA_BOLUMU: Record<string, string> = {
  risale: 'risale',
  kayit: 'kayit',
  dersler: 'dersler',
  hizmetler: 'hizmetler',
  film: 'hizmetler',
  medreseler: 'medreseler',
  akis: 'akis',
  vecize: 'vecize',
  vakitler: 'vecize',
}

export type AdresSecenekleri = {
  // `https://` dış adres bu alanda kabul edilir mi? (yalnızca sosyal medya, WhatsApp kanalı, tanıtım filmi)
  disAdres?: boolean
  // Yayındaki duyuruların ve Sayfalar kayıtlarının kısa adları; verilmezse hedef varlığı denetlenmez.
  yayindakiDuyurular?: ReadonlySet<string>
  yayindakiSayfalar?: ReadonlySet<string>
  // Yayındaki kayıtların ESKİ kısa adları (`previousSlugs`): eski adres yönlendirmeyle çalıştığından engel değil uyarıdır (docs/12 → "Adres değişince eski bağlantılar çalışır").
  eskiDuyurular?: ReadonlySet<string>
  eskiSayfalar?: ReadonlySet<string>
  // Ana sayfada görünür bölümler; verilmezse gizli bölüm denetimi yapılmaz.
  gorunurBolumler?: ReadonlySet<string>
}

export type AyrisanAdres = { yol: string; sorgu: URLSearchParams; capa: string }

// Lexical bağlantı alanının kabul ettiği karakterler (ASCII yol; boşluk ve Türkçe harf olmaz).
const GECERLI_KARAKTERLER = /^[A-Za-z0-9\-._~!$&'()*+,;=:@%/?#]*$/

export function ayristir(adres: string): AyrisanAdres | null {
  if (!adres.startsWith('/') || adres.startsWith('//')) return null
  const capaIndeksi = adres.indexOf('#')
  const capa = capaIndeksi >= 0 ? adres.slice(capaIndeksi + 1) : ''
  const oncesi = capaIndeksi >= 0 ? adres.slice(0, capaIndeksi) : adres
  const sorguIndeksi = oncesi.indexOf('?')
  const yol = sorguIndeksi >= 0 ? oncesi.slice(0, sorguIndeksi) : oncesi
  const sorgu = new URLSearchParams(sorguIndeksi >= 0 ? oncesi.slice(sorguIndeksi + 1) : '')
  const sade = yol.length > 1 ? yol.replace(/\/+$/, '') : yol
  return { yol: sade || '/', sorgu, capa }
}

// Adresi denetler; boş dizi = sorun yok. `engel` kaydı yayınlatmaz, `uyari` onay ister (docs/12 → "Üç seviye").
export function adresDenetle(adres: string, secenekler: AdresSecenekleri = {}, alan?: string): Bulgu[] {
  const bulgu = (seviye: Bulgu['seviye'], kod: string, mesaj: string, oneri?: string): Bulgu => ({
    seviye,
    kod,
    mesaj,
    ...(oneri ? { oneri } : {}),
    ...(alan ? { alan } : {}),
  })
  const temiz = adres.trim()
  if (temiz === '') return []
  if (temiz !== adres) return [bulgu('engel', 'adres-bosluk', 'Adresin başında veya sonunda boşluk var.', 'Boşlukları silin.')]

  if (/^https:\/\//i.test(adres)) {
    if (secenekler.disAdres) return GECERLI_KARAKTERLER.test(adres) ? [] : [bulgu('engel', 'adres-karakter', 'Adreste geçersiz karakter var.')]
    return [
      bulgu(
        'engel',
        'adres-dis',
        'Bu alana dış adres yazılamaz.',
        'Sitenin kendi sayfalarından birini yazın (ör. /programlar).',
      ),
    ]
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(adres) || adres.startsWith('//')) {
    return [bulgu('engel', 'adres-bicim', 'Adres "/" ile başlayan bir site adresi olmalı.', 'Örnek: /programlar?tur=kuran')]
  }
  if (!adres.startsWith('/')) {
    return [bulgu('engel', 'adres-bicim', 'Adres "/" ile başlamalı.', 'Örnek: /programlar?tur=kuran')]
  }
  if (!GECERLI_KARAKTERLER.test(adres)) {
    return [bulgu('engel', 'adres-karakter', 'Adreste boşluk veya Türkçe harf gibi geçersiz karakter var.', 'Sayfanın kısa adını kullanın.')]
  }

  const ayrik = ayristir(adres)
  if (!ayrik) return [bulgu('engel', 'adres-bicim', 'Adres okunamadı.')]
  const sonuc: Bulgu[] = []
  const parcalar = ayrik.yol.split('/').filter(Boolean)
  let sayfaYolu = ayrik.yol

  if (parcalar.length === 0) {
    sayfaYolu = '/'
  } else if ((SABIT_SAYFALAR as readonly string[]).includes(ayrik.yol)) {
    sayfaYolu = ayrik.yol
  } else if (parcalar.length === 2 && parcalar[0] === 'duyurular') {
    const slug = parcalar[1] ?? ''
    if (secenekler.yayindakiDuyurular && !secenekler.yayindakiDuyurular.has(slug)) {
      if (secenekler.eskiDuyurular?.has(slug)) {
        sonuc.push(bulgu('uyari', 'adres-eski', 'Bu duyurunun adresi değişmiş; eski adres yönlendirmeyle çalışıyor.', 'Bağlantıya duyurunun yeni adresini yazın.'))
      } else {
        sonuc.push(bulgu('engel', 'adres-hedef-yok', 'Bu duyuru yayında değil veya bulunamadı.', 'Yayındaki bir duyurunun kısa adını yazın.'))
      }
    }
    sayfaYolu = ''
  } else if (parcalar.length === 1) {
    const slug = parcalar[0] ?? ''
    if (kisaAdAyrilmisMi(slug)) {
      sonuc.push(bulgu('engel', 'adres-hedef-yok', 'Bu adreste bir sayfa bulunamadı.', 'Sitedeki sayfalardan birini yazın.'))
    } else if (secenekler.yayindakiSayfalar && !secenekler.yayindakiSayfalar.has(slug)) {
      if (secenekler.eskiSayfalar?.has(slug)) {
        sonuc.push(bulgu('uyari', 'adres-eski', 'Bu sayfanın adresi değişmiş; eski adres yönlendirmeyle çalışıyor.', 'Bağlantıya sayfanın yeni adresini yazın.'))
      } else {
        sonuc.push(bulgu('engel', 'adres-hedef-yok', 'Bu sayfa yayında değil veya bulunamadı.', 'Yayındaki bir sayfanın kısa adını yazın.'))
      }
    }
    sayfaYolu = ''
  } else {
    sonuc.push(bulgu('engel', 'adres-hedef-yok', 'Bu adreste bir sayfa bulunamadı.', 'Sitedeki sayfalardan birini yazın.'))
    sayfaYolu = ''
  }

  const taninan = TANINAN_PARAMETRELER[sayfaYolu]
  for (const anahtar of new Set(ayrik.sorgu.keys())) {
    if (!taninan?.includes(anahtar)) {
      sonuc.push(
        bulgu('uyari', 'adres-parametre', `"${anahtar}" parametresi bu sayfada tanınmıyor; sayfa onu yok sayar.`, 'Parametreyi silin veya doğru yazın.'),
      )
    }
  }

  if (ayrik.capa) {
    const capalar = TANINAN_CAPALAR[sayfaYolu]
    if (!capalar?.includes(ayrik.capa)) {
      sonuc.push(bulgu('uyari', 'adres-capa', `"#${ayrik.capa}" bölümü bu sayfada bulunamadı; bağlantı sayfanın başına gider.`, 'Çapayı silin veya doğru yazın.'))
    } else if (sayfaYolu === '/' && secenekler.gorunurBolumler) {
      const bolum = ANA_SAYFA_CAPA_BOLUMU[ayrik.capa]
      if (bolum && !secenekler.gorunurBolumler.has(bolum)) {
        sonuc.push(
          bulgu(
            'engel',
            'adres-gizli-bolum',
            `"#${ayrik.capa}" bölümü ana sayfada gizli; bağlantı çalışmaz.`,
            'Önce Görünüm ve düzen\'den bölümü açın veya başka bir hedef seçin.',
          ),
        )
      }
    }
  }
  return sonuc
}

export type OtomatikYazi = { tur: 'mesaj'; anahtar: string } | { tur: 'sayfa'; slug: string }

// Alt bilgi bağlantısının yazısı boşsa adresten otomatik gelir (docs/12 → "Alt bilgi bağlantıları"):
// bilinen site adreslerinde arayüz metni anahtarı, Sayfalar kaydında sayfanın başlığı. Bilinmeyen adres için null.
export function otomatikYazi(adres: string): OtomatikYazi | null {
  const ayrik = ayristir(adres)
  if (!ayrik) return null
  const { yol, sorgu, capa } = ayrik
  if (yol === '/') return { tur: 'mesaj', anahtar: 'nav.home' }
  if (yol === '/vakfimiz') {
    if (capa === 'tarihce' || capa === 'amac') return { tur: 'mesaj', anahtar: 'footer.historyAims' }
    if (capa === 'neler') return { tur: 'mesaj', anahtar: 'footer.services' }
    if (capa === 'yonetim') return { tur: 'mesaj', anahtar: 'footer.board' }
    return { tur: 'mesaj', anahtar: 'nav.about' }
  }
  if (yol === '/risale-i-nur') return { tur: 'mesaj', anahtar: 'nav.risale' }
  if (yol === '/programlar') {
    const tur = sorgu.get('tur')
    if (tur === 'kuran') return { tur: 'mesaj', anahtar: 'footer.quran' }
    if (tur === 'genclik') return { tur: 'mesaj', anahtar: 'footer.youth' }
    return { tur: 'mesaj', anahtar: 'footer.schedule' }
  }
  if (yol === '/medreseler') return { tur: 'mesaj', anahtar: 'nav.madrasas' }
  if (yol === '/duyurular') return { tur: 'mesaj', anahtar: 'nav.announcements' }
  if (yol === '/kayit-ve-iletisim') return { tur: 'mesaj', anahtar: 'nav.registration' }
  if (yol === '/kvkk') return { tur: 'mesaj', anahtar: 'footer.kvkk' }
  if (yol === '/cerez-politikasi') return { tur: 'mesaj', anahtar: 'footer.cookies' }
  if (yol === '/kunye') return { tur: 'mesaj', anahtar: 'footer.imprint' }
  const parcalar = yol.split('/').filter(Boolean)
  if (parcalar.length === 1 && parcalar[0] && !kisaAdAyrilmisMi(parcalar[0])) {
    return { tur: 'sayfa', slug: parcalar[0] }
  }
  return null
}
