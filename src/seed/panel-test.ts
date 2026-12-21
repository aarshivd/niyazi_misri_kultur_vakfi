// `pnpm seed --panel-test`: panel uçtan uca testlerinin üç rol kullanıcısı (docs/10 → "Test sunucusu"). Şifre herkesçe bilinen bir test
// şifresi olduğundan yalnızca ADI `_test` ile biten veritabanında ve staging/production dışında çalışır.
import type { Payload } from 'payload'

export const PANEL_TEST_VARSAYILAN_SIFRE = 'Panel-Test-12345'

export type PanelTestKullanicisi = { email: string; role: 'admin' | 'editor' | 'translator'; name: string; languages: string[] }

export const PANEL_TEST_KULLANICILARI: readonly PanelTestKullanicisi[] = [
  { email: 'yonetici@ornek.test', role: 'admin', name: 'Test Yöneticisi', languages: [] },
  { email: 'editor@ornek.test', role: 'editor', name: 'Test Editörü', languages: [] },
  { email: 'cevirmen@ornek.test', role: 'translator', name: 'Test Çevirmeni', languages: ['en', 'ar'] },
]

export function panelTestSifresi(env: Readonly<Record<string, string | undefined>> = process.env): string {
  return env.PANEL_TEST_PASSWORD?.trim() || PANEL_TEST_VARSAYILAN_SIFRE
}

// Reddetme nedeni (boşsa izin var): üretim benzeri ortamda ve test olmayan veritabanında bilinen şifreli kullanıcı oluşturulmaz.
export function panelTestReddi(env: Readonly<Record<string, string | undefined>> = process.env): string | null {
  const appEnv = env.APP_ENV?.trim() || 'development'
  if (appEnv === 'staging' || appEnv === 'production') return `--panel-test APP_ENV=${appEnv} iken çalışmaz.`
  if (!/_test(\?|$)/.test(env.DATABASE_URI ?? '')) {
    return '--panel-test yalnızca adı _test ile biten veritabanında çalışır (DATABASE_URI). `pnpm test:panel` bunu kendisi ayarlar.'
  }
  return null
}

// E-postayla bul-güncelle: varsa rol, diller ve şifre test değerlerine döner (kilitlenmiş hesap da açılır).
export async function panelTestKullanicilariniKur(payload: Payload, env: Readonly<Record<string, string | undefined>> = process.env): Promise<string[]> {
  const ret = panelTestReddi(env)
  if (ret) throw new Error(ret)
  const sifre = panelTestSifresi(env)
  const kurulan: string[] = []
  for (const k of PANEL_TEST_KULLANICILARI) {
    const mevcut = (await payload.find({ collection: 'users', where: { email: { equals: k.email } }, limit: 1, overrideAccess: true })).docs[0]
    const veri = { name: k.name, role: k.role, languages: k.languages as never, password: sifre, loginAttempts: 0, lockUntil: null }
    if (mevcut) {
      await payload.update({ collection: 'users', id: mevcut.id, data: veri as never, overrideAccess: true })
    } else {
      await payload.create({ collection: 'users', data: { email: k.email, ...veri } as never, overrideAccess: true })
    }
    kurulan.push(`${k.email} (${k.role})`)
  }
  return kurulan
}
