import { NextIntlClientProvider } from 'next-intl'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Dil } from '@/lib/diller'
import { METIN_SINIRLARI } from '@/lib/icerik-sinirlari'
import { KAYIT_BOLGELERI } from '@/lib/ilceler'
import { KayitGovdesi, type KayitSeciciVerisi } from '@/sections/kayit/KayitSecici'
import type { KayitProgramiVerisi, KayitSorumlusuVerisi } from '@/sections/kayit/kayit-verisi'
import ar from '../../src/messages/ar.json'
import tr from '../../src/messages/tr.json'

// docs/04-sayfalar/07 · Kayıt ve İletişim: seçilen program + bölgeye göre sorumlu kartı, hazır mesaj ve bağlantılar. Sunucu çıktısı üzerinden
// (renderToStaticMarkup); adres yazımı ve etkileşim uçtan uca testtedir (tests/e2e/kayit.spec.ts).
const AN = '2026-10-27T16:28:00+03:00'
const metin = (text: string, lang = 'tr') => ({ text, lang })
// renderToStaticMarkup tırnak, kesme ve & işaretlerini kaçırır
const esc = (m: string) => m.replace(/&/g, '&amp;').replace(/'/g, '&#x27;').replace(/"/g, '&quot;')

const PROGRAMLAR: KayitProgramiVerisi[] = [
  { key: 'kuran', title: metin("Kur'an-ı Kerim Eğitimi"), status: 'open', statusText: metin('Kayıtlar açık'), statusTone: 'ok', deadline: '2026-11-15T23:59:00+03:00', showHousingItem: false, showParentItem: false, registrationNote: metin('Kuran notu.') },
  { key: 'universite', title: metin('Üniversite Öğrenci Programı'), status: 'open', statusText: metin('Başvurular açık'), statusTone: 'ok', deadline: '2026-11-30T23:59:00+03:00', showHousingItem: true, showParentItem: false, registrationNote: metin('Barınma ihtiyacınızı kayıt görüşmesinde belirtebilirsiniz.') },
  { key: 'lise', title: metin('Lise Gençlik Programı'), status: 'open', statusText: metin('Veli onayıyla'), statusTone: 'warm', deadline: '2026-11-22T23:59:00+03:00', showHousingItem: false, showParentItem: true, registrationNote: null },
]

function sorumlu(program: string, bolgeler: string[], ek: Partial<KayitSorumlusuVerisi> = {}): KayitSorumlusuVerisi {
  return {
    programs: [program],
    regions: bolgeler,
    role: metin(`${program} sorumlusu`),
    personName: 'Ayşe Demir',
    areaText: metin('Bölge metni'),
    hours: metin('Hafta içi 18.00–20.00'),
    messageTemplate: null,
    phone: '0 (532) 111 22 33',
    whatsapp: '+905321112233',
    ...ek,
  }
}

const GENEL = { phone: '+905329998877', whatsapp: '+905329998877' }
const SORUMLULAR = PROGRAMLAR.flatMap((p) => [
  sorumlu(p.key, ['merkez'], { role: metin(`${p.key} merkez`), whatsapp: '+905321110000' }),
  sorumlu(p.key, ['darende', 'akcadag', 'dogansehir', 'hekimhan', 'diger'], { role: metin(`${p.key} ilçe`) }),
])

function ciz(secim: { program: string | null; bolge: (typeof KAYIT_BOLGELERI)[number]['value'] }, ek: Partial<KayitSeciciVerisi> = {}, locale: Dil = 'tr') {
  const veri: KayitSeciciVerisi = { programlar: PROGRAMLAR, sorumlular: SORUMLULAR, genelHat: GENEL, anISO: AN, ...ek }
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={locale === 'ar' ? ar : tr}>
      <KayitGovdesi veri={veri} secim={secim} />
    </NextIntlClientProvider>,
  )
}

const waLinkleri = (m: string) => [...m.matchAll(/href="(https:\/\/wa\.me\/[^"]+)"/g)].map((x) => x[1]!.replaceAll('&amp;', '&').replaceAll('&#x27;', "'"))

