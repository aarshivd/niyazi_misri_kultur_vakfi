import { NextIntlClientProvider } from 'next-intl'
import { Fragment, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { WorkCover, ciltRengi } from '@/components/icerik/WorkCover'
import type { Dil } from '@/lib/diller'
import { METIN_SINIRLARI } from '@/lib/icerik-sinirlari'
import { toPublicEser, toPublicRisale } from '@/lib/public-dto'
import { RisaleBaslangic } from '@/sections/risale/RisaleBaslangic'
import { RisaleBediuzzaman } from '@/sections/risale/RisaleBediuzzaman'
import { RisaleDersler } from '@/sections/risale/RisaleDersler'
import { RisaleEserler } from '@/sections/risale/RisaleEserler'
import { RisaleIcerik } from '@/sections/risale/RisaleIcerik'
import { RisaleNedir } from '@/sections/risale/RisaleNedir'
import { RisaleTarihce } from '@/sections/risale/RisaleTarihce'
import tr from '../../src/messages/tr.json'

// docs/10 → zorlama testi: bölümler boş veriyle ve sınırların EN FAZLA değeriyle bozulmaz.
// Bölümler async sunucu bileşenleridir: işlev doğrudan çağrılıp dönen öğe `renderToStaticMarkup` ile çizilir.
vi.mock('next-intl/server', () => ({
  getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) => {
    const m = (await import(`../../src/messages/${locale}.json`)).default as Record<string, Record<string, string>>
    return (anahtar: string) => m[namespace]?.[anahtar] ?? `${namespace}.${anahtar}`
  },
}))
vi.mock('@/components/icerik/CeviriNotu', () => ({ CeviriNotu: ({ dil }: { dil: string }) => <p data-test="ceviri-notu">{dil}</p> }))

type Kayit = Record<string, unknown>

const html = (oge: ReactElement, locale: Dil = 'tr') =>
  renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={{}}>
      {oge}
    </NextIntlClientProvider>,
  )

const lexical = (...metinler: string[]) => ({
  root: { type: 'root', children: metinler.map((m) => ({ type: 'paragraph', children: [{ type: 'text', text: m, format: 0 }] })) },
})

// renderToStaticMarkup metindeki kesme işaretini kaçışlar.
const kacis = (metin: string) => metin.replaceAll("'", '&#x27;')

const eserYap = (k: Kayit, dil: Dil = 'tr') => toPublicEser({ kind: 'eser', ...k }, dil)

// Yedi bölümü sayfadaki sırayla çizer.
async function tumBolumler(doc: Kayit | null, eserler: Kayit[] = [], dil: Dil = 'tr') {
  const sayfa = toPublicRisale(doc, dil)
  const dto = eserler.map((e) => eserYap(e, dil)).filter((e) => e !== null)
  const eserListesi = dto.filter((e) => e.kind === 'eser')
  const baslangiclar = dto.filter((e) => e.kind === 'baslangic')
  const bolumler = [
    await RisaleNedir({ dil, sayfa }),
    await RisaleIcerik({ dil, sayfa }),
    await RisaleBediuzzaman({ dil, sayfa }),
    await RisaleTarihce({ dil, sayfa }),
    await RisaleEserler({ dil, eserler: eserListesi }),
    await RisaleBaslangic({ dil, sayfa, eserler: baslangiclar }),
    await RisaleDersler({ dil, sayfa }),
  ]
  return html(
    <>
      {bolumler.map((b, sira) => (
        <Fragment key={sira}>{b}</Fragment>
      ))}
    </>,
    dil,
  )
}

const ASIRI = (alan: keyof typeof METIN_SINIRLARI, harf = 'Ğ') => harf.repeat(METIN_SINIRLARI[alan].enFazla)

describe('Risale-i Nur bölümleri · boş veri', () => {
  it('boş DTO ile yedi bölümün başlıkları ve kimlikleri çizilir', async () => {
    const m = await tumBolumler(null)
    for (const baslik of [tr.risale.whatIsTitle, tr.risale.topicsTitle, tr.risale.authorTitle, tr.risale.historyTitle, tr.risale.worksTitle, tr.risale.startTitle, tr.risale.joinTitle]) {
      expect(m).toContain(kacis(baslik))
    }
    for (const id of ['nedir', 'icerik', 'bediuzzaman', 'tarihce', 'eserler', 'baslangic', 'dersler']) expect(m).toContain(`id="${id}"`)
  })

  it('boş veride "undefined", "null", kırık anahtar, boş kart ve aç-kapa düğmesi yoktur', async () => {
    const m = await tumBolumler(null)
    expect(m).not.toMatch(/undefined|null|NaN/)
    expect(m).not.toMatch(/\brisale\.[a-zA-Z]+\b/)
    expect(m).not.toContain('<article')
    expect(m).not.toContain('<li')
    expect(m).not.toContain('<button')
    expect(m).not.toContain('data-test="ceviri-notu"')
  })

  it('boş belge de aynı sonucu verir; ders bağlantıları ve düğmeleri çizilir', async () => {
    const m = await tumBolumler({})
    expect(m).toContain('href="/tr/programlar"')
    expect(m).toContain('href="/tr/medreseler"')
    expect(m).not.toMatch(/undefined|null/)
  })
})

