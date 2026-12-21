// Zamanlanmış işleri elle veya Coolify'dan tetikler (docs/09 → "Zamanlanmış görevler"):
//   node scripts/cron.mjs <yenile|namaz-vakitleri|site-denetimi> [--url <taban>]
// → POST <taban>/api/cron/<iş>, `Authorization: Bearer $CRON_SECRET`. Öntanımlı taban INTERNAL_URL, o da yoksa http://127.0.0.1:3000.
// Yerelde: node --env-file=.env scripts/cron.mjs yenile. Başarısızsa çıkış kodu 1 (Coolify günlüğünde görünür). Gizli anahtar yazdırılmaz.
const IS_ADLARI = ['yenile', 'namaz-vakitleri', 'site-denetimi']
const ZAMAN_ASIMI_MS = 5 * 60 * 1000

const [is, ...kalan] = process.argv.slice(2)
const urlSirasi = kalan.indexOf('--url')
const taban = (urlSirasi >= 0 ? kalan[urlSirasi + 1] : process.env.INTERNAL_URL || 'http://127.0.0.1:3000') ?? ''

if (!IS_ADLARI.includes(is ?? '') || taban === '') {
  console.error(`Kullanım: node scripts/cron.mjs <${IS_ADLARI.join('|')}> [--url <taban>]`)
  process.exit(1)
}
const gizli = process.env.CRON_SECRET?.trim()
if (!gizli) {
  console.error('CRON_SECRET tanımlı değil.')
  process.exit(1)
}

try {
  const yanit = await fetch(`${taban.replace(/\/+$/, '')}/api/cron/${is}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${gizli}` },
    signal: AbortSignal.timeout(ZAMAN_ASIMI_MS),
  })
  console.log(`${is}: ${yanit.status} ${await yanit.text()}`)
  process.exit(yanit.ok ? 0 : 1)
} catch (hata) {
  console.error(`${is}: istek başarısız (${hata instanceof Error ? hata.message : 'bilinmeyen hata'})`)
  process.exit(1)
}
