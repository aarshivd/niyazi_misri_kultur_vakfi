import { afterAll } from 'vitest'

// Her bütünleşik test dosyasından önce: test veritabanına bağlan, geliştirme veritabanına DOKUNMA (docs/10 → "Bütünleşik").
// Zamanlayıcı (`jobs.autoRun`) `VITEST` ile kapalıdır; işler testte elle `payload.jobs.run()` ile çalıştırılır.
const test = process.env.DATABASE_URI_TEST
if (!test) throw new Error("DATABASE_URI_TEST tanımlı değil (.env.example'a bakın).")
process.env.DATABASE_URI = test
process.env.APP_ENV = 'development'
process.env.PAYLOAD_SECRET ||= 'test-gizli-anahtar-test-gizli-anahtar'
process.env.SITE_NOW ||= '2026-10-27T16:28:00+03:00'
// R2 değişkenleri yerelde dolu olsa bile testler yerel diske yazar.
for (const ad of ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET', 'R2_PUBLIC_URL']) delete process.env[ad]
// Testler gerçek Diyanet hesabını kullanmaz ve iç yenileme isteği atmaz; ilgili testler değişkenleri kendisi verir (docs/10: dış servisleri taklit et).
for (const ad of ['CRON_SECRET', 'DIYANET_EMAIL', 'DIYANET_PASSWORD', 'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'VAPID_SUBJECT']) delete process.env[ad]
// Şemayı genel kurulum (kurulum.ts) kurdu; her test dosyasında yeniden karşılaştırma yapılmaz.
process.env.PAYLOAD_PUSH = '0'

// Test dosyası bitince Payload bağlantı havuzları kapatılır (Vitest sürecin çıkmasını beklemesin). Payload örnekleri `global._payload` içinde bir
// Map'te (anahtar → { payload }) tutulur.
afterAll(async () => {
  const onbellek = (globalThis as { _payload?: Map<string, { payload?: { destroy?: () => Promise<void> } }> })._payload
  for (const kayit of onbellek?.values() ?? []) await kayit.payload?.destroy?.()
})
