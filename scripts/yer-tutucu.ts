// `pnpm denetle:yer-tutucu` (docs/10 → "Denetim betikleri"): veritabanında köşeli parantezli yer tutucu (`[Telefon]`, `[Ad Soyad]`) içeren yayındaki
// kayıtları listeler. Yayın öncesi kontroldür ve bilgi amaçlıdır (çıkış kodu her zaman 0): bulgu varsa "yayına hazır değil" demektir, ama seed'deki yer
// tutucular geliştirme ortamında beklenir. Site durumu ekranındaki `yer-tutucu` kontrolünün aynısıdır (`src/lib/site-durumu/kontroller/icerik.ts`).
import config from '@payload-config'
import { getPayload } from 'payload'
import { yerTutucu } from '../src/lib/site-durumu/kontroller/icerik'
import { siteVerisiTopla } from '../src/lib/site-durumu/veri'

const payload = await getPayload({ config })
const simdi = new Date()
const bulgular = yerTutucu.calistir(await siteVerisiTopla(payload, simdi), simdi)

if (bulgular.length === 0) {
  console.log('Yer tutucu denetimi: köşeli parantezli yer tutucu içeren yayındaki kayıt yok.')
} else {
  console.log(`Yer tutucu denetimi: ${bulgular.length} kayıtta köşeli parantezli yer tutucu var (yayın öncesi doldurulmalı):`)
  for (const b of bulgular) console.log(`  - ${b.mesaj}${b.duzelt ? `  → ${b.duzelt}` : ''}`)
}
process.exit(0)
