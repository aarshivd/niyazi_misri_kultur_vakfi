// Uygulama içi hız sınırı (docs/02 → Güvenlik): bellek içi, kayan pencere. Tek sunucu olduğu için paylaşılan depo gerekmez;
// süreç yeniden başlayınca sayaçlar sıfırlanır (kabul edilir).
// İstemci anahtarı `CF-Connecting-IP`'tir (sunucu güvenlik duvarı yalnızca Cloudflare'e açıktır; başlık taklit edilemez).
//  - Yalnızca geliştirmede başlık yoksa `x-forwarded-for`'un ilk değeri, o da yoksa ortak "yerel" anahtar kullanılır.
//  - Üretimde/hazırlıkta `CF-Connecting-IP` taşımayan istek yalnızca sunucunun kendi içinden gelebilir (INTERNAL_URL): MUAFTIR.
// IP adresi hiçbir yere yazılmaz: yalnızca bellekteki anahtar olarak durur, günlüğe girmez.
import { appEnv } from './config'

export type HizSonucu = { izin: true } | { izin: false; retryAfter: number }

export type HizSiniri = {
  // `simdi`: milisaniye (Date.now() biçimi); yalnızca test içindir.
  denetle: (istek: Request, simdi?: number) => HizSonucu
}

// Sınırlayıcı başına en fazla bu kadar istemci anahtarı tutulur (bellek sızıntısı olmasın); aşımda en eski erişilenler atılır.
const EN_FAZLA_ANAHTAR = 10_000
const ANAHTAR_UZUNLUGU = 64
// Her denetimde en eski erişilen bu kadar kovanın süresi dolmuş mu bakılır (dolmuşsa silinir): bellek kendiliğinden küçülür.
const TEMIZLIK_ADIMI = 3

type Kovalar = Map<string, number[]>

// Aynı ad aynı depoyu kullanır (modül yeniden değerlendirilse de sayaçlar bölünmez); testler hepsini birden sıfırlar.
const depolar = new Map<string, Kovalar>()

function istemciAnahtari(istek: Request): string | null {
  const cf = istek.headers.get('cf-connecting-ip')?.trim()
  if (cf) return cf.slice(0, ANAHTAR_UZUNLUGU)
  if (appEnv() !== 'development') return null
  const xff = istek.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return xff ? xff.slice(0, ANAHTAR_UZUNLUGU) : 'yerel'
}

export function hizSiniri({ ad, limit, pencereMs = 60_000 }: { ad: string; limit: number; pencereMs?: number }): HizSiniri {
  let kovalar = depolar.get(ad)
  if (!kovalar) {
    kovalar = new Map()
    depolar.set(ad, kovalar)
  }
  const depo: Kovalar = kovalar

  function eskiyiTemizle(simdi: number): void {
    let adim = 0
    for (const [anahtar, zamanlar] of depo) {
      if (adim++ >= TEMIZLIK_ADIMI) break
      const son = zamanlar[zamanlar.length - 1]
      if (son === undefined || son <= simdi - pencereMs) depo.delete(anahtar)
    }
  }

  return {
    denetle(istek, simdi = Date.now()) {
      const anahtar = istemciAnahtari(istek)
      if (anahtar === null) return { izin: true }
      eskiyiTemizle(simdi)

      const onceki = depo.get(anahtar) ?? []
      // Erişilen anahtar Map'in sonuna taşınır: baştaki her zaman en eski erişilendir.
      depo.delete(anahtar)
      const zamanlar = onceki.filter((t) => t > simdi - pencereMs)

      if (zamanlar.length >= limit) {
        depo.set(anahtar, zamanlar)
        const bekleme = (zamanlar[0] as number) + pencereMs - simdi
        return { izin: false, retryAfter: Math.max(1, Math.ceil(bekleme / 1000)) }
      }

      zamanlar.push(simdi)
      depo.set(anahtar, zamanlar)
      while (depo.size > EN_FAZLA_ANAHTAR) {
        const enEski = depo.keys().next().value
        if (enEski === undefined) break
        depo.delete(enEski)
      }
      return { izin: true }
    },
  }
}

// Yalnızca testler için: bütün sınırlayıcıların sayaçlarını siler.
export function hizSiniriniSifirla(): void {
  for (const depo of depolar.values()) depo.clear()
}

// Yalnızca testler için: adlı sınırlayıcının bellekte tuttuğu istemci anahtarı sayısı.
export function hizSiniriBoyutu(ad: string): number {
  return depolar.get(ad)?.size ?? 0
}
