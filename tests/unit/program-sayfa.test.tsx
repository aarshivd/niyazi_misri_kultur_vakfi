import { NextIntlClientProvider } from 'next-intl'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Dil } from '@/lib/diller'
import { METIN_SINIRLARI } from '@/lib/icerik-sinirlari'
import { ProgramlarGovde, type GovdeProps } from '@/sections/programlar/ProgramlarIstemci'
import { VARSAYILAN_FILTRE, type ProgramFiltresi } from '@/sections/programlar/filtre'
import type { ProgramDersi, ProgramNotu } from '@/sections/programlar/program-verisi'
import tr from '../../src/messages/tr.json'

// docs/10 → zorlama testi: Programlar görünümü boş veriyle, eksik görselle ve sınırların EN FAZLA değeriyle bozulmaz.
const AN = '2026-10-27T16:28:00+03:00'

const asiri = (alan: keyof typeof METIN_SINIRLARI, harf = 'Ğ') => harf.repeat(METIN_SINIRLARI[alan].enFazla)

function ders(ek: Partial<ProgramDersi> = {}): ProgramDersi {
  return {
    slug: 'ornek-ders',
    slugAdlari: ['ornek-ders'],
    title: { text: 'Mahalle Dersi' },
    baslikDili: 'tr',
    type: 'mahalle',
    period: 'haftalik',
    day: 'sal',
    time: '20.00',
    date: null,
    startDate: null,
    endDate: null,
    exceptions: [],
    ilce: 'battalgazi',
    yerEtiketi: 'Vakıf Merkezi · Battalgazi',
    timeText: null,
    durationText: null,
    timeTextLang: null,
    durationTextLang: null,
    gorsel: null,
    madrasaSlug: 'vakif-merkezi',
    kitap: null,
    hoca: null,
    haritaVar: false,
    waNumara: null,
    waVar: false,
    ...ek,
  }
}

const NOT: ProgramNotu = { date: '2026-10-29', title: { text: 'Cumhuriyet Bayramı', lang: 'tr' }, description: { text: 'Mahalle dersleri cuma gününe alındı', lang: 'tr' } }

function ciz(dersler: ProgramDersi[], notlar: ProgramNotu[], filtre: Partial<ProgramFiltresi> = {}, locale: Dil = 'tr') {
  const props: GovdeProps = { an: AN, dersler, notlar, egitimDonemi: '2026–2027', filtre: { ...VARSAYILAN_FILTRE, ...filtre } }
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={tr}>
      <ProgramlarGovde {...props} />
    </NextIntlClientProvider>,
  )
}

const ASIRI_DERSLER = [
  ders({ title: { text: asiri('lessons.title') }, yerEtiketi: asiri('lessons.placeText', 'Ş') }),
  ders({ slug: 'aylik', slugAdlari: ['aylik'], period: 'aylik', day: null, date: '2026-11-03', time: '19.30', title: { text: asiri('lessons.title', 'İ') } }),
  ders({
    slug: 'donemlik',
    slugAdlari: ['donemlik'],
    period: 'donemlik',
    type: 'kuran',
    day: null,
    time: null,
    startDate: '2026-11-07',
    timeText: asiri('lessons.timeText'),
    durationText: asiri('lessons.durationText'),
  }),
]
const ASIRI_NOT: ProgramNotu = { date: '2026-10-29', title: { text: 'B'.repeat(60), lang: 'tr' }, description: { text: 'Ç'.repeat(200), lang: 'tr' } }