describe('Kayıt ve İletişim · sorumlu kartı', () => {
  it.each(PROGRAMLAR.flatMap((p) => KAYIT_BOLGELERI.map((b) => [p, b.value] as const)))('%s × %s: doğru sorumlu, hazır mesaj ve bağlantılar', (p, b) => {
    const m = ciz({ program: p.key, bolge: b })
    const merkez = b === 'merkez'
    expect(m).toContain(esc(merkez ? `${p.key} merkez` : `${p.key} ilçe`))
    const mesaj = `Merhaba, ${p.title.text} için kayıt olmak istiyorum. Bölgem: ${tr.regions[b]}.`
    expect(m).toContain(esc(mesaj))
    expect(waLinkleri(m)).toEqual([`https://wa.me/${merkez ? '905321110000' : '905321112233'}?text=${encodeURIComponent(mesaj)}`])
    expect(m).toContain('href="tel:+905321112233"')
  })

  it('ad ve görev ayrı satırlarda; ad yoksa başlık görev adıdır', () => {
    const adli = ciz({ program: 'kuran', bolge: 'merkez' })
    expect(adli).toContain('Ayşe Demir')
    expect(adli).toContain('kuran merkez')
    const adsiz = ciz({ program: 'kuran', bolge: 'merkez' }, { sorumlular: [sorumlu('kuran', ['merkez'], { personName: '', role: metin('Kayıt sorumlusu') })] })
    expect(adsiz).toContain('Kayıt sorumlusu')
    expect(adsiz).not.toContain('Ayşe Demir')
    expect(adsiz).not.toContain('undefined')
  })

  it('yayın onayı olmayan kişi (ad ve numara boş): görev adı kalır, numaralar genel hattan gelir', () => {
    const m = ciz({ program: 'lise', bolge: 'merkez' }, { sorumlular: [sorumlu('lise', ['merkez'], { personName: '', phone: '', whatsapp: '' })] })
    expect(m).toContain('lise sorumlusu')
    expect(waLinkleri(m)[0]).toMatch(/^https:\/\/wa\.me\/905329998877\?text=/)
    expect(m).toContain('href="tel:+905329998877"')
  })

  it('eşleşen sorumlu yoksa genel hat kartı; alt not her zaman görünür', () => {
    const m = ciz({ program: 'kuran', bolge: 'merkez' }, { sorumlular: [] })
    expect(m).toContain(tr.registration.hqTitle)
    expect(waLinkleri(m)[0]).toMatch(/^https:\/\/wa\.me\/905329998877\?text=/)
    expect(m).toContain(esc(tr.registration.fallback))
    expect(ciz({ program: 'kuran', bolge: 'merkez' })).toContain(esc(tr.registration.fallback))
  })

  it('birden çok eşleşen sorumlu alt alta çizilir', () => {
    const iki = [sorumlu('kuran', ['merkez'], { role: metin('Birinci') }), sorumlu('kuran', ['merkez'], { role: metin('İkinci') })]
    const m = ciz({ program: 'kuran', bolge: 'merkez' }, { sorumlular: iki })
    expect(m.indexOf('Birinci')).toBeGreaterThan(-1)
    expect(m.indexOf('İkinci')).toBeGreaterThan(m.indexOf('Birinci'))
    expect((m.match(/<article/g) ?? []).length).toBe(2)
  })

  it('iletişim noktasının şablonu kullanılır; yer tutucular program ve bölge adıyla dolar', () => {
    const m = ciz({ program: 'kuran', bolge: 'darende' }, { sorumlular: [sorumlu('kuran', ['darende'], { messageTemplate: metin('Selam, {program} / {bolge}') })] })
    expect(m).toContain(esc("Selam, Kur'an-ı Kerim Eğitimi / Darende"))
  })

  it('Türkçeye düşen şablon Arapça sayfada kullanılmaz: mesaj sayfa dilinde', () => {
    const m = ciz({ program: 'kuran', bolge: 'darende' }, { sorumlular: [sorumlu('kuran', ['darende'], { messageTemplate: metin('Merhaba {program}') })] }, 'ar')
    expect(m).not.toContain('Merhaba {program}')
    expect(m).not.toContain('Merhaba Kur')
    expect(m).toContain(esc(ar.whatsapp.register.replace('{program}', "Kur'an-ı Kerim Eğitimi").replace('{bolge}', ar.regions.darende)))
  })

  it('yer tutucu numara bağlantısız ama görünür; boş numara düğmeyi gizler', () => {
    const yerTutucu = ciz({ program: 'kuran', bolge: 'merkez' }, { sorumlular: [sorumlu('kuran', ['merkez'], { phone: '[Telefon]', whatsapp: '[WhatsApp]' })] })
    expect(yerTutucu).toContain(esc(tr.registration.writeWhatsapp))
    expect(yerTutucu).toContain(tr.registration.call)
    expect(yerTutucu).toContain('[Telefon]')
    expect(yerTutucu).not.toContain('wa.me')
    expect(yerTutucu).not.toContain('href="tel:')
    expect(yerTutucu).toContain('aria-disabled="true"')

    const bos = ciz({ program: 'kuran', bolge: 'merkez' }, { sorumlular: [sorumlu('kuran', ['merkez'], { phone: '', whatsapp: '' })], genelHat: { phone: '', whatsapp: '' } })
    expect(bos).not.toContain(esc(tr.registration.writeWhatsapp))
    expect(bos).not.toContain('>Ara<')
  })
})

