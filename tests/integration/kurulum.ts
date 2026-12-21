// Bütünleşik testlerin genel kurulumu: test veritabanı HER KOŞUDA sıfırlanır; şemayı Payload (push) kurar, seed yüklenir.
import type { TestProject } from 'vitest/node'
import { PANEL_TEST_PORTLARI, sunucuAcikMi, testVeritabaniniSifirla, testVeritabaniUri } from '../test-veritabani'

declare module 'vitest' {
  export interface ProvidedContext {
    // Genel kurulumdaki ilk seed'in kayıt sayıları (diğer testler sonradan kayıt ekleyebilir).
    seedSayilari: Record<string, number>
  }
}

export default async function kurulum(proje: TestProject): Promise<() => Promise<void>> {
  const uri = testVeritabaniUri()
  // Panel test sunucusu (3200/3201) aynı test veritabanını kullanır; açıkken sıfırlamak onun altından şemayı çeker (docs/10: ikisi aynı anda koşmaz).
  for (const port of PANEL_TEST_PORTLARI) {
    if (await sunucuAcikMi(port)) {
      throw new Error(`127.0.0.1:${port} üzerinde panel test sunucusu çalışıyor; bütünleşik testler test veritabanını sıfırlar. Önce sunucuyu kapatın.`)
    }
  }
  await testVeritabaniniSifirla(uri)

  // Worker'lar süreç ortamını devralır; kurulumdaki Payload da test veritabanını kullansın.
  process.env.DATABASE_URI = uri
  process.env.APP_ENV = 'development'
  process.env.PAYLOAD_SECRET ||= 'test-gizli-anahtar-test-gizli-anahtar'
  process.env.SITE_NOW ||= '2026-10-27T16:28:00+03:00'
  for (const ad of ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET', 'R2_PUBLIC_URL']) delete process.env[ad]

  // Seed (adım 6'da eklenir): şemayı kurar ve kayıtları yükler.
  const { seedYukle } = await import('../../src/seed/seed')
  const { sayilar } = await seedYukle({ sessiz: true })
  proje.provide('seedSayilari', sayilar)
  // Kurulumdaki bağlantı havuzu kapatılır; testler kendi Payload örneklerini açar.
  const { getPayload } = await import('payload')
  const { default: config } = await import('@payload-config')
  await (await getPayload({ config })).destroy()

  return async () => {}
}
