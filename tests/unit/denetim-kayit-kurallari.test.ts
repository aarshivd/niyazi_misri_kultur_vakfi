import { describe, expect, it } from 'vitest'
import { kayitKurallari } from '@/lib/denetim/kurallar'
import { mesajSablonuHatalari } from '@/lib/denetim/kurallar/icerik'
import type { Belge, KuralBaglami } from '@/lib/denetim/tipler'

// 27 Ekim 2026 Salı 16.28 (İstanbul) — tasarımın çizildiği an.
const SIMDI = '2026-10-27T13:28:00.000Z'
const baglam = (yayindaki: Belge | null = null): KuralBaglami => ({ dil: 'tr', simdi: SIMDI, yayindaki })
const calistir = (kayit: string, veri: Belge, yayindaki: Belge | null = null) => (kayitKurallari[kayit]?.(veri, baglam(yayindaki)) ?? []).map((b) => `${b.seviye}:${b.kod}`)

describe('kayıt tablosu', () => {
  it('taslaklı 11 koleksiyon ve 5 tekil kayıt için kural var', () => {
    expect(Object.keys(kayitKurallari).sort()).toEqual(
      [
        'about-page',
        'admin-settings',
        'announcements',
        'appearance',
        'board-members',
        'calendar-notes',
        'contact-points',
        'daily-quotes',
        'lessons',
        'madrasas',
        'pages',
        'registration-programs',
        'risale-page',
        'site-settings',
        'ui-texts',
        'works',
      ].sort(),
    )
  })
})

describe('duyurular', () => {
  it('her zaman son dört bilgisi; sabitlenmişse sabitleme bilgisi', () => {
    expect(calistir('announcements', { title: 'x' })).toEqual(['bilgi:son-dort'])
    expect(calistir('announcements', { title: 'x', pinned: true })).toEqual(['bilgi:son-dort', 'bilgi:sabitli'])
  })

  it('kısa ad yayındakinden farklıysa adres değişiyor bilgisi', () => {
    expect(calistir('announcements', { slug: 'yeni-ad' }, { slug: 'eski-ad' })).toContain('bilgi:adres-degisiyor')
    expect(calistir('announcements', { slug: 'ayni' }, { slug: 'ayni' })).not.toContain('bilgi:adres-degisiyor')
    // hiç yayınlanmamış kayıtta adres değişmiyor
    expect(calistir('announcements', { slug: 'ilk' })).not.toContain('bilgi:adres-degisiyor')
  })

  it('özet kutusundaki geçmiş son başvuru uyarıdır', () => {
    expect(calistir('announcements', { summary: { deadline: '2026-10-01T10:00:00.000Z' } })).toContain('uyari:son-basvuru-gecmis')
    expect(calistir('announcements', { summary: { deadline: '2026-11-15T10:00:00.000Z' } })).not.toContain('uyari:son-basvuru-gecmis')
  })
})

describe('dersler', () => {
  it('dönemlik derste bitiş tarihi başlangıçtan önce olamaz', () => {
    expect(calistir('lessons', { period: 'donemlik', startDate: '2026-11-10T12:00:00.000Z', endDate: '2026-11-01T12:00:00.000Z' })).toContain('engel:bitis-baslangictan-once')
    expect(calistir('lessons', { period: 'donemlik', startDate: '2026-11-01T12:00:00.000Z', endDate: '2026-11-10T12:00:00.000Z' })).toEqual([])
    // haftalık derste tarih alanları dikkate alınmaz
    expect(calistir('lessons', { period: 'haftalik', startDate: '2026-11-10T12:00:00.000Z', endDate: '2026-11-01T12:00:00.000Z' })).toEqual([])
  })

  it('taşınan istisnada yeni tarih zorunlu, iptalde değil', () => {
    expect(calistir('lessons', { exceptions: [{ status: 'moved' }] })).toEqual(['engel:tasinan-yeni-tarih'])
    expect(calistir('lessons', { exceptions: [{ status: 'moved', newDate: '2026-10-30T12:00:00.000Z' }] })).toEqual([])
    expect(calistir('lessons', { exceptions: [{ status: 'cancelled' }] })).toEqual([])
  })
})

describe('takvim notları', () => {
  it('geçmiş gün uyarı, bugün ve sonrası temiz', () => {
    expect(calistir('calendar-notes', { date: '2026-10-20T12:00:00.000Z' })).toEqual(['uyari:tarih-gecmis'])
    expect(calistir('calendar-notes', { date: '2026-10-27T12:00:00.000Z' })).toEqual([])
    expect(calistir('calendar-notes', { date: '2026-11-02T12:00:00.000Z' })).toEqual([])
  })

  it('seed biçimi: İstanbul gece yarısı olarak saklanan gün bir önceki UTC gününe düşse de doğru günde sayılır', () => {
    // 28 Ekim İstanbul gece yarısı = 27 Ekim 21:00 UTC
    expect(calistir('calendar-notes', { date: '2026-10-27T21:00:00.000Z' })).toEqual([])
  })
})

