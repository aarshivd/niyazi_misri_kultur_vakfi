// İlk yayına kadar tek geçiş: src/migrations/'ı temizleyip `baslangic` geçişini boş şemadan yeniden üretir.
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const klasor = path.resolve('src/migrations')

if (existsSync(path.join(klasor, '.yayinlandi'))) {
  console.error(
    'İlk yayın yapılmış (src/migrations/.yayinlandi var): geçişler artık artımlıdır.\n' +
      'Kullanın: pnpm payload migrate:create <ad> --skip-empty',
  )
  process.exit(1)
}

for (const dosya of readdirSync(klasor)) {
  rmSync(path.join(klasor, dosya), { recursive: true, force: true })
}
// payload.config.ts './migrations'ı içe aktardığı için komut çalışmadan önce geçerli bir index.ts gerekir.
writeFileSync(
  path.join(klasor, 'index.ts'),
  "import type { Migration } from 'payload'\n\nexport const migrations: Migration[] = []\n",
)

const sonuc = spawnSync('pnpm', ['payload', 'migrate:create', 'baslangic', '--skip-empty'], {
  stdio: 'inherit',
  shell: true,
})
process.exit(sonuc.status ?? 1)
