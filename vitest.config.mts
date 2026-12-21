import { existsSync } from 'node:fs'
import { defineConfig } from 'vitest/config'

// Yerel .env varsa yükle (CI'da değişkenler ortamdan gelir).
if (existsSync('.env')) process.loadEnvFile('.env')

// İki proje (docs/10 → "Test katmanları"): `birim` (saf, hızlı) ve `butunlesik` (ayrı test veritabanı, sırayla çalışır).
// `include` yalnızca projelerde durur: kökte olsaydı Vitest 5 projelere ekler ve birim testler bütünleşik projede de koşardı.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'node',
    testTimeout: 30_000,
    // next-intl, `next/navigation`'ı uzantısız içe aktarır; Node'un ESM çözümleyicisi bulamaz → Vite çözsün.
    server: { deps: { inline: ['next-intl'] } },
    projects: [
      {
        extends: true,
        test: { name: 'birim', include: ['tests/unit/**/*.test.{ts,tsx}'] },
      },
      {
        extends: true,
        test: {
          name: 'butunlesik',
          include: ['tests/integration/**/*.int.test.ts'],
          fileParallelism: false,
          globalSetup: ['tests/integration/kurulum.ts'],
          setupFiles: ['tests/integration/ortam.ts'],
          testTimeout: 120_000,
          hookTimeout: 180_000,
        },
      },
    ],
  },
})
