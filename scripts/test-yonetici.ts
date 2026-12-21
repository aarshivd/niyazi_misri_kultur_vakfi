// `pnpm test:yonetici`: yerel geliştirme veritabanında testlerde kullanılacak yönetici hesabını kurar (kullanıcı kararı, 2026-10-28:
// bütün görevler bitene kadar bu hesapla panelden yayınlama gibi oturum gerektiren denetimler yapılır).
// Kimlik bilgisi `.env*` dosyalarına YAZILMAZ; git dışı `tests/.yonetici.json` dosyasına rastgele parolayla yazılır ve testler oradan okur.
// Hesap varsa parola korunur (dosya yoksa yenilenir). Üretim veritabanında ÇALIŞTIRMAYIN (APP_ENV=production iken reddeder).
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import config from '@payload-config'
import { getPayload } from 'payload'

const DOSYA = 'tests/.yonetici.json'
const EPOSTA = 'test-yonetici@niyazimisri.local'

if (process.env.APP_ENV === 'production') {
  console.error('Test yöneticisi üretim ortamında kurulmaz.')
  process.exit(1)
}

const payload = await getPayload({ config })
const mevcutDosya: { email?: string; password?: string } | null = existsSync(DOSYA) ? JSON.parse(readFileSync(DOSYA, 'utf8')) : null
const parola = mevcutDosya?.email === EPOSTA && mevcutDosya.password ? mevcutDosya.password : randomBytes(18).toString('base64url')

const var_ = (await payload.find({ collection: 'users', where: { email: { equals: EPOSTA } }, limit: 1, overrideAccess: true })).docs[0]
if (var_) {
  await payload.update({ collection: 'users', id: var_.id, data: { password: parola, role: 'admin' }, overrideAccess: true })
} else {
  await payload.create({ collection: 'users', data: { email: EPOSTA, password: parola, name: 'Test Yöneticisi', role: 'admin' }, overrideAccess: true })
}
writeFileSync(DOSYA, JSON.stringify({ email: EPOSTA, password: parola }, null, 2) + '\n')
console.log(`Test yöneticisi hazır: ${EPOSTA} (kimlik bilgisi ${DOSYA}, git dışı)`)
process.exit(0)
