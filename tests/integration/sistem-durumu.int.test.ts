import type { Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { ilkGorulmeyiYaz, isKaydet, sistemDurumuOku } from '@/lib/sistem-durumu'
import { kullaniciAl, kullaniciIle, payloadAl } from './yardimci'

// `system-status` tekil kaydı ve `site-checks` koleksiyonu (docs/06; görev 19): ilk görülme bir kez yazılır, işler son çalışmalarını kaydeder,
// başarısız çalışma önceki başarılı zamanı bozmaz, panelden kimse yazamaz, çevirmen okuyamaz.
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

// Grup alanları kısmi veriyle birleşir: boş nesne eski değerleri silmez, bu yüzden değerler açıkça null yapılır.
const BOS_IS = { lastRunAt: null, lastSuccessAt: null, ok: null, message: null }

let payload: Payload

async function sifirla(): Promise<void> {
  await payload.updateGlobal({
    slug: 'system-status',
    data: { firstSeenAt: null, jobs: { nightlyRefresh: BOS_IS, prayerTimes: BOS_IS, notifications: BOS_IS, siteCheck: BOS_IS } },
    overrideAccess: true,
    context: { disableRevalidate: true, fromJob: true },
  })
}

beforeAll(async () => {
  payload = await payloadAl()
  await sifirla()
})

afterAll(async () => {
  await sifirla()
})

describe('system-status', () => {
  it('ilk görülme bir kez yazılır, ikinci açılış değiştirmez', async () => {
    expect((await sistemDurumuOku(payload)).firstSeenAt).toBeNull()
    await ilkGorulmeyiYaz(payload)
    const ilk = (await sistemDurumuOku(payload)).firstSeenAt
    expect(ilk).not.toBeNull()
    await ilkGorulmeyiYaz(payload)
    expect((await sistemDurumuOku(payload)).firstSeenAt).toBe(ilk)
  })

  it('başarılı çalışma son çalışmayı ve son başarılı çalışmayı yazar', async () => {
    await isKaydet(payload, 'nightlyRefresh', { ok: true, mesaj: 'Bütün sayfalar yenilendi' })
    const is = (await sistemDurumuOku(payload)).jobs.nightlyRefresh
    expect(is.ok).toBe(true)
    expect(is.lastRunAt).not.toBeNull()
    expect(is.lastSuccessAt).toBe(is.lastRunAt)
    expect(is.message).toBe('Bütün sayfalar yenilendi')
  })

  it('başarısız çalışma önceki başarılı zamanı korur ve diğer işlere dokunmaz', async () => {
    await isKaydet(payload, 'prayerTimes', { ok: true })
    const basarili = (await sistemDurumuOku(payload)).jobs.prayerTimes.lastSuccessAt
    await isKaydet(payload, 'prayerTimes', { ok: false, mesaj: 'eksik: 2 yer' })
    const durum = await sistemDurumuOku(payload)
    expect(durum.jobs.prayerTimes.ok).toBe(false)
    expect(durum.jobs.prayerTimes.lastSuccessAt).toBe(basarili)
    expect(durum.jobs.prayerTimes.message).toBe('eksik: 2 yer')
    expect(durum.jobs.nightlyRefresh.ok).toBe(true)
    expect(durum.jobs.siteCheck.lastRunAt).toBeNull()
  })

  it('uzun mesaj 300 karaktere kısaltılır', async () => {
    await isKaydet(payload, 'notifications', { ok: true, mesaj: 'x'.repeat(500) })
    expect((await sistemDurumuOku(payload)).jobs.notifications.message).toHaveLength(300)
  })

  it('yönetici ve editör okur, çevirmen okuyamaz; kimse panelden yazamaz', async () => {
    const yonetici = await kullaniciAl(payload, 'admin')
    const editor = await kullaniciAl(payload, 'editor')
    const cevirmen = await kullaniciAl(payload, 'translator')
    await expect(payload.findGlobal({ slug: 'system-status', ...kullaniciIle(yonetici) })).resolves.toBeTruthy()
    await expect(payload.findGlobal({ slug: 'system-status', ...kullaniciIle(editor) })).resolves.toBeTruthy()
    await expect(payload.findGlobal({ slug: 'system-status', ...kullaniciIle(cevirmen) })).rejects.toThrow()
    await expect(
      payload.updateGlobal({ slug: 'system-status', data: { firstSeenAt: new Date().toISOString() }, ...kullaniciIle(yonetici) }),
    ).rejects.toThrow()
  })
})

describe('site-checks', () => {
  it('panelden oluşturulamaz, silinemez; iş (overrideAccess) yazar ve yönetici ile editör okur', async () => {
    const yonetici = await kullaniciAl(payload, 'admin')
    const editor = await kullaniciAl(payload, 'editor')
    const cevirmen = await kullaniciAl(payload, 'translator')
    const veri = { startedAt: new Date().toISOString(), result: 'clean' as const, findings: [] }
    await expect(payload.create({ collection: 'site-checks', data: veri, ...kullaniciIle(yonetici) })).rejects.toThrow()
    const kayit = await payload.create({
      collection: 'site-checks',
      data: { ...veri, findings: [{ check: 'yer-tutucu', level: 'warning', message: 'Örnek', url: '/tr' }], stats: { sayfa: 3 } },
      overrideAccess: true,
    })
    await expect(payload.findByID({ collection: 'site-checks', id: kayit.id, ...kullaniciIle(editor) })).resolves.toBeTruthy()
    await expect(payload.find({ collection: 'site-checks', ...kullaniciIle(cevirmen) })).rejects.toThrow()
    await expect(payload.delete({ collection: 'site-checks', id: kayit.id, ...kullaniciIle(yonetici) })).rejects.toThrow()
    await payload.delete({ collection: 'site-checks', id: kayit.id, overrideAccess: true })
  })
})
