// Ana sayfa bölüm sırası: normalleştirme ve kurallar (docs/12 → "Ana sayfa bölümleri"). Saf modül: kanca, panel denetimi ve
// DTO aynı fonksiyonları kullanır.
import type { Bulgu } from './denetim/tipler'

// Ana gösterimden sonraki yedi bölüm; öntanımlı sıra tasarımdaki sıradır.
export const BOLUMLER = ['risale', 'kayit', 'dersler', 'hizmetler', 'medreseler', 'akis', 'vecize'] as const
export type Bolum = (typeof BOLUMLER)[number]

export type BolumSatiri = { section: Bolum; visible: boolean; id?: string }

// Zemin tonu: ana gösterimden sonraki ilk görünür bölüm koyu olmalıdır.
export const BOLUM_ZEMINI: Record<Bolum, 'koyu' | 'acik'> = {
  risale: 'koyu',
  kayit: 'acik',
  dersler: 'koyu',
  hizmetler: 'acik',
  medreseler: 'koyu',
  akis: 'acik',
  vecize: 'koyu',
}

// Sitenin üç işi bu bölümlerdedir; kapatılamaz.
export const KAPATILAMAZ_BOLUMLER: readonly Bolum[] = ['kayit', 'dersler', 'medreseler']

// Paneldeki Türkçe adlar.
export const BOLUM_ADLARI: Record<Bolum, string> = {
  risale: 'Risale-i Nur tanıtımı',
  kayit: 'Kayıtlar ve duyurular',
  dersler: 'Haftalık program',
  hizmetler: 'Faaliyet alanları ve tanıtım filmi',
  medreseler: 'Medreselerimiz',
  akis: 'Faaliyet akışı',
  vecize: 'Ayet, hadis, vecize ve namaz vakitleri',
}

export function bolumMu(deger: unknown): deger is Bolum {
  return typeof deger === 'string' && (BOLUMLER as readonly string[]).includes(deger)
}

// Her bölüm listede tam bir kez bulunur: eksik bölüm sona görünür olarak eklenir, tekrar ve bilinmeyen değer silinir.
// Satır kimliği (`id`) varsa korunur.
export function normallestir(girdi: unknown): BolumSatiri[] {
  const gorulen = new Set<Bolum>()
  const sonuc: BolumSatiri[] = []
  if (Array.isArray(girdi)) {
    for (const satir of girdi) {
      if (!satir || typeof satir !== 'object') continue
      const { section, visible, id } = satir as { section?: unknown; visible?: unknown; id?: unknown }
      if (!bolumMu(section) || gorulen.has(section)) continue
      gorulen.add(section)
      sonuc.push({
        section,
        visible: visible !== false,
        ...(typeof id === 'string' ? { id } : {}),
      })
    }
  }
  for (const bolum of BOLUMLER) {
    if (!gorulen.has(bolum)) sonuc.push({ section: bolum, visible: true })
  }
  return sonuc
}

// Kurallar (docs/12): kapatılamaz bölüm gizlenemez (engel); ilk görünür bölüm koyu olmalı (engel); aynı tonda iki görünür bölüm
// art arda gelirse uyarı. Girdi önce normalleştirilir.
export function bolumKurallari(girdi: unknown): Bulgu[] {
  const liste = normallestir(girdi)
  const bulgular: Bulgu[] = []
  liste.forEach((satir, i) => {
    if (!satir.visible && KAPATILAMAZ_BOLUMLER.includes(satir.section)) {
      bulgular.push({
        seviye: 'engel',
        kod: 'bolum-kapatilamaz',
        mesaj: `"${BOLUM_ADLARI[satir.section]}" bölümü kapatılamaz.`,
        oneri: 'Sitenin kayıt, program ve medrese işleri bu bölümlerdedir; bölümü görünür bırakın.',
        alan: `homeSections.${i}.visible`,
      })
    }
  })
  const gorunur = liste.filter((s) => s.visible)
  const ilk = gorunur[0]
  if (ilk && BOLUM_ZEMINI[ilk.section] !== 'koyu') {
    bulgular.push({
      seviye: 'engel',
      kod: 'ilk-bolum-acik',
      mesaj: `Ana gösterimden sonraki ilk bölüm koyu zeminli olmalı; "${BOLUM_ADLARI[ilk.section]}" açık zeminli.`,
      oneri: 'Ana gösterimin hemen altına Risale-i Nur tanıtımı, Haftalık program, Medreselerimiz veya Ayet-hadis-vecize bölümünü koyun.',
      alan: 'homeSections',
    })
  }
  gorunur.forEach((satir, i) => {
    const onceki = gorunur[i - 1]
    if (onceki && BOLUM_ZEMINI[onceki.section] === BOLUM_ZEMINI[satir.section]) {
      bulgular.push({
        seviye: 'uyari',
        kod: 'ayni-ton',
        mesaj: `"${BOLUM_ADLARI[onceki.section]}" ve "${BOLUM_ADLARI[satir.section]}" aynı zemin tonunda art arda geliyor.`,
        oneri: 'Araya karşıt tonlu bir bölüm koyun.',
        alan: 'homeSections',
      })
    }
  })
  return bulgular
}

// Gizli olmayan bölümlerin kümesi (adresler.ts çapa denetimi ve ana sayfa için).
export function gorunurBolumler(girdi: unknown): Set<Bolum> {
  return new Set(normallestir(girdi).filter((s) => s.visible).map((s) => s.section))
}
