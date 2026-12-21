type Ortam = Readonly<Record<string, string | undefined>>

// Sunucu açılırken çalışır (src/instrumentation.ts). server-only içermez: birim testi doğrudan çağırır.
export function acilisDenetimi(env: Ortam = process.env): void {
  // Hazırlık ve üretimde `SITE_URL` zorunlu ve `https://` olmalı (docs/09): yoksa canonical, hreflang, site haritası ve paylaşım görseli
  // sessizce `http://localhost:3000`'e işaret ederdi. Geliştirmede yedek adres kullanılır.
  const ortam = env.APP_ENV?.trim()
  if (ortam === 'production' || ortam === 'staging') {
    const adres = env.SITE_URL?.trim() ?? ''
    let gecerli = false
    try {
      gecerli = new URL(adres).protocol === 'https:'
    } catch {
      gecerli = false
    }
    if (!gecerli) {
      throw new Error(
        `APP_ENV=${ortam} iken SITE_URL https:// ile başlayan geçerli bir adres olmalı (örn. https://alanadi.org.tr). Değişkeni tanımlayın.`,
      )
    }
  }
  if (env.APP_ENV?.trim() === 'production' && env.SITE_NOW?.trim()) {
    throw new Error(
      'APP_ENV=production iken SITE_NOW tanımlı olamaz (sabit an yalnızca geliştirme ve test içindir). SITE_NOW değişkenini kaldırın.',
    )
  }
}
