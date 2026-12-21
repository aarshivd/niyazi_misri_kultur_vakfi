// Kayıt durumu: tek fonksiyon, her yerde aynı (docs/04-sayfalar/00-ortak-bilesenler.md → "Ortak hesaplar").
// Ana gösterimdeki hap, ana sayfa kayıt kartı ve Kayıt ve İletişim sayfası yalnızca bunları kullanır. Saf; "şimdi" çağıranın verdiği andır.
import { KAYIT_BOLGELERI } from './ilceler'
import { gunFarki, istanbulGunu } from './tarih'

export type BolgeKodu = (typeof KAYIT_BOLGELERI)[number]['value']

export type KayitProgramiGirdisi = { status: string; deadline: string | null }

/** `status === 'open'` ve son başvuru anı geçmemiş. Son başvuru tarihi boşsa durum belirler. */
export function isOpen(program: KayitProgramiGirdisi, an: Date): boolean {
  if (program.status !== 'open') return false
  if (!program.deadline) return true
  const son = new Date(program.deadline)
  return Number.isNaN(son.getTime()) ? true : an.getTime() <= son.getTime()
}

/**
 * Geri sayım: son başvuru gününün İstanbul takvim günü − bugünün günü (27 Ekim → 15 Kasım = 19). 0 = "Son gün".
 * Program açık değilse veya son başvuru tarihi yoksa null (geri sayım gizlenir).
 */
export function geriSayim(program: KayitProgramiGirdisi, an: Date): number | null {
  if (!program.deadline || !isOpen(program, an)) return null
  const son = new Date(program.deadline)
  if (Number.isNaN(son.getTime())) return null
  return Math.max(0, gunFarki(istanbulGunu(an), istanbulGunu(son)))
}

/** `order` sırasındaki (liste zaten sıralı gelir) açık olan ilk program; yoksa null (ana gösterim hapı gizlenir). */
export function acikIlkProgram<P extends KayitProgramiGirdisi>(programlar: readonly P[], an: Date): P | null {
  return programlar.find((p) => isOpen(p, an)) ?? null
}

// --- Kayıt ve İletişim sayfası (docs/04-sayfalar/07-kayit-ve-iletisim.md) -------------------------------------------------------

export const VARSAYILAN_BOLGE: BolgeKodu = 'merkez'
export const BOLGE_KODLARI: readonly BolgeKodu[] = KAYIT_BOLGELERI.map((b) => b.value)

export function bolgeMi(deger: string | null | undefined): deger is BolgeKodu {
  return typeof deger === 'string' && (BOLGE_KODLARI as readonly string[]).includes(deger)
}

/** Program + bölgeye atanmış iletişim noktaları; gelen sıra korunur (liste `order`'a göre sıralı okunur). */
export function findContacts<I extends { programs: readonly string[]; regions: readonly string[] }>(
  iletisimler: readonly I[],
  program: string,
  bolge: string,
): I[] {
  return iletisimler.filter((i) => i.programs.includes(program) && i.regions.includes(bolge))
}

/** Varsayılan program: `isOpen` olan ilk program; hiçbiri açık değilse ilk program; liste boşsa null. */
export function varsayilanProgram<P extends KayitProgramiGirdisi>(programlar: readonly P[], an: Date): P | null {
  return acikIlkProgram(programlar, an) ?? programlar[0] ?? null
}

/** Adresteki `?program` ve `?bolge`: bilinmeyen veya boş değer varsayılana düşer (hata verilmez, adres düzeltilmez). */
export function seciciOku<P extends KayitProgramiGirdisi & { key: string }>(
  sorgu: { program?: string | null; bolge?: string | null },
  programlar: readonly P[],
  an: Date,
): { program: string | null; bolge: BolgeKodu } {
  const istenen = programlar.find((p) => p.key === sorgu.program)
  return {
    program: (istenen ?? varsayilanProgram(programlar, an))?.key ?? null,
    bolge: bolgeMi(sorgu.bolge) ? sorgu.bolge : VARSAYILAN_BOLGE,
  }
}

/**
 * WhatsApp'a gidecek hazır mesaj. İletişim noktasının şablonu yalnızca sayfa dilinde yazılmışsa kullanılır (Türkçeye düşen şablon
 * başka dildeki ziyaretçiye gitmesin); aksi hâlde `varsayilan` (arayüz metninden, sayfa dilinde). `{program}` ve `{bolge}` düz metin
 * olarak yerleşir.
 */
export function hazirMesaj(girdi: {
  sablon: { text: string; lang: string } | null
  dil: string
  varsayilan: string
  program: string
  bolge: string
}): string {
  const { sablon, dil, varsayilan, program, bolge } = girdi
  const metin = sablon && sablon.lang === dil ? sablon.text.trim() : ''
  if (metin === '') return varsayilan
  // Değiştirici fonksiyondur: dize olsaydı `$&`, `$1` gibi diziler özel yorumlanırdı (panelden gelen ad bunları içerebilir).
  return metin.replaceAll('{program}', () => program).replaceAll('{bolge}', () => bolge)
}
