import { defineConfig } from '@playwright/test'

// Yalnızca `scripts/test-sunucusu.mjs` çalıştırır (docs/10 → "Test sunucusu"): test veritabanı ve kendi sunucusu gerekir, `webServer` yok.
// `pnpm test:e2e` bu dosyayı hiç görmez. `dayaniklilik-1440|768|390` projeleri `pnpm test:dayaniklilik` ile (zorlama verisi) çalışır.
const baseURL = process.env.PANEL_BASE_URL ?? 'http://127.0.0.1:3200'

const bagiam = { timezoneId: 'Europe/Istanbul', locale: 'tr-TR' }

export default defineConfig({
  forbidOnly: !!process.env.CI,
  retries: 0,
  // Tek işçi, sıralı: testler aynı kayıtları ve kullanıcıları paylaşır, belge kilidi ve sürüm sayıları birbirini bozmasın.
  workers: 1,
  fullyParallel: false,
  reporter: process.env.CI ? 'github' : 'list',
  outputDir: 'test-results/panel',
  // `next dev` ilk derlemesi ve panel sayfaları yavaştır.
  timeout: 180_000,
  expect: { timeout: 30_000 },
  use: {
    baseURL,
    trace: 'retain-on-failure',
    navigationTimeout: 120_000,
    actionTimeout: 30_000,
    // Servis çalışanı istekleri yakalar ve beklentileri bozar (üretim kipinde kayıtlıdır).
    serviceWorkers: 'block',
    ...bagiam,
  },
  projects: [
    // Her rol bir kez REST ile giriş yapar; oturum `test-results/panel-oturum/<rol>.json` dosyalarına yazılır.
    { name: 'kurulum', testDir: './tests/panel', testMatch: '**/kurulum.setup.ts', use: { browserName: 'chromium' } },
    {
      name: 'panel',
      testDir: './tests/panel',
      testMatch: '**/*.spec.ts',
      dependencies: ['kurulum'],
      use: { browserName: 'chromium', viewport: { width: 1440, height: 900 }, ...bagiam },
    },
    // Dayanıklılık (docs/10): zorlama verisiyle (`pnpm seed --zorlama`) bütün sayfalar üç genişlikte; rapor `test-results/dayaniklilik/rapor.md`.
    ...([1440, 768, 390] as const).map((genislik) => ({
      name: `dayaniklilik-${genislik}`,
      testDir: './tests/dayaniklilik',
      testMatch: '**/*.spec.ts',
      dependencies: ['kurulum'],
      // Windows'ta ağ katmanı yoğun yükte `ERR_NO_BUFFER_SPACE` verebilir (uygulama hatası değil; DURUM → Bilinen sorunlar); bir yeniden deneme yeter.
      retries: 1,
      use: {
        browserName: 'chromium' as const,
        viewport: { width: genislik, height: genislik === 390 ? 844 : 900 },
        ...(genislik === 390 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}),
        ...bagiam,
      },
    })),
    {
      // Üretim derlemesi (`next start`, 3201): zamanlanmış yayın, CSP, Secure çerez ve ISR yalnızca burada sınanır.
      name: 'panel-uretim',
      testDir: './tests/panel-uretim',
      testMatch: '**/*.spec.ts',
      dependencies: ['kurulum'],
      use: { browserName: 'chromium', viewport: { width: 1440, height: 900 }, ...bagiam },
    },
  ],
})
