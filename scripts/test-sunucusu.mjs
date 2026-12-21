// pnpm test:panel · pnpm test:panel:uretim (docs/10 → "Test sunucusu: panel ve dayanıklılık testleri").
// Panel testleri veriyi değiştirir; bu yüzden geliştirme veritabanına değil TEST veritabanına karşı ve kendi sunucusunda çalışır:
//   1. test veritabanını sıfırlar (yalnızca adı `_test` ile biten), seed + gorsel-test + panel-test kullanıcılarını yükler,
//   2. uygulama sunucusunu açar (panel: `next dev -p 3200`; uretim: `next start -p 3201`, önce `pnpm build`),
//   3. `playwright.sunucu.config.ts` ile ilgili projeyi çalıştırır, sunucuyu kapatır, Playwright'ın çıkış koduyla çıkar.
// Kullanım: node scripts/test-sunucusu.mjs <panel|uretim|dayaniklilik> [Playwright bağımsız değişkenleri…]
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readdirSync, rmSync, statSync } from 'node:fs'
import path from 'node:path'

if (existsSync('.env')) process.loadEnvFile('.env')

const { sunucuAcikMi, testVeritabaniniSifirla, testVeritabaniUri, PANEL_TEST_PORTLARI } = await import('../tests/test-veritabani.ts')
const { panelTestSifresi } = await import('../src/seed/panel-test.ts')

// Kip tablosu. `proje`: tek ad veya ad listesi (dayanıklılık: üç genişlik).
const KIPLER = {
  // `distDir`: açık bir `pnpm dev` (aynı proje, `.next/dev` kilidi) ile birlikte çalışabilsin diye ayrı klasör; üretim kipi `pnpm build` çıktısını (`.next`) kullanır.
  panel: { port: 3200, sunucu: 'dev', proje: 'panel', tohum: ['--gorsel-test', '--panel-test'], distDir: '.next-panel-test' },
  uretim: { port: 3201, sunucu: 'start', proje: 'panel-uretim', tohum: ['--gorsel-test', '--panel-test'] },
  // Zorlama verisi (sınırların en fazla değerleri; docs/10 → "Zorlama verisi ve dayanıklılık"): aynı dev sunucusu, üç genişlikte sırayla.
  dayaniklilik: { port: 3200, sunucu: 'dev', proje: ['dayaniklilik-1440', 'dayaniklilik-768', 'dayaniklilik-390'], tohum: ['--gorsel-test', '--zorlama', '--panel-test'], distDir: '.next-panel-test' },
}

const SABIT_AN = '2026-10-27T16:28:00+03:00'
const SAGLIK_ZAMAN_ASIMI_MS = 240_000
const NODE = process.execPath

const [kipAdi, ...playwrightArgumanlari] = process.argv.slice(2)
const kip = KIPLER[kipAdi ?? '']
if (!kip) {
  console.error(`Kullanım: node scripts/test-sunucusu.mjs <${Object.keys(KIPLER).join('|')}> [Playwright bağımsız değişkenleri…]`)
  process.exit(2)
}

function bitir(kod, mesaj) {
  if (mesaj) console.error(mesaj)
  process.exit(kod)
}

// --- Önkoşullar --------------------------------------------------------------------------------------------------------------

let uri
try {
  uri = testVeritabaniUri()
} catch (hata) {
  bitir(1, hata.message)
}

for (const port of PANEL_TEST_PORTLARI) {
  if (await sunucuAcikMi(port)) {
    bitir(1, `127.0.0.1:${port} üzerinde bir sunucu yanıt veriyor (önceki bir koşudan kalmış olabilir). Kapatıp yeniden deneyin; yeniden kullanılmaz.`)
  }
}

if (kip.sunucu === 'start') {
  // Üretim derlemesi taze olmalı: kaynak değiştiyse eski derlemeyi sınamak yanıltır.
  const kimlik = path.join('.next', 'BUILD_ID')
  if (!existsSync(kimlik)) bitir(1, 'Üretim derlemesi yok. Önce: pnpm build')
  const derleme = statSync(kimlik).mtimeMs
  const enYeni = (klasor) => {
    let en = 0
    for (const girdi of readdirSync(klasor, { withFileTypes: true })) {
      const yol = path.join(klasor, girdi.name)
      en = Math.max(en, girdi.isDirectory() ? enYeni(yol) : statSync(yol).mtimeMs)
    }
    return en
  }
  const kaynak = Math.max(enYeni('src'), statSync('next.config.ts').mtimeMs, statSync('package.json').mtimeMs)
  if (kaynak > derleme) bitir(1, 'Üretim derlemesi kaynak kodundan eski. Önce: pnpm build')
}

// --- Ortam -------------------------------------------------------------------------------------------------------------------

