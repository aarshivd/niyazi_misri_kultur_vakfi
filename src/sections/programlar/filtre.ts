// Programlar sayfasının filtre durumu ve görünüm hesabı (saf; sunucu ve istemci ortak). Durum adreste: `?donem ?tur ?ilce ?gorunum ?gun`;
// varsayılanlar adrese yazılmaz, bilinmeyen değer varsayılana düşer (docs/04-sayfalar/04-programlar.md → "Filtreler ve adres").
import {
  AYLIK_PENCERE_GUN,
  GUN_ANAHTARLARI,
  dersSuz,
  donemlikProgramlar,
  haftaAraligi,
  oturumlar,
  type Donem,
  type GunAnahtari,
  type Oturum,
  type SuzulenDers,
} from '@/lib/ders-takvimi'
import { ILCELER } from '@/lib/ilceler'
import { gunEkle, gunKismi, istanbulGunu } from '@/lib/tarih'
import { oturumGunAnahtari } from '@/sections/home/ders-verisi'

export const DONEMLER: readonly Donem[] = ['haftalik', 'aylik', 'donemlik']
export const TURLER = ['tumu', 'umumi', 'mahalle', 'genclik', 'kuran'] as const
export type TurSecimi = (typeof TURLER)[number]
export type GorunumSecimi = 'takvim' | 'liste'
export type GunSecimi = 'tumu' | GunAnahtari

export type ProgramFiltresi = {
  donem: Donem
  tur: TurSecimi
  ilce: string
  gorunum: GorunumSecimi
  gun: GunSecimi
}

export const VARSAYILAN_FILTRE: ProgramFiltresi = {
  donem: 'haftalik',
  tur: 'tumu',
  ilce: 'tumu',
  gorunum: 'takvim',
  gun: 'tumu',
}

const ILCE_KODLARI: readonly string[] = ILCELER.map((i) => i.value)

type SorguOkuyucu = { get(ad: string): string | null }

/** Adres parametrelerinden filtre; geçersiz değer varsayılana düşer. */
export function filtreyiOku(sorgu: SorguOkuyucu): ProgramFiltresi {
  const donem = sorgu.get('donem')
  const tur = sorgu.get('tur')
  const ilce = sorgu.get('ilce')
  const gorunum = sorgu.get('gorunum')
  const gun = sorgu.get('gun')
  return {
    donem: DONEMLER.find((d) => d === donem) ?? VARSAYILAN_FILTRE.donem,
    tur: TURLER.find((t) => t === tur) ?? VARSAYILAN_FILTRE.tur,
    ilce: ilce !== null && ILCE_KODLARI.includes(ilce) ? ilce : VARSAYILAN_FILTRE.ilce,
    gorunum: gorunum === 'liste' ? 'liste' : VARSAYILAN_FILTRE.gorunum,
    gun: GUN_ANAHTARLARI.find((g) => g === gun) ?? VARSAYILAN_FILTRE.gun,
  }
}

/** Varsayılandan farklı alanlar: adrese yazılacak parametreler (sıra sabit). */
export function filtreParametreleri(f: ProgramFiltresi): Record<string, string> {
  const p: Record<string, string> = {}
  if (f.donem !== VARSAYILAN_FILTRE.donem) p.donem = f.donem
  if (f.tur !== VARSAYILAN_FILTRE.tur) p.tur = f.tur
  if (f.ilce !== VARSAYILAN_FILTRE.ilce) p.ilce = f.ilce
  if (f.gorunum !== VARSAYILAN_FILTRE.gorunum) p.gorunum = f.gorunum
  if (f.gun !== VARSAYILAN_FILTRE.gun) p.gun = f.gun
  return p
}

/** Çizilen görünüm: Takvim yalnızca haftalıkta anlamlıdır; aylık ve dönemlik her zaman liste. */
export function etkinGorunum(f: ProgramFiltresi): GorunumSecimi {
  return f.donem === 'haftalik' && f.gorunum === 'takvim' ? 'takvim' : 'liste'
}

export type GunSutunu<D extends SuzulenDers, N extends { date: string }> = {
  gun: string
  anahtar: GunAnahtari
  oturumlar: Oturum<D>[]
  notlar: N[]
}

export type ProgramGorunumu<D extends SuzulenDers, N extends { date: string }> = {
  /** Haftalık görünümün 7 günü (aylık ve dönemlikte boş). */
  hafta: GunSutunu<D, N>[]
  /** Liste: haftalıkta haftanın oturumları (geçmiş dahil), aylıkta bugünden 60 günün aylık dersleri, dönemlikte bitmemiş programlar. */
  liste: Oturum<D>[]
}

/**
 * Süzülmüş görünüm verisi. Takvim ve ajanda `hafta`'dan, liste `liste`'den çizilir; tür ve ilçe süzgeci dersler üzerinde uygulanır,
 * takvim notları süzülmez. Sıralama `oturumlar` / `donemlikProgramlar`'dan gelir: tarih → saat → başlık.
 */
export function programGorunumu<D extends SuzulenDers, N extends { date: string }>(
  dersler: readonly D[],
  notlar: readonly N[],
  filtre: ProgramFiltresi,
  an: Date,
): ProgramGorunumu<D, N> {
  const uygun = dersSuz(dersler, { tur: filtre.tur, ilce: filtre.ilce })
  const h = haftaAraligi(an)
  const haftaOturumlari = oturumlar(uygun, h.baslangic, h.bitis)
  if (filtre.donem === 'haftalik') {
    const hafta = h.gunler.map((gun) => ({
      gun,
      anahtar: oturumGunAnahtari(gun),
      oturumlar: haftaOturumlari.filter((o) => o.gun === gun),
      notlar: notlar.filter((n) => gunKismi(n.date) === gun),
    }))
    return { hafta, liste: haftaOturumlari }
  }
  if (filtre.donem === 'donemlik') return { hafta: [], liste: donemlikProgramlar(uygun, an) }
  const bugun = istanbulGunu(an)
  const aylik = oturumlar(uygun, bugun, gunEkle(bugun, AYLIK_PENCERE_GUN)).filter(
    (o) => o.ders.period === 'aylik' && o.baslangic.getTime() >= an.getTime(),
  )
  return { hafta: [], liste: aylik }
}

/**
 * Telefon ajandası: "Tümü"de yalnızca dersi olan günler; tek gün seçiliyse o gün (dersi olmasa da, notuyla). `bos`: seçimde ders yok
 * → "Seçtiğiniz gün için ders bulunmuyor." (tek gün seçiliyse notu yine de görünür).
 */
export function ajandaGunleri<D extends SuzulenDers, N extends { date: string }>(
  hafta: readonly GunSutunu<D, N>[],
  gun: GunSecimi,
): { gunler: GunSutunu<D, N>[]; bos: boolean } {
  if (gun === 'tumu') {
    const gunler = hafta.filter((g) => g.oturumlar.length > 0)
    return { gunler, bos: gunler.length === 0 }
  }
  const secili = hafta.find((g) => g.anahtar === gun)
  return { gunler: secili ? [secili] : [], bos: !secili || secili.oturumlar.length === 0 }
}
