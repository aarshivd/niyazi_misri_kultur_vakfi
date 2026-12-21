// Panel testlerinin ortak yardımcıları (docs/10 → "Test sunucusu"). Kullanıcılar `pnpm seed --panel-test` ile kurulur.
import path from 'node:path'
import { expect, type APIRequestContext, type Browser, type BrowserContext, type Page } from '@playwright/test'

export type Rol = 'yonetici' | 'editor' | 'cevirmen'

export const EPOSTALAR: Record<Rol, string> = {
  yonetici: 'yonetici@ornek.test',
  editor: 'editor@ornek.test',
  cevirmen: 'cevirmen@ornek.test',
}

export const ROLLER = Object.keys(EPOSTALAR) as Rol[]

// `src/seed/panel-test.ts` → PANEL_TEST_VARSAYILAN_SIFRE ile aynı; betik `PANEL_TEST_PASSWORD`'ü her iki tarafa da verir.
export const SIFRE = process.env.PANEL_TEST_PASSWORD?.trim() || 'Panel-Test-12345'

export const BASE_URL = process.env.PANEL_BASE_URL ?? 'http://127.0.0.1:3200'

export function oturumDosyasi(rol: Rol): string {
  return path.join('test-results', 'panel-oturum', `${rol}.json`)
}

// Kayıtlı oturumla yeni bir tarayıcı bağlamı (aynı oturumla iki bağlam = iki "kullanıcı oturumu", belge kilidi testi için).
export function rolBaglami(browser: Browser, rol: Rol, secenek: Parameters<Browser['newContext']>[0] = {}): Promise<BrowserContext> {
  return browser.newContext({ baseURL: BASE_URL, storageState: oturumDosyasi(rol), locale: 'tr-TR', timezoneId: 'Europe/Istanbul', ...secenek })
}

// Payload REST: oturum çerezi isteğe otomatik eklenir.
export async function apiJson<T = unknown>(istek: APIRequestContext, yol: string): Promise<{ durum: number; govde: T }> {
  const yanit = await istek.get(`/api/${yol}`)
  return { durum: yanit.status(), govde: (await yanit.json().catch(() => null)) as T }
}

// Duyuru oluşturur (varsayılan: yayında). `yayinla = false` → hiç yayınlanmamış taslak. Dönen `slug` başlıktan üretilir.
export async function duyuruOlustur(baglam: BrowserContext, baslik: string, yayinla = true): Promise<{ id: number; slug: string }> {
  const yanit = await baglam.request.post(`/api/announcements?locale=tr${yayinla ? '' : '&draft=true'}`, {
    data: { title: baslik, category: 'duyuru', ...(yayinla ? { _status: 'published' } : {}) },
  })
  expect(yanit.status(), await yanit.text()).toBe(201)
  const { doc } = (await yanit.json()) as { doc: { id: number; slug: string } }
  return doc
}

// Panelin otomatik kaydı: `?draft=true&autosave=true` (yayındaki sürüm değişmez).
export async function otomatikKaydet(baglam: BrowserContext, id: number, veri: Record<string, unknown>): Promise<void> {
  const yanit = await baglam.request.patch(`/api/announcements/${id}?draft=true&autosave=true&locale=tr`, { data: { ...veri, _status: 'draft' } })
  expect(yanit.status(), await yanit.text()).toBe(200)
}

// Taslak kipi çerezleri (`/api/onizleme` verir).
export async function taslakCerezleri(baglam: BrowserContext) {
  return (await baglam.cookies()).filter((c) => c.name.startsWith('__prerender_bypass') || c.name.startsWith('__next_preview_data'))
}

// Kayıt düzenleme ekranını açar ve React'in bağlanmasını (hidrasyon) bekler: denetim kutusu özeti ancak bağlandıktan sonra çizilir; bağlanmadan yazılan değer
// hidrasyonda ezilir. Payload panelin açık dilini ve canlı önizleme tercihini KULLANICIYA KAYDEDER: önceki bir test `?locale=en` açtıysa sonraki sayfa İngilizce
// açılır. Bu yüzden dil, adreste verilmediyse Türkçe olarak sabitlenir.
export async function duzenlemeEkraniAc(sayfa: Page, adres: string): Promise<void> {
  await sayfa.goto(/[?&]locale=/.test(adres) ? adres : `${adres}${adres.includes('?') ? '&' : '?'}locale=tr`)
  await sayfa.locator('[data-denetim-ozeti]').waitFor({ timeout: 90_000 })
}