const adres = `http://127.0.0.1:${kip.port}`
const sifre = panelTestSifresi()
// Boş dizge (silme değil): `.env`'deki gerçek R2, Diyanet ve VAPID değerleri test sunucusuna sızmasın; Next/Payload boş değeri tanımsız sayar.
const bos = Object.fromEntries(
  ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET', 'R2_PUBLIC_URL', 'DIYANET_EMAIL', 'DIYANET_PASSWORD', 'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'VAPID_SUBJECT'].map((ad) => [ad, '']),
)
const ortam = {
  ...process.env,
  ...bos,
  NODE_OPTIONS: '--no-deprecation',
  DATABASE_URI: uri,
  APP_ENV: 'development',
  PAYLOAD_SECRET: process.env.PAYLOAD_SECRET || 'test-gizli-anahtar-test-gizli-anahtar',
  SITE_URL: adres,
  INTERNAL_URL: adres,
  SITE_NOW: SABIT_AN,
  VISUAL_TEST: '1',
  CRON_SECRET: 'panel-test-cron-anahtari',
  PANEL_TEST_PASSWORD: sifre,
  // Üretim kipinde sayfaları diske yazma: `.next` dizinini `pnpm start:test` ile paylaşıyoruz, test veritabanının sayfaları ona karışmasın.
  ISR_DISKE_YAZMA: '0',
}
delete ortam.PAYLOAD_PUSH

// --- Sürec yönetimi ----------------------------------------------------------------------------------------------------------

let sunucu = null
function sunucuyuKapat() {
  if (!sunucu || sunucu.exitCode !== null || !sunucu.pid) return
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(sunucu.pid), '/T', '/F'], { stdio: 'ignore' })
  else sunucu.kill('SIGTERM')
}
for (const sinyal of ['SIGINT', 'SIGTERM']) {
  process.on(sinyal, () => {
    sunucuyuKapat()
    process.exit(130)
  })
}

async function saglikBekle() {
  const bitis = Date.now() + SAGLIK_ZAMAN_ASIMI_MS
  while (Date.now() < bitis) {
    if (sunucu.exitCode !== null) {
      throw new Error(
        `Sunucu ${sunucu.exitCode} koduyla kapandı; yukarıdaki çıktıya bakın.`,
      )
    }
    if (await sunucuAcikMi(kip.port, 3000)) return
    await new Promise((r) => setTimeout(r, 1000))
  }
  throw new Error(`Sunucu ${SAGLIK_ZAMAN_ASIMI_MS / 1000} sn içinde yanıt vermedi.`)
}

// İlk derleme (geliştirme sunucusu) yavaştır; Playwright zaman aşımlarına girmesin diye sayfalar önceden ısıtılır. Hata önemsizdir.
async function isit() {
  for (const yol of ['/admin/login', '/tr']) {
    try {
      await fetch(`${adres}${yol}`, { signal: AbortSignal.timeout(180_000), cache: 'no-store' })
    } catch (hata) {
      console.warn(`Isıtma atlandı (${yol}): ${hata.message}`)
    }
  }
}

let cikis = 1
try {
  console.log(`Test veritabanı sıfırlanıyor ve yükleniyor (kip: ${kipAdi})…`)
  await testVeritabaniniSifirla(uri)
  const tohum = spawnSync(NODE, ['node_modules/payload/bin.js', 'run', 'scripts/seed.ts', '--', ...kip.tohum], { stdio: 'inherit', env: ortam })
  if (tohum.status !== 0) throw new Error(`Seed başarısız (çıkış ${tohum.status}).`)

  // Dayanıklılık raporu ve ekran görüntüleri her koşuda baştan yazılır.
  if (kipAdi === 'dayaniklilik') rmSync(path.join('test-results', 'dayaniklilik'), { recursive: true, force: true })
  console.log(`Sunucu açılıyor: ${adres} (${kip.sunucu === 'dev' ? 'next dev' : 'next start'})…`)
  // Şema seed ile kuruldu; sunucu yeniden karşılaştırma (push) yapmasın.
  const sunucuOrtami = { ...ortam, PAYLOAD_PUSH: '0', ...(kip.distDir ? { NEXT_DIST_DIR: kip.distDir } : {}) }
  sunucu = spawn(NODE, ['node_modules/next/dist/bin/next', kip.sunucu, '-p', String(kip.port), '-H', '127.0.0.1'], { stdio: 'inherit', env: sunucuOrtami })
  await saglikBekle()
  await isit()

  const projeler = Array.isArray(kip.proje) ? kip.proje : [kip.proje]
  console.log(`Playwright: ${projeler.join(', ')}`)
  const test = spawnSync(
    NODE,
    ['node_modules/@playwright/test/cli.js', 'test', '--config=playwright.sunucu.config.ts', ...projeler.map((p) => `--project=${p}`), ...playwrightArgumanlari],
    { stdio: 'inherit', env: { ...ortam, PANEL_BASE_URL: adres } },
  )
  cikis = test.status ?? 1
} catch (hata) {
  console.error(hata instanceof Error ? hata.message : hata)
  cikis = 1
} finally {
  sunucuyuKapat()
}
process.exit(cikis)
