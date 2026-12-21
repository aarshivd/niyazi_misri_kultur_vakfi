// Taranacak adres listesi (docs/10 → "Denetim betikleri"): site haritasından değil SEED'den üretilir (site haritası çevirisi `tamam`
// olmayan içeriği listelemez). Henüz yapılmamış sayfa 404 döner; o adres atlanmaz, 404 sayfası da taranır.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { KOK } from './ortak.ts'

const DILLER = ['tr', 'en', 'ar', 'ku', 'zza'] as const
const SAYFALAR = ['vakfimiz', 'risale-i-nur', 'programlar', 'medreseler', 'duyurular', 'kayit-ve-iletisim']
const YASAL = ['kvkk', 'cerez-politikasi', 'kunye']

type Kayitlar = { kayitlar: Record<string, unknown>[] }

function seedOku(dosya: string): Record<string, unknown>[] {
  return (JSON.parse(readFileSync(path.join(KOK, 'seed', dosya), 'utf8')) as Kayitlar).kayitlar
}

function trMetin(d: unknown): string {
  return typeof d === 'object' && d !== null ? String((d as Record<string, unknown>).tr ?? '') : String(d ?? '')
}

export function taranacakAdresler(): string[] {
  const adresler: string[] = []
  for (const dil of DILLER) {
    adresler.push(`/${dil}`)
    for (const s of [...SAYFALAR, ...YASAL]) adresler.push(`/${dil}/${s}`)
    adresler.push(`/${dil}/yok-boyle`)
    for (const d of seedOku('duyurular.json')) adresler.push(`/${dil}/duyurular/${String(d.slug)}`)
  }
  const medreseler = seedOku('medreseler.json')
  for (const m of medreseler) adresler.push(`/api/ara?q=${encodeURIComponent(trMetin(m.name))}&dil=tr`)
  adresler.push('/api/takvim/tumu.ics')
  for (const m of medreseler) adresler.push(`/api/takvim/medrese-${String(m.slug)}.ics`)
  for (const d of seedOku('dersler.json')) adresler.push(`/api/takvim/ders-${String(d.slug)}.ics`)
  adresler.push('/api/vakitler?yer=merkez', '/sitemap.xml')
  return adresler
}

// `/api/harita/<kısa-ad>`: her seed medresesi için bir istek (hız sınırı IP başına dakikada 20; medrese sayısı bunun altında kalır).
// Ayrı tutulur: yanıt 302'dir, gövde boştur ve `Location` başlığı koordinat taşır (tasarım gereği); genel taramadan geçmez.
export function haritaAdresleri(): string[] {
  return seedOku('medreseler.json').map((m) => `/api/harita/${String(m.slug)}`)
}

// `POST /api/en-yakin` örnek gövdesi (hız sınırı IP başına dakikada 10; tek istek yapılır). Seed koordinatlarından farklı bir Malatya noktası.
export const EN_YAKIN_ORNEGI = { lat: 38.3512, lng: 38.3099 } as const

// Seed koordinatları: 5, 4 ve 3 ondalık biçimleri (sayfada geçmemeli).
export function seedKoordinatlari(): string[] {
  const sonuc = new Set<string>()
  for (const m of seedOku('medreseler.json')) {
    const konum = m.location as { lat: number; lng: number } | undefined
    if (!konum) continue
    for (const sayi of [konum.lat, konum.lng]) for (const n of [5, 4, 3]) sonuc.add(sayi.toFixed(n))
  }
  return [...sonuc]
}
