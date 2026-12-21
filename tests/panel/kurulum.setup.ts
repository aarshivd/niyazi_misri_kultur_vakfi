import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { expect, request, test as kurulum } from '@playwright/test'
import { BASE_URL, EPOSTALAR, oturumDosyasi, ROLLER, SIFRE } from './yardimci'

// Her rol bir kez REST ile giriş yapar ve oturum dosyasını yazar; spec'ler `storageState` olarak okur. Eksik kimlik bilgisinde atlamaz, başarısız olur
// (`pnpm test:panel` kullanıcıları kendisi kurar; elle koşarken önce `pnpm seed --panel-test`).
for (const rol of ROLLER) {
  kurulum(`${rol} girişi`, async () => {
    const baglam = await request.newContext({ baseURL: BASE_URL })
    const yanit = await baglam.post('/api/users/login', { data: { email: EPOSTALAR[rol], password: SIFRE } })
    expect(yanit.status(), `${EPOSTALAR[rol]} ile giriş yapılamadı; test veritabanında kullanıcılar kurulu mu?`).toBe(200)
    const govde = (await yanit.json()) as { user?: { role?: string } }
    const beklenen = { yonetici: 'admin', editor: 'editor', cevirmen: 'translator' }[rol]
    expect(govde.user?.role).toBe(beklenen)
    const dosya = oturumDosyasi(rol)
    mkdirSync(path.dirname(dosya), { recursive: true })
    await baglam.storageState({ path: dosya })
    await baglam.dispose()
  })
}
