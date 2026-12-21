// Medreseler birim testlerinin ortak örnek verisi (yalnızca testlerde kullanılır; `.test.` dosyası değildir).
import type { PublicMedrese } from '@/lib/public-dto'
import { medreseKarti, type MedreseKarti } from '@/sections/medreseler/medrese-verisi'
import type { ProgramDersi } from '@/sections/programlar/program-verisi'

/** Testlerin sabit anı: 27 Ekim 2026 Salı 16.28 (tasarımın çizildiği an). */
export const AN = '2026-10-27T16:28:00+03:00'

export function publicMedrese(ek: Partial<PublicMedrese> & { slug: string; district: string }): PublicMedrese {
  return {
    previousSlugs: [],
    name: { text: `Medrese ${ek.slug}`, lang: 'tr' },
    districtName: ek.district,
    neighborhood: '',
    photos: [],
    about: null,
    cardTag: null,
    cardTime: null,
    services: [],
    contactName: '',
    phone: '',
    whatsapp: '',
    visitingHours: null,
    hasLocation: false,
    order: 0,
    ...ek,
  }
}

const AYARLAR = { contact: { phone: '+905321112233', whatsapp: '+905324445566', email: '' } }

export function kart(ek: Partial<PublicMedrese> & { slug: string; district: string }, ayarlar = AYARLAR): MedreseKarti {
  return medreseKarti(publicMedrese(ek), ayarlar, (ad) => `Merhaba ${ad}`)
}

export function ders(ek: Partial<ProgramDersi> = {}): ProgramDersi {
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
    madrasaSlug: 'merkez',
    kitap: null,
    hoca: null,
    haritaVar: false,
    waNumara: null,
    waVar: false,
    ...ek,
  }
}