describe('Risale-i Nur bölümleri · dolu veri', () => {
  const doc: Kayit = {
    whatIs: { tr: lexical('Nedir birinci', 'Nedir ikinci') },
    facts: [
      { label: { tr: 'Yazarı' }, value: { tr: 'Bediüzzaman' } },
      { icon: 'pin', label: { tr: 'Dili' }, value: { tr: 'Türkçe' } },
      { icon: 'yok', label: { tr: 'Üçüncü' }, value: { tr: 'Değer' } },
      { label: { tr: 'Dördüncü' }, value: { tr: 'Değer 4' } },
      { label: { tr: 'Değersiz' } },
    ],
    topicsLead: { tr: 'Konu girişi' },
    topics: [{ icon: 'star', title: { tr: 'İman' }, text: { tr: 'İman metni' } }, { icon: 'sun', title: { tr: 'Yalnız başlık' } }],
    bio: { tr: lexical('Hayat gövdesi') },
    lifeEvents: [
      { year: '1877', text: { tr: 'Doğdu' } },
      { year: '1960', text: { tr: 'Vefat etti' } },
    ],
    historyLead: { tr: 'Tarihçe girişi' },
    history: Array.from({ length: 5 }, (_, i) => ({ years: `19${i}0`, place: { tr: `Yer ${i}` }, title: { tr: `Durak ${i}` }, text: { tr: `Metin ${i}` } })),
    sourcesNote: { tr: 'Kaynak: örnek' },
    startersTip: { tr: 'Önerimiz: derste okuyun.' },
    joinSteps: [
      { title: { tr: 'Okuma' }, text: { tr: 'Okuma metni' } },
      { title: { tr: 'Müzakere' } },
      { title: { tr: 'Yansıtma' }, text: { tr: 'Yansıtma metni' } },
    ],
  }
  const eserler: Kayit[] = [
    { name: { tr: 'Sözler' }, description: { tr: 'Söz tanıtımı' }, coverColor: 'c1' },
    { name: { tr: 'Mektubat' }, coverColor: 'c2' },
    { kind: 'baslangic', name: { tr: 'Haşir Risalesi' }, placeInCollection: { tr: 'Sözler · Onuncu Söz' }, audience: { tr: 'İlk adım için' }, audienceIcon: 'lamp', description: { tr: 'Açıklama' }, highlight: true, coverColor: 'c1' },
    { kind: 'baslangic', name: { tr: 'Gençlik Rehberi' }, audience: { tr: 'Gençler için' }, coverColor: 'c2' },
    { kind: 'baslangic', name: { tr: 'Âyetü’l-Kübrâ' }, coverColor: 'c4' },
  ]

  it('gövde, bilgi kutuları, konular, çizelge, tarihçe ve adımlar çizilir', async () => {
    const m = await tumBolumler(doc, eserler)
    for (const metin of ['Nedir birinci', 'Nedir ikinci', 'Bediüzzaman', 'İman metni', 'Hayat gövdesi', 'Doğdu', 'Durak 4', 'Kaynak: örnek', 'Okuma metni', 'Yansıtma metni']) {
      expect(m).toContain(metin)
    }
  })

  it('değeri olmayan bilgi satırı düşer; simge boşsa sıraya göre öntanımlı, geçersizse öntanımlı simge', async () => {
    const m = await tumBolumler(doc, eserler)
    expect(m).not.toContain('Değersiz')
    expect(m).toContain('#i-user')
    expect(m).toContain('#i-pin')
    // 3. satırın simgesi geçersiz → sıradaki öntanımlı (kitap); 4. satır → kandil.
    const simgeler = [...m.matchAll(/<dl[\s\S]*?<\/dl>/g)][0]![0].match(/#i-([a-z]+)/g)
    expect(simgeler).toEqual(['#i-user', '#i-pin', '#i-book', '#i-lamp'])
  })

  it('konu açıklaması telefonda gizlenir ama metinde bulunur; açıklamasız konuda boş paragraf yok', async () => {
    const m = await tumBolumler(doc, eserler)
    expect(m).toMatch(/<p[^>]*max-md:hidden[^>]*>İman metni<\/p>/)
    expect(m).not.toMatch(/<p[^>]*><\/p>/)
  })

  it('hayat çizelgesi ve tarihçe aç-kapa düğmeleri aria-expanded ve aria-controls taşır; içerik JavaScript olmadan da HTML\'dedir', async () => {
    const m = await tumBolumler(doc, eserler)
    expect(m).toContain(`aria-expanded="false" aria-controls="hayat-cizelgesi"`)
    expect(m).toContain(`aria-expanded="false" aria-controls="tarihce-duraklari"`)
    expect(m).toContain('id="hayat-cizelgesi"')
    expect(m).toContain('id="tarihce-duraklari"')
    expect(m).toContain(tr.risale.lifeTitle)
    expect(m).toContain(tr.risale.historyMore)
    // Bütün duraklar sunucu çıktısında vardır; ilk üçü dışındakiler `risale-ek` ile işaretlidir.
    expect(m.match(/risale-hi/g)).toHaveLength(5)
    expect(m.match(/risale-ek/g)).toHaveLength(2)
  })

  it('üç veya daha az tarihçe durağında "Tüm tarihçeyi göster" düğmesi çizilmez', async () => {
    const m = await tumBolumler({ history: (doc.history as Kayit[]).slice(0, 3) })
    expect(m).not.toContain(tr.risale.historyMore)
    expect(m).not.toContain('risale-ek')
  })

  it('son hayat olayı ve son durak "şimdi" olarak vurgulanır (CSS son çocuk kuralı); yıllar bdi dir="ltr" ile yalıtılır', async () => {
    const m = await tumBolumler(doc, eserler)
    expect(m).toContain('<bdi dir="ltr">1877</bdi>')
    expect(m).toContain('<bdi dir="ltr">1900</bdi>')
  })

  it('eser kartında cilt, ad ve tanıtım vardır; bağlantı, satın alma ve indirme yoktur', async () => {
    const m = await tumBolumler(doc, eserler)
    const bolum = m.match(/<section id="eserler"[\s\S]*?<\/section>/)![0]
    expect(bolum).toContain('Sözler')
    expect(bolum).toContain('Söz tanıtımı')
    expect(bolum).toContain('cilt-c1')
    expect(bolum).toContain('cilt-c2')
    expect(bolum).not.toContain('<a ')
    expect(bolum).not.toMatch(/download|satın al/i)
    expect(bolum).toContain('role="group"')
    expect(bolum).toContain(tr.risale.worksSwipe)
  })

  it('başlangıçta öne çıkan kart ilk sıradadır, büyük cilt alır; kitle simgesi panelden gelir, yoksa sıraya göre', async () => {
    const m = await tumBolumler(doc, eserler)
    const bolum = m.match(/<section id="baslangic"[\s\S]*?<\/section>/)![0]
    const kartlar = bolum.match(/<article[\s\S]*?<\/article>/g)!
    expect(kartlar).toHaveLength(3)
    expect(kartlar[0]).toContain('Haşir Risalesi')
    expect(kartlar[0]).toContain('cilt-buyuk')
    expect(kartlar[1]).not.toContain('cilt-buyuk')
    expect(kartlar[0]).toContain('#i-lamp') // audienceIcon
    expect(kartlar[1]).toContain('#i-grad') // öntanımlı: ikinci sıra
    expect(kartlar[0]).toContain('Sözler · Onuncu Söz')
  })

  it('öne çıkan kart listenin ortasındaysa en başa alınır; kitle simgesi öne alınmış sıraya göre verilir', async () => {
    const duz: Kayit[] = [
      { kind: 'baslangic', name: { tr: 'Birinci' }, audience: { tr: 'A' }, order: 1 },
      { kind: 'baslangic', name: { tr: 'İkinci' }, audience: { tr: 'B' }, order: 2 },
      { kind: 'baslangic', name: { tr: 'Üçüncü' }, audience: { tr: 'C' }, highlight: true, audienceIcon: 'pin', order: 3 },
    ]
    const m = await tumBolumler({}, duz)
    const kartlar = m.match(/<section id="baslangic"[\s\S]*?<\/section>/)![0].match(/<article[\s\S]*?<\/article>/g)!
    expect(kartlar.map((k) => /<h3[^>]*>([^<]+)</.exec(k)![1])).toEqual(['Üçüncü', 'Birinci', 'İkinci'])
    expect(kartlar[0]).toContain('cilt-buyuk')
    expect(kartlar[0]).toContain('#i-pin') // panelden seçilen simge
    expect(kartlar[1]).toContain('#i-grad') // öntanımlı: ekrandaki 2. sıra
    expect(kartlar[2]).toContain('#i-star') // ekrandaki 3. sıra
    expect(kartlar.slice(1).join('')).not.toContain('cilt-buyuk')
  })

  it('öne çıkan kart yoksa hiçbir kart büyük çizilmez', async () => {
    const m = await tumBolumler(doc, eserler.map((e) => ({ ...e, highlight: false })))
    expect(m).not.toContain('cilt-buyuk')
  })

  it('öneri kutusunda ":" ile biten kısa ön ek kalın yazılır; medrese bağlantısı vardır', async () => {
    const m = await tumBolumler(doc, eserler)
    expect(m).toContain('<b class="font-bold text-ink">Önerimiz:</b> derste okuyun.')
    expect(m).toContain('href="/tr/medreseler"')
    const kolonsuz = await tumBolumler({ startersTip: { tr: 'Kolonsuz öneri metni' } })
    expect(kolonsuz).toContain('Kolonsuz öneri metni')
    expect(kolonsuz).not.toContain('<b class="font-bold text-ink">')
  })

  it('adım numaraları iki haneli; metinsiz adımda boş paragraf yok; ders düğmeleri doğru adrese gider', async () => {
    const m = await tumBolumler(doc, eserler)
    expect(m).toContain('>01<')
    expect(m).toContain('>03<')
    expect(m).not.toMatch(/<p[^>]*><\/p>/)
    expect(m).toContain('href="/tr/programlar"')
    expect(m).toContain('href="/tr/medreseler"')
  })

  it('çeviri notu yalnızca çevirisi tamam olmayan dilde, tek kez çizilir', async () => {
    const eksik = await tumBolumler(doc, eserler, 'en')
    expect(eksik.match(/data-test="ceviri-notu"/g)).toHaveLength(1)
    const tamam = await tumBolumler({ ...doc, translationStatus: { en: 'tamam' } }, eserler, 'en')
    expect(tamam).not.toContain('data-test="ceviri-notu"')
    const turkce = await tumBolumler(doc, eserler, 'tr')
    expect(turkce).not.toContain('data-test="ceviri-notu"')
  })

  it('Türkçeye düşen metinler lang="tr" taşır; Arapçada ayrıca dir="ltr"', async () => {
    const ar = await tumBolumler(doc, eserler, 'ar')
    expect(ar).toMatch(/<h3[^>]*lang="tr"[^>]*dir="ltr"|<h3[^>]*dir="ltr"[^>]*lang="tr"/)
    const en = await tumBolumler(doc, eserler, 'en')
    expect(en).toMatch(/<h3[^>]*lang="tr"/)
    expect(en).not.toMatch(/<h3[^>]*dir=/)
  })
})

describe('WorkCover', () => {
  it('geçersiz veya boş renk c1\'e düşer', () => {
    expect(ciltRengi('c7')).toBe('c7')
    expect(ciltRengi('c10')).toBe('c1')
    expect(ciltRengi('kırmızı')).toBe('c1')
    expect(ciltRengi(null)).toBe('c1')
    expect(ciltRengi(undefined)).toBe('c1')
  })

  it('süstür (aria-hidden), boyut ve renk sınıfı alır', () => {
    const m = html(<WorkCover ad="Sözler" renk="c5" boyut="kart" />)
    expect(m).toContain('aria-hidden="true"')
    expect(m).toContain('cilt-kart')
    expect(m).toContain('cilt-c5')
    expect(m).toContain('<b>Sözler</b>')
    expect(html(<WorkCover ad="X" renk="zzz" />)).toContain('cilt-c1')
    // `raf` boyutu ek sınıf almaz.
    expect(html(<WorkCover ad="X" renk="c2" />)).not.toContain('cilt-raf')
  })
})

describe('Risale-i Nur bölümleri · zorlama (en fazla uzunluklar)', () => {
  const kayan = (sinif: string, metin: string) => new RegExp(`<[a-z0-9]+[^>]*class="[^"]*${sinif}[^"]*"[^>]*>(?:<[^>]+>)*${metin}<`)
  const dolu = (alan: keyof typeof METIN_SINIRLARI) => ({ tr: ASIRI(alan) })

  function zorlamaBelgesi(): Kayit {
    return {
      whatIs: { tr: lexical('Ş'.repeat(3000)) },
      facts: Array.from({ length: 6 }, () => ({ label: dolu('risale-page.facts.label'), value: dolu('risale-page.facts.value') })),
      topicsLead: dolu('risale-page.topicsLead'),
      topics: Array.from({ length: 6 }, () => ({ icon: 'star', title: dolu('risale-page.topics.title'), text: dolu('risale-page.topics.text') })),
      bio: { tr: lexical('Uzun paragraf '.repeat(200)) },
      lifeEvents: Array.from({ length: 12 }, () => ({ year: 'Y'.repeat(METIN_SINIRLARI['risale-page.lifeEvents.year'].enFazla), text: dolu('risale-page.lifeEvents.text') })),
      historyLead: dolu('risale-page.historyLead'),
      history: Array.from({ length: 10 }, () => ({
        years: 'Y'.repeat(METIN_SINIRLARI['risale-page.history.years'].enFazla),
        place: dolu('risale-page.history.place'),
        title: dolu('risale-page.history.title'),
        text: dolu('risale-page.history.text'),
      })),
      sourcesNote: dolu('risale-page.sourcesNote'),
      startersTip: dolu('risale-page.startersTip'),
      joinSteps: Array.from({ length: 4 }, () => ({ title: dolu('risale-page.joinSteps.title'), text: dolu('risale-page.joinSteps.text') })),
    }
  }
  const eserler: Kayit[] = [
    ...Array.from({ length: 9 }, () => ({ name: dolu('works.name'), description: dolu('works.description'), coverColor: 'c3' })),
    ...Array.from({ length: 5 }, (_, i) => ({
      kind: 'baslangic',
      name: dolu('works.name'),
      placeInCollection: dolu('works.placeInCollection'),
      audience: dolu('works.audience'),
      description: dolu('works.description'),
      highlight: i === 0,
      coverColor: 'c9',
    })),
  ]

  it('en fazla uzunlukta, boşluksuz metinlerle çökmeden çizilir; hiçbir yerde "undefined" yok', async () => {
    const m = await tumBolumler(zorlamaBelgesi(), eserler)
    expect(m).not.toMatch(/undefined|null|NaN/)
    // 6 konu + 9 eser + 5 başlangıç kartı.
    expect(m.match(/<article/g)).toHaveLength(6 + 9 + 5)
    expect(m.match(/risale-hi/g)).toHaveLength(10)
    expect(m).toContain(ASIRI('risale-page.history.title'))
    expect(m).toContain(ASIRI('works.description'))
  })

  it('uzun metin taşıyan her öğede, kendi bölümünde wrap-anywhere sınıfı vardır', async () => {
    const m = await tumBolumler(zorlamaBelgesi(), eserler)
    // Aynı en fazla uzunluğa sahip alanlar (ör. adım başlığı, eser adı, kitle çipi: 28) birbirini örtmesin diye eşleşme bölüm içinde aranır.
    const bolum = (id: string) => m.match(new RegExp(`<section id="${id}"[^]*?</section>`))![0]
    const beklenen: [string, (typeof METIN_SINIRLARI extends infer T ? keyof T : never)][] = [
      ['nedir', 'risale-page.facts.value'],
      ['icerik', 'risale-page.topics.title'],
      ['icerik', 'risale-page.topics.text'],
      ['bediuzzaman', 'risale-page.lifeEvents.text'],
      ['tarihce', 'risale-page.history.title'],
      ['tarihce', 'risale-page.history.text'],
      ['tarihce', 'risale-page.history.place'],
      ['tarihce', 'risale-page.sourcesNote'],
      ['eserler', 'works.name'],
      ['eserler', 'works.description'],
      ['baslangic', 'works.name'],
      ['baslangic', 'works.audience'],
      ['baslangic', 'works.placeInCollection'],
      ['baslangic', 'works.description'],
      ['baslangic', 'risale-page.startersTip'],
      ['dersler', 'risale-page.joinSteps.title'],
      ['dersler', 'risale-page.joinSteps.text'],
    ]
    for (const [id, alan] of beklenen) expect(bolum(id), `${id} · ${alan}`).toMatch(kayan('wrap-anywhere', ASIRI(alan)))
  })

  it('ızgaralar taşmayı önleyen minmax(0,1fr) ve min-w-0 sınıflarını taşır', async () => {
    const m = await tumBolumler(zorlamaBelgesi(), eserler)
    expect(m).toContain('grid-cols-[minmax(0,1fr)]')
    expect(m).toContain('grid-cols-[repeat(2,minmax(0,1fr))]')
    expect(m).toContain('min-w-0')
  })
})
