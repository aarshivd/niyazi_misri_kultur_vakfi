// pnpm test:visual [Ekran…] [--masaustu|--telefon] [--kabuk] [--dev]
// Ekran seçimini yapar ve Playwright `gorsel` projesini çalıştırır (docs/10 → "Görsel karşılaştırma yöntemi").
// Uygulama gerekmiyorsa (seçilen ekranların hepsi `hazir: false` ve --kabuk yok) sunucu açılmaz.
import { spawn } from 'node:child_process'

const { argumanlariAyristir, ekranSec, uygulamaGerekliMi } =
  await import('../tests/visual/secim.ts')

let secenekler
let secim
try {
  secenekler = argumanlariAyristir(process.argv.slice(2))
  secim = ekranSec(secenekler)
} catch (hata) {
  console.error(hata instanceof Error ? hata.message : hata)
  process.exit(2)
}

if (secim.length === 0) {
  console.log(
    'Karşılaştırılacak ekran yok (hiçbir ekran hazır değil). Ekran adı verin: pnpm test:visual Ana-Sayfa',
  )
  process.exit(0)
}

const uygulamaGerekli = uygulamaGerekliMi(secim, secenekler.kabuk)
const env = {
  ...process.env,
  GORSEL_SECENEKLER: JSON.stringify(secenekler),
  GORSEL_DEV: secenekler.dev ? '1' : '',
  GORSEL_SUNUCUSUZ: uygulamaGerekli ? '' : '1',
}
if (!uygulamaGerekli)
  console.log(
    'Seçilen ekranlar hazır değil: yalnızca tasarım görüntüsü üretilir, uygulama sunucusu açılmaz.',
  )

const cocuk = spawn(
  process.execPath,
  ['node_modules/@playwright/test/cli.js', 'test', '--project=gorsel', '--reporter=list'],
  {
    stdio: 'inherit',
    env,
  },
)
cocuk.on('exit', (kod) => process.exit(kod ?? 1))
