// `pnpm seed [--reset] [--gorsel-test]` (seed/README.md). `payload run` bayrakları betiğe geçirmeyebilir; bu yüzden `package.json`
// betiği `payload run scripts/seed.ts --` biçimindedir ve bayraklar doğrudan `process.argv`'den okunur.
import { panelTestReddi } from '../src/seed/panel-test'
import { seedYukle } from '../src/seed/seed'

const bayraklar = new Set(process.argv.slice(2))
const bilinen = new Set(['--reset', '--gorsel-test', '--zorlama', '--panel-test', '--'])
const bilinmeyen = [...bayraklar].filter((b) => b.startsWith('--') && !bilinen.has(b))
if (bilinmeyen.length > 0) {
  console.error(`Bilinmeyen bayrak: ${bilinmeyen.join(' ')}. Kullanım: pnpm seed [--reset] [--gorsel-test] [--zorlama] [--panel-test]`)
  process.exit(1)
}
if (bayraklar.has('--panel-test')) {
  const red = panelTestReddi()
  if (red) {
    console.error(red)
    process.exit(1)
  }
}

const { sayilar } = await seedYukle({
  reset: bayraklar.has('--reset'),
  gorselTest: bayraklar.has('--gorsel-test'),
  zorlama: bayraklar.has('--zorlama'),
  panelTest: bayraklar.has('--panel-test'),
})
console.log('Kayıt sayıları:', Object.entries(sayilar).map(([ad, n]) => `${ad} ${n}`).join(' · '))
