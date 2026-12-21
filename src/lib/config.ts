// Yalnızca sunucu kodundan içe aktarılır (istemci bileşeni process.env okumaz; değer prop olarak gelir).
// Getter kullanılır: değer her okunuşta ortamdan gelir (testte env değişebilir).

type Ortam = Readonly<Record<string, string | undefined>>

export const APP_ORTAMLARI = ['development', 'staging', 'production'] as const
export type AppOrtami = (typeof APP_ORTAMLARI)[number]

export function appEnv(env: Ortam = process.env): AppOrtami {
  const deger = env.APP_ENV?.trim() || 'development'
  if (!(APP_ORTAMLARI as readonly string[]).includes(deger)) {
    throw new Error(`APP_ENV "${deger}" geçersiz; development, staging veya production olmalı`)
  }
  return deger as AppOrtami
}

export function siteUrl(env: Ortam = process.env): string {
  return (env.SITE_URL?.trim() || 'http://localhost:3000').replace(/\/+$/, '')
}

export function vapidPublicKey(env: Ortam = process.env): string {
  return env.VAPID_PUBLIC_KEY?.trim() ?? ''
}

// Bildirim gönderimi için VAPID anahtar çifti ve iletişim adresi (`mailto:` veya `https:`). Üçü de doluysa gönderim açıktır; değilse iş uyarı yazar.
export type VapidAyari = { publicKey: string; privateKey: string; subject: string }

export function vapidAyari(env: Ortam = process.env): VapidAyari | null {
  const publicKey = env.VAPID_PUBLIC_KEY?.trim()
  const privateKey = env.VAPID_PRIVATE_KEY?.trim()
  const subject = env.VAPID_SUBJECT?.trim()
  if (!publicKey || !privateKey || !subject || !/^(mailto:|https:\/\/)/.test(subject)) return null
  return { publicKey, privateKey, subject }
}

export function visualTest(env: Ortam = process.env): boolean {
  return env.VISUAL_TEST?.trim() === '1'
}

// Medya deposu (Cloudflare R2, docs/08 → "Medya deposu"). Değişkenlerin hepsi doluysa R2, değilse yerel disk (public/media) kullanılır.
export type R2Ayari = {
  accountId: string
  accessKeyId: string
  secretAccessKey: string
  bucket: string
  publicUrl: string
}

export function r2Ayari(env: Ortam = process.env): R2Ayari | null {
  const accountId = env.R2_ACCOUNT_ID?.trim()
  const accessKeyId = env.R2_ACCESS_KEY_ID?.trim()
  const secretAccessKey = env.R2_SECRET_ACCESS_KEY?.trim()
  const bucket = env.R2_BUCKET?.trim()
  const publicUrl = env.R2_PUBLIC_URL?.trim().replace(/\/+$/, '')
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicUrl) return null
  return { accountId, accessKeyId, secretAccessKey, bucket, publicUrl }
}

// Cloudflare önbellek temizliği (isteğe bağlı; Acil kaldır). İkisi de doluysa kenar önbelleği API ile temizlenir, değilse sonuç "elle temizleyin" der.
export type CloudflareAyari = { zoneId: string; apiToken: string }

export function cloudflareAyari(env: Ortam = process.env): CloudflareAyari | null {
  const zoneId = env.CLOUDFLARE_ZONE_ID?.trim()
  const apiToken = env.CLOUDFLARE_API_TOKEN?.trim()
  return zoneId && apiToken ? { zoneId, apiToken } : null
}

// `/api/cron/*` uç noktalarının gizli anahtarı. Boşsa uç noktalar her isteği reddeder (docs/09).
export function cronSecret(env: Ortam = process.env): string {
  return env.CRON_SECRET?.trim() ?? ''
}

// Uygulamanın kendi içinden ulaşıldığı adres (Local API yazmalarının yenileme isteği, gece denetimi).
export function internalUrl(env: Ortam = process.env): string {
  return (env.INTERNAL_URL?.trim() || 'http://127.0.0.1:3000').replace(/\/+$/, '')
}

// Diyanet Namaz Vakti API hesabı (docs/08). İkisi de doluysa hesap tanımlıdır; değilse yalnızca Aladhan kullanılır.
export type DiyanetAyari = { email: string; password: string }

export function diyanetAyari(env: Ortam = process.env): DiyanetAyari | null {
  const email = env.DIYANET_EMAIL?.trim()
  const password = env.DIYANET_PASSWORD?.trim()
  return email && password ? { email, password } : null
}

export const config = {
  get APP_ENV() {
    return appEnv()
  },
  get SITE_URL() {
    return siteUrl()
  },
  get VAPID_PUBLIC_KEY() {
    return vapidPublicKey()
  },
  get VISUAL_TEST() {
    return visualTest()
  },
}