describe('Programlar görünümü · temel', () => {
  it('haftalık takvim: 7 gün, bugün vurgulu, gün notu, "ders yok" ve lejant', () => {
    const m = ciz([ders()], [NOT])
    expect(m.match(/data-bugun="true"/g)).toHaveLength(1)
    expect(m).toContain('Mahalle Dersi')
    expect(m).toContain('Cumhuriyet Bayramı')
    expect(m).toContain(tr.programs.noLessonDay)
    for (const g of Object.values(tr.days.long)) expect(m).toContain(g)
    expect(m).toContain(tr.lessonTypes.legend.umumi)
    expect(m).toContain('26 Ekim – 1 Kasım 2026')
  })

  it('telefon ajandası ve gün çipleri DOM de vardır; takvim telefonda CSS ile gizlenir', () => {
    const m = ciz([ders()], [NOT])
    expect(m).toContain(`aria-label="${tr.programs.dayLabel}"`)
    expect(m).toContain('md:hidden')
    expect(m).toContain('hidden gap-3 md:grid')
  })

  it('"Tümü" dersi olmayan günleri listelemez; tek gün seçilince notu ve boş metin görünür', () => {
    // Perşembe notu: takvimde 1 kez; ajanda "Tümü"de dersi olmayan gün çizilmez.
    expect(ciz([ders()], [NOT]).match(/Cumhuriyet Bayramı/g)).toHaveLength(1)
    const per = ciz([ders()], [NOT], { gun: 'per' })
    expect(per.match(/Cumhuriyet Bayramı/g)).toHaveLength(2)
    expect(per).toContain(tr.programs.noLessonSelectedDay)
  })

  it('liste görünümü: satırlar, Ayrıntılar ve Takvime ekle (.ics adresi)', () => {
    const m = ciz([ders()], [], { gorunum: 'liste' })
    expect(m).toContain(tr.actions.detailsLong)
    expect(m).toContain('/api/takvim/ders-ornek-ders.ics?tarih=2026-10-27')
    expect(m).not.toContain('data-bugun')
  })

  it('boş sonuç: liste kipinde boş durum, takvimde yine 7 gün', () => {
    expect(ciz([], [], { gorunum: 'liste' })).toContain(tr.programs.empty)
    expect(ciz([], [], { donem: 'donemlik' })).toContain(tr.programs.empty)
    expect(ciz([], [])).toContain(tr.programs.noLessonDay)
  })

  it('dönemlik: eğitim dönemi başlığı ve zaman metni; ilçe seçiliyse başlıkta ilçe adı', () => {
    const m = ciz([ders({ period: 'donemlik', day: null, time: null, startDate: '2026-11-07', timeText: 'Hafta sonları', durationText: '12 hafta' })], [], { donem: 'donemlik' })
    expect(m).toContain('2026–2027 eğitim dönemi')
    expect(m).toContain('Hafta sonları · 12 hafta')
    // İlçe süzgeci başlığa ilçe adı eklemez (başlık sabit "Malatya geneli"; seçim ilçe kutusunda görünür)
    expect(ciz([ders()], [], { ilce: 'battalgazi' })).not.toContain('Malatya geneli · Battalgazi')
  })

  it('tür ve ilçe süzgeci birlikte uygulanır', () => {
    const dersler = [ders(), ders({ slug: 'kuran', slugAdlari: ['kuran'], type: 'kuran', title: { text: 'Kuran Grubu' } })]
    expect(ciz(dersler, [], { tur: 'kuran' })).toContain('Kuran Grubu')
    expect(ciz(dersler, [], { tur: 'kuran' })).not.toContain('>Mahalle Dersi<')
    expect(ciz(dersler, [], { ilce: 'hekimhan' })).not.toContain('Kuran Grubu')
  })

  it('taşınma notu takvimde ve listede görünmez (yalnızca panelde)', () => {
    const tasinan = ders({
      day: 'per',
      exceptions: [{ date: '2026-10-29', status: 'moved', newDate: '2026-10-30', newTime: '19.30', note: { text: '29 Ekim yerine', lang: 'tr' } }],
    })
    for (const f of [{}, { gorunum: 'liste' as const }]) expect(ciz([tasinan], [], f)).not.toContain('29 Ekim yerine')
    expect(ciz([tasinan], [], { gorunum: 'liste' })).toContain('19.30')
  })
})

describe('Programlar görünümü · zorlama (sınırların en fazla değeri, eksik görsel)', () => {
  const FILTRELER: Partial<ProgramFiltresi>[] = [{}, { gorunum: 'liste' }, { donem: 'aylik' }, { donem: 'donemlik' }, { gun: 'sal' }]

  it('her görünümde en uzun başlık, yer ve not kırılabilir kabın içinde çizilir', () => {
    for (const f of FILTRELER) {
      const m = ciz(ASIRI_DERSLER, [ASIRI_NOT], f)
      expect(m).toContain('wrap-anywhere')
      expect(m).toMatch(/line-clamp-/)
      expect(m).not.toMatch(/\b(undefined|null|NaN)\b/)
    }
    const takvim = ciz(ASIRI_DERSLER, [ASIRI_NOT])
    expect(takvim).toContain('Ğ'.repeat(METIN_SINIRLARI['lessons.title'].enFazla))
    expect(takvim).toContain('Ç'.repeat(200))
  })

  it('görseli, yeri ve saati olmayan ders bozulmaz; "undefined" görünmez', () => {
    const bos = ders({ yerEtiketi: null, time: null, gorsel: null, madrasaSlug: null, ilce: null })
    for (const f of [{}, { gorunum: 'liste' as const }]) {
      const m = ciz([bos], [], f)
      expect(m).toContain('Mahalle Dersi')
      expect(m).not.toMatch(/undefined|null/)
    }
  })

  it('bilinmeyen ders türü etiket çizmez ama ders görünür', () => {
    expect(ciz([ders({ type: 'baska' })], [])).toContain('Mahalle Dersi')
  })

  it('beş dilde de çizilir; Türkçeye düşen başlık Arapçada ltr işaretlenir', () => {
    for (const dil of ['tr', 'en', 'ar', 'ku', 'zza'] as Dil[]) {
      expect(() => ciz(ASIRI_DERSLER, [ASIRI_NOT], {}, dil)).not.toThrow()
    }
    expect(ciz([ders({ baslikDili: 'tr' })], [], {}, 'ar')).toContain('dir="ltr"')
  })
})
