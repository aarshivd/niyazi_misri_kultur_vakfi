import { defineConfig, devices } from '@playwright/test'

const bagiam = {
  timezoneId: 'Europe/Istanbul',
  locale: 'tr-TR',
}

// Görsel karşılaştırma (scripts/test-gorsel.mjs): --dev çalışan `pnpm dev:test` sunucusunu (3000) kullanır;
// seçilen ekranların hepsi hazır değilse sunucu hiç açılmaz.
const gorselDev = process.env.GORSEL_DEV === '1'
const sunucusuz = process.env.GORSEL_SUNUCUSUZ === '1'
// `GORSEL_ADRES`: başka bir porttaki çalışan sunucu (ör. 3100 başka bir süreçte doluysa kendi `start:test` sunucunuz); `webServer` açılmaz.
const ozelAdres = process.env.GORSEL_ADRES?.replace(/\/+$/, '')
const sunucuAcma = gorselDev || sunucusuz || !!ozelAdres
const baseURL = ozelAdres ?? (gorselDev ? 'http://127.0.0.1:3000' : 'http://127.0.0.1:3100')

// `tests/e2e-sira` dosyaları art arda koşar (aşağıda). Yeni dosya eklenirse `sira` projesi (zincirin sonu) onu kendiliğinden alır.
const SIRA_ZINCIRI = [
  { ad: 'sira-ana-sayfa', dosya: 'ana-sayfa-sira' },
  { ad: 'sira-risale', dosya: 'risale-sira' },
  { ad: 'sira-sayfalar', dosya: 'sayfalar-sira' },
] as const

export default defineConfig({
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? 'github' : 'list',
  // Playwright çıktı klasörünü her koşuda temizler; görsel rapor test-results/visual altında durur.
  outputDir: 'test-results/playwright',
  use: {
    baseURL,
    trace: 'on-first-retry',
    // Servis çalışanı (üretim derlemesinde kayıtlıdır) `page.route` taklitlerini ve önbelleksiz beklentileri bozar; yalnızca `pwa.spec.ts` açar.
    serviceWorkers: 'block',
    ...bagiam,
  },
  projects: [
    {
      name: 'masaustu',
      // `tests/tema` (tema matrisi; docs/10 → "Tema matrisi") yalnızca bu projede çalışır: 390 px genişliği test içinde kendisi sınar.
      testDir: './tests',
      testMatch: ['e2e/**/*.spec.ts', 'tema/**/*.spec.ts'],
      grepInvert: /@ios/,
      use: { browserName: 'chromium', viewport: { width: 1440, height: 900 }, ...bagiam },
    },
    {
      name: 'telefon',
      testDir: './tests/e2e',
      grepInvert: /@ios/,
      use: {
        browserName: 'chromium',
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        userAgent: devices['Pixel 7'].userAgent,
        ...bagiam,
      },
    },
    // Görünüm ve düzen kaydını (ve yönetici hesabını) geçici değiştiren testler: öteki uçtan uca testler bittikten sonra, DOSYA DOSYA art arda çalışır.
    // Aynı kaydı paylaşan dosyalar paralel koşunca (işçi sayısı kadar) birbirinin yazımını bozar ve yönetici girişi karışır; bu yüzden zincirleme projeler:
    // `sira-ana-sayfa` → `sira-risale` → `sira-sayfalar` → `sira` (öteki bütün dosyalar). `--project=sira` bütün zinciri bağımlılıklarıyla çalıştırır.
    ...SIRA_ZINCIRI.map(({ ad, dosya }, i) => ({
      name: ad,
      testDir: './tests/e2e-sira',
      testMatch: `**/${dosya}.spec.ts`,
      dependencies: i === 0 ? ['masaustu', 'telefon', 'ios'] : [SIRA_ZINCIRI[i - 1]!.ad],
      use: { browserName: 'chromium' as const, viewport: { width: 1440, height: 900 }, ...bagiam },
    })),
    {
      name: 'sira',
      testDir: './tests/e2e-sira',
      testIgnore: SIRA_ZINCIRI.map(({ dosya }) => `**/${dosya}.spec.ts`),
      dependencies: [SIRA_ZINCIRI[SIRA_ZINCIRI.length - 1]!.ad],
      use: { browserName: 'chromium', viewport: { width: 1440, height: 900 }, ...bagiam },
    },
    {
      // Yalnızca iOS'a özgü testler (başlığında @ios)
      name: 'ios',
      testDir: './tests/e2e',
      grep: /@ios/,
      use: { ...devices['iPhone 13'], ...bagiam },
    },
    {
      // Tasarımla yan yana karşılaştırma: `pnpm test:visual` (kendi bağlamlarını açar)
      name: 'gorsel',
      testDir: './tests/visual',
      testMatch: '**/*.spec.ts',
      fullyParallel: false,
      use: { browserName: 'chromium', ...bagiam },
    },
  ],
  webServer: sunucuAcma
    ? undefined
    : {
        command: 'pnpm start:test',
        url: 'http://127.0.0.1:3100/api/saglik',
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
})
