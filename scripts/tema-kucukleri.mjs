// Panelin tema seçici kartları için küçük görseller (docs/12 → "Tema ve ton"): onaylı tema görüntülerinin (design/goruntuler/temalar/) ilk ekranı kırpılıp küçültülür.
// Çıktı public/panel/temalar/ altına yazılır ve depoya alınır; kaynak değişmedikçe yeniden çalıştırmak gerekmez: `node scripts/tema-kucukleri.mjs`.
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const KAYNAK = 'design/goruntuler/temalar'
const HEDEF = 'public/panel/temalar'
// Masaüstü görüntüsünün üstü: üst çubuk + ana gösterim (720 px genişlikte yaklaşık ilk 470 px).
const KIRPMA = { left: 0, top: 0, width: 720, height: 450 }
const GENISLIK = 360

const DOSYALAR = {
  zumrut: 'masaustu--zumrut-gunbatimi.jpg',
  lacivert: 'masaustu--lacivert-gunbatimi.jpg',
  komur: 'masaustu--komur-gunbatimi.jpg',
  gunbatimi: 'masaustu--zumrut-gunbatimi.jpg',
  mavisaat: 'masaustu--zumrut-mavisaat.jpg',
}

await mkdir(HEDEF, { recursive: true })
for (const [ad, dosya] of Object.entries(DOSYALAR)) {
  await sharp(path.join(KAYNAK, dosya))
    .extract(KIRPMA)
    .resize({ width: GENISLIK })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(path.join(HEDEF, `${ad}.jpg`))
  console.log(`${HEDEF}/${ad}.jpg`)
}
