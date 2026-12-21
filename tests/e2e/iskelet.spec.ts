import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-10-27T16:28:00+03:00'))
})

test('ana sayfa açılıyor (tek h1: ana gösterim başlığı)', async ({ page }) => {
  await page.goto('/tr')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('İlim, Ahlak ve Hizmet')
})

test('sağlık uç noktası 200 dönüyor', async ({ request }) => {
  const yanit = await request.get('/api/saglik')
  expect(yanit.status()).toBe(200)
  expect(await yanit.json()).toEqual({ ok: true })
})