describe('Kayıt ve İletişim · seçim ve yan kutu', () => {
  it('program seçimi radyo grubu, bölge seçimi aria-pressed çipleri', () => {
    const m = ciz({ program: 'universite', bolge: 'hekimhan' })
    expect((m.match(/role="radio"/g) ?? []).length).toBe(3)
    expect(m).toContain('role="radiogroup"')
    expect(m.match(/role="radio" aria-checked="(true|false)"/g)).toEqual(['role="radio" aria-checked="false"', 'role="radio" aria-checked="true"', 'role="radio" aria-checked="false"'])
    expect((m.match(/aria-pressed="true"/g) ?? []).length).toBe(1)
    expect((m.match(/aria-pressed="/g) ?? []).length).toBe(6)
    // yalnızca seçili radyo sekme duraklıdır (roving tabindex)
    expect((m.match(/role="radio"[^>]*tabindex="0"/g) ?? []).length).toBe(1)
  })

  it('görüşme maddeleri: Lise → veli, Üniversite → barınma, Kur\'an → yalnızca üç temel madde', () => {
    const lise = ciz({ program: 'lise', bolge: 'merkez' })
    expect(lise).toContain(tr.registration.checklistParent)
    expect(lise).not.toContain(tr.registration.checklistHousing)
    const uni = ciz({ program: 'universite', bolge: 'merkez' })
    expect(uni).toContain(tr.registration.checklistHousing)
    expect(uni).not.toContain(tr.registration.checklistParent)
    const kuran = ciz({ program: 'kuran', bolge: 'merkez' })
    expect(kuran).not.toContain(tr.registration.checklistHousing)
    expect(kuran).not.toContain(tr.registration.checklistParent)
    for (const k of ['checklist1', 'checklist2', 'checklist3'] as const) expect(kuran).toContain(esc(tr.registration[k]))
  })

  it('kayıt notu seçili programdan; boşsa kutu çizilmez', () => {
    expect(ciz({ program: 'universite', bolge: 'merkez' })).toContain('Barınma ihtiyacınızı kayıt görüşmesinde belirtebilirsiniz.')
    const lise = ciz({ program: 'lise', bolge: 'merkez' })
    expect(lise).not.toContain('Barınma ihtiyacınızı')
    expect(lise).not.toContain('Kuran notu.')
  })

  it('rozet ve son başvuru: açık program panelden gelen metin, kapalı program "Kayıtlar kapalı"', () => {
    const acik = ciz({ program: 'kuran', bolge: 'merkez' })
    expect(acik).toContain('Kayıtlar açık')
    expect(acik).toContain('Son başvuru: 15 Kasım 2026 Pazar, saat 23.59')
    const kapali = ciz(
      { program: 'kuran', bolge: 'merkez' },
      { programlar: PROGRAMLAR.map((p) => (p.key === 'kuran' ? { ...p, status: 'closed' as const } : p)) },
    )
    expect(kapali).toContain(tr.registration.statusClosed)
    // kapalı program yine seçilebilir ve iletişim gösterilir
    expect(kapali).toContain('role="radio" aria-checked="true"')
    expect(waLinkleri(kapali).length).toBe(1)
  })

  it('son başvurusu geçmiş açık program da "Kayıtlar kapalı" der', () => {
    const m = ciz({ program: 'kuran', bolge: 'merkez' }, { anISO: '2026-12-01T10:00:00+03:00' })
    expect(m).toContain(tr.registration.statusClosed)
  })

  it('formsuz: form, input ve onay kutusu yok', () => {
    const m = ciz({ program: 'lise', bolge: 'darende' })
    expect(m).not.toContain('<form')
    expect(m).not.toContain('<input')
    expect(m).not.toContain('<textarea')
    expect(m).not.toContain('type="checkbox"')
  })
})

describe('Kayıt ve İletişim · zorlama (en fazla uzunluk, eksik veri)', () => {
  const asiri = (alan: keyof typeof METIN_SINIRLARI) => 'Ğ'.repeat(METIN_SINIRLARI[alan].enFazla)

  it('sınırların en fazla değerinde bozulmaz', () => {
    const programlar = PROGRAMLAR.map((p) => ({
      ...p,
      title: metin(asiri('registration-programs.title')),
      statusText: metin(asiri('registration-programs.statusText')),
      registrationNote: metin(asiri('registration-programs.registrationNote')),
    }))
    const sorumlular = [
      sorumlu('kuran', ['merkez'], {
        role: metin(asiri('contact-points.role')),
        personName: asiri('contact-points.personName'),
        areaText: metin(asiri('contact-points.areaText')),
        hours: metin(asiri('contact-points.hours')),
        messageTemplate: metin(asiri('contact-points.messageTemplate')),
      }),
    ]
    const m = ciz({ program: 'kuran', bolge: 'merkez' }, { programlar, sorumlular })
    expect(m).toContain(asiri('contact-points.personName'))
    expect(m).not.toContain('undefined')
  })

  it('program veya sorumlu yoksa çökmez', () => {
    const m = ciz({ program: null, bolge: 'merkez' }, { programlar: [], sorumlular: [] })
    expect(m).not.toContain('undefined')
    expect(m).not.toContain('role="radio"')
    expect(waLinkleri(m)).toEqual([])
  })

  it('eksik alanlar (saat, bölge metni, kayıt notu) çizilmez; "undefined" görünmez', () => {
    const m = ciz({ program: 'kuran', bolge: 'merkez' }, { sorumlular: [sorumlu('kuran', ['merkez'], { areaText: null, hours: null })] })
    expect(m).not.toContain('undefined')
    expect(m).not.toContain('null')
  })
})