describe('kayıt programları', () => {
  it('kapalı programda kural yok', () => {
    expect(calistir('registration-programs', { status: 'closed' })).toEqual([])
  })

  it('açık programda son başvuru tarihi ve varsayılan iletişim noktası zorunlu', () => {
    expect(calistir('registration-programs', { status: 'open' })).toEqual(['engel:acik-program-tarihsiz', 'engel:acik-program-iletisimsiz'])
    expect(calistir('registration-programs', { status: 'open', deadline: '2026-11-15T20:59:00.000Z', defaultContact: 4 })).toEqual([])
  })

  it('geçmiş son başvuru tarihi uyarıdır', () => {
    expect(calistir('registration-programs', { status: 'open', deadline: '2026-10-20T20:59:00.000Z', defaultContact: 4 })).toEqual(['uyari:son-basvuru-gecmis'])
  })
})

describe('iletişim noktaları', () => {
  it('hazır mesajda yalnızca {program} ve {bolge}', () => {
    expect(calistir('contact-points', { messageTemplate: 'Merhaba, {program} için {bolge} bölgesinden yazıyorum.' })).toEqual([])
    expect(calistir('contact-points', { messageTemplate: 'Merhaba {ad}' })).toEqual(['engel:mesaj-sablonu'])
    expect(calistir('contact-points', {})).toEqual([])
  })

  it('mesajSablonuHatalari kapanmamış parantezi yakalar', () => {
    expect(mesajSablonuHatalari('{program')).toHaveLength(1)
    expect(mesajSablonuHatalari('{program} {bolge}')).toEqual([])
  })
})

describe('günün sözleri', () => {
  it('ayet ve hadiste Arapça metin zorunlu, vecizede değil', () => {
    expect(calistir('daily-quotes', { kind: 'ayet' })).toEqual(['engel:arapca-metin-yok'])
    expect(calistir('daily-quotes', { kind: 'hadis', arabicText: '  ' })).toEqual(['engel:arapca-metin-yok'])
    expect(calistir('daily-quotes', { kind: 'hadis', arabicText: 'نص' })).toEqual([])
    expect(calistir('daily-quotes', { kind: 'vecize' })).toEqual([])
  })
})

describe('sayfalar', () => {
  it('ilk blok başlık olmalı; kısa ad değişince bilgi', () => {
    expect(calistir('pages', { layout: [{ blockType: 'richText' }] })).toContain('engel:ilk-blok-baslik')
    expect(calistir('pages', { layout: [{ blockType: 'pageHero' }, { blockType: 'richText' }] })).toEqual([])
    expect(calistir('pages', { slug: 'yeni', layout: [{ blockType: 'pageHero' }] }, { slug: 'eski' })).toEqual(['bilgi:adres-degisiyor'])
  })
})

describe('site ayarları', () => {
  it('açık üst şeridin geçmiş bitiş tarihi uyarıdır; kapalı şeritte yok', () => {
    expect(calistir('site-settings', { topStrip: { active: true, endDate: '2026-10-01T12:00:00.000Z' } })).toEqual(['uyari:serit-suresi-gecti'])
    expect(calistir('site-settings', { topStrip: { active: false, endDate: '2026-10-01T12:00:00.000Z' } })).toEqual([])
    expect(calistir('site-settings', { topStrip: { active: true, endDate: '2026-12-01T12:00:00.000Z' } })).toEqual([])
  })
})

describe('Vakfımız ve Risale-i Nur sayfaları', () => {
  const adet = (n: number) => Array.from({ length: n }, () => ({}))

  it('hizmetler üçlü satırlarda: 3 ve 6 temiz, 4 ve 5 uyarı', () => {
    for (const n of [3, 6]) expect(calistir('about-page', { services: adet(n) })).toEqual([])
    for (const n of [4, 5]) expect(calistir('about-page', { services: adet(n) })).toEqual(['uyari:izgara-bosluk'])
  })

  it('Risale-i Nur konuları üçlü satırlarda', () => {
    expect(calistir('risale-page', { topics: adet(3) })).toEqual([])
    expect(calistir('risale-page', { topics: adet(5) })).toEqual(['uyari:izgara-bosluk'])
  })
})

describe('Görünüm ve düzen', () => {
  it('kapatılamaz bölüm gizlenemez; ilk görünür bölüm koyu olmalı', () => {
    const bolumler = (...satirlar: [string, boolean][]) => ({ homeSections: satirlar.map(([section, visible]) => ({ section, visible })) })
    const tam = [
      ['risale', true],
      ['kayit', true],
      ['dersler', true],
      ['hizmetler', true],
      ['medreseler', true],
      ['akis', true],
      ['vecize', true],
    ] as [string, boolean][]
    expect(calistir('appearance', bolumler(...tam))).toEqual([])
    expect(calistir('appearance', bolumler(...tam.map(([s, v]) => [s, s === 'kayit' ? false : v] as [string, boolean])))).toContain('engel:bolum-kapatilamaz')
    // kayıt (açık zemin) ilk sıraya alınırsa ana gösterimden sonraki ilk bölüm açık
    expect(calistir('appearance', bolumler(['kayit', true], ...tam.filter(([s]) => s !== 'kayit')))).toContain('engel:ilk-bolum-acik')
  })
})

describe('kural olmayan kayıtlar boş döner', () => {
  it('eserler, yönetim kurulu, arayüz metinleri ve diller/yasal metinler', () => {
    for (const k of ['works', 'board-members', 'ui-texts', 'admin-settings']) expect(calistir(k, { title: 'x' })).toEqual([])
  })
})
