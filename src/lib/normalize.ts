// Arama metni ve kısa ad için Türkçe duyarsız normalleştirme (docs/06 → "Ortak kurallar" `searchText`).
// Arama sorgusu da AYNI fonksiyondan geçer; böylece "Kur'an" = "kuran", "Lem'alar" = "lemalar".
// Saf modül: sunucuda, tarayıcıda ve betiklerde çalışır.

const KESME = /['’‘ʼʻ`´]/g
const HARF_ESLEME: Record<string, string> = {
  ı: 'i',
  ş: 's',
  ğ: 'g',
  ü: 'u',
  ö: 'o',
  ç: 'c',
  â: 'a',
  î: 'i',
  û: 'u',
}
const ESLENECEK = /[ışğüöçâîû]/g

// Küçük harfe çevirip (`I` → `ı`, `İ` → `i`), kesme işaretlerini silip, Türkçe harfleri Latin karşılığına eşler.
function sadelestir(metin: string): string {
  return metin
    .normalize('NFC')
    .toLocaleLowerCase('tr')
    .replace(KESME, '')
    .replace(ESLENECEK, (h) => HARF_ESLEME[h] ?? h)
}

// Arama metni: noktalama boşluğa, art arda boşluk teke iner. Arapça gibi Latin olmayan harfler korunur.
export function aramaMetni(metin: string): string {
  return sadelestir(metin)
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim()
}

// Arama sorgusu uzunluğu: pencere (`maxLength`) ve `/api/ara` aynı sınırı kullanır.
export const ARAMA_EN_AZ = 2
export const ARAMA_EN_FAZLA = 100

// `aramaMetni()`'nden geçmiş sorgu aranmaya değer mi: en az bir kelime ARAMA_EN_AZ karakter olmalı ("a b" iki tek harfli kelimeyle her kaydı eşleştirirdi).
export function aramaYeterliMi(sorgu: string): boolean {
  return sorgu.split(' ').some((kelime) => kelime.length >= ARAMA_EN_AZ)
}

// `[Telefon]`, `[Mahalle]` gibi yer tutucu değer (seed/panel verisi; docs/00 altın kural 8). Alan doğrulaması ve arama metni aynı deseni kullanır.
const YER_TUTUCU_DESENI = /^\[.*\]$/

export function yerTutucuMu(deger: string): boolean {
  return YER_TUTUCU_DESENI.test(deger.trim())
}

// Kısa ad (adres): "Kur'an-ı Kerim Kış Dönemi" → "kuran-i-kerim-kis-donemi". Kesme işareti silinir (tire olmaz).
export function kisaAd(metin: string, enFazla = 80): string {
  const ad = sadelestir(metin)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return ad.slice(0, enFazla).replace(/-+$/g, '')
}

// Kısa ad geçerli mi? (küçük Latin harf, rakam ve tek tire; baş ve sonda tire yok)
export const KISA_AD_DESENI = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function kisaAdGecerliMi(ad: string): boolean {
  return KISA_AD_DESENI.test(ad)
}
