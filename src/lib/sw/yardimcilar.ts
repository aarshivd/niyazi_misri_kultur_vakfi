// Servis çalışanının (`src/sw.ts`) saf mantığı: servis çalışanı ortamından bağımsızdır, birim testlenir. Bu dosya servis çalışanına paketlendiği
// için Next, React veya sunucu modüllerini içe aktarmaz.

/** Hiçbir zaman önbelleğe alınmayan ve servis çalışanının karışmadığı yollar (docs/04-sayfalar/08 → "Çevrim dışı sayfası"). */
export function yasakliYol(yol: string): boolean {
  return yol === '/admin' || yol.startsWith('/admin/') || yol.startsWith('/api/') || yol.startsWith('/serwist/')
}

/**
 * Sayfa yanıtı önbelleğe yazılabilir mi? Yalnızca `200` ve `Cache-Control`'de `no-store`/`private` olmayanlar: taslak önizleme (Next
 * `private, no-store` verir) ve oturuma bağlı yanıtlar bir daha ziyaretçiye çevrim dışı verilmesin (altın kural 4: taslak ziyaretçiye görünmez).
 */
export function onbellegeAlinabilirMi(durum: number, cacheControl: string | null): boolean {
  if (durum !== 200) return false
  return !/(^|[\s,])(no-store|private)(?=$|[\s,=])/i.test(cacheControl ?? '')
}

export type IstekOzeti = { kip: string; hedef: string; rscBasligi: boolean; yol: string }

/**
 * Sayfa (HTML belgesi) isteği mi? Tarayıcı gezinmesi (`navigate`) ve `SerwistProvider`'ın istemci içi gezinmede gönderdiği `CACHE_URLS` iletisi
 * (kip `cors`, hedef boş, RSC başlığı yok): ikincisi sayesinde bağlantıdan açılan sayfalar da çevrim dışı açılır. Next'in RSC/ön yükleme
 * istekleri (`RSC` başlığı), uzantılı dosyalar ve `/_next/` hariç.
 */
export function sayfaIstegiMi({ kip, hedef, rscBasligi, yol }: IstekOzeti): boolean {
  if (yasakliYol(yol)) return false
  if (kip === 'navigate') return true
  return hedef === '' && !rscBasligi && !yol.startsWith('/_next/') && !/\.[a-z0-9]+$/i.test(yol)
}

export type BildirimVerisi = { title: string; body: string; url: string; lang: string }

const DILLER = ['tr', 'en', 'ar', 'ku', 'zza']

/** `push` olayının gövdesi (`lib/bildirim/icerik.ts` üretir). Geçersizse null: bildirim gösterilmez. */
export function bildirimVerisiniOku(ham: unknown): BildirimVerisi | null {
  if (!ham || typeof ham !== 'object') return null
  const { title, body, url, lang } = ham as Record<string, unknown>
  if (typeof title !== 'string' || title.trim() === '') return null
  return {
    title: title.trim().slice(0, 200),
    body: typeof body === 'string' ? body.slice(0, 400) : '',
    url: typeof url === 'string' ? url : '/',
    lang: typeof lang === 'string' && DILLER.includes(lang) ? lang : 'tr',
  }
}

/** Bildirime tıklanınca açılacak adres: yalnızca aynı kökenli yol; aksi hâlde ana sayfa. */
export function hedefAdresi(ham: unknown, kaynak: string): string {
  if (typeof ham !== 'string' || !ham.startsWith('/')) return '/'
  try {
    const adres = new URL(ham, kaynak)
    return adres.origin === new URL(kaynak).origin ? `${adres.pathname}${adres.search}${adres.hash}` : '/'
  } catch {
    return '/'
  }
}

/** Çevrim dışı sayfasının HTML'inde geçen `/_next/static/` dosyaları (CSS, betik): sayfa çevrim dışı da çizilsin diye önceden önbelleğe alınır. */
export function statikAdresleri(html: string): string[] {
  const adresler = new Set<string>()
  for (const eslesme of html.matchAll(/(?:href|src)="(\/_next\/static\/[^"?#]+)"/g)) adresler.add(eslesme[1]!)
  return [...adresler]
}

/** CSS içindeki `url(...)` başvuruları (yazı tipi dosyaları) `/_next/static/` altındaysa, CSS adresine göre çözülmüş mutlak yol olarak. */
export function cssStatikAdresleri(css: string, cssAdresi: string): string[] {
  const adresler = new Set<string>()
  for (const eslesme of css.matchAll(/url\(\s*["']?([^"')\s]+)["']?\s*\)/g)) {
    try {
      const adres = new URL(eslesme[1]!, new URL(cssAdresi, 'https://yerel.invalid'))
      if (adres.origin === 'https://yerel.invalid' && adres.pathname.startsWith('/_next/static/')) adresler.add(adres.pathname)
    } catch {
      // Çözülemeyen başvuru atlanır.
    }
  }
  return [...adresler]
}
