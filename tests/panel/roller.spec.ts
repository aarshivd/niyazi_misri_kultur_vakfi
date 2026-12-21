import { expect, test } from '@playwright/test'
import { apiJson, EPOSTALAR, ROLLER, rolBaglami } from './yardimci'

// Üç rolle panele giriş (docs/12 → "Roller"). Rollerin ne görüp göremediği ilgili özelliğin spec'lerinde ve görev 19'da sınanır.
const BEKLENEN_ROL = { yonetici: 'admin', editor: 'editor', cevirmen: 'translator' } as const

for (const rol of ROLLER) {
  test(`${rol}: kayıtlı oturumla panel açılır, giriş ekranına dönülmez`, async ({ browser }) => {
    const baglam = await rolBaglami(browser, rol)
    try {
      const sayfa = await baglam.newPage()
      await sayfa.goto('/admin')
      await expect(sayfa).not.toHaveURL(/\/admin\/login/)
      await expect(sayfa.getByRole('navigation').first()).toBeVisible()

      const ben = await apiJson<{ user?: { email?: string; role?: string } }>(baglam.request, 'users/me')
      expect(ben.durum).toBe(200)
      expect(ben.govde.user?.email).toBe(EPOSTALAR[rol])
      expect(ben.govde.user?.role).toBe(BEKLENEN_ROL[rol])
    } finally {
      await baglam.close()
    }
  })
}

test('oturumsuz istek panelde giriş ekranına gider', async ({ browser }) => {
  const baglam = await browser.newContext({ baseURL: process.env.PANEL_BASE_URL ?? 'http://127.0.0.1:3200' })
  try {
    const sayfa = await baglam.newPage()
    await sayfa.goto('/admin')
    await expect(sayfa).toHaveURL(/\/admin\/login/)
  } finally {
    await baglam.close()
  }
})
