import { describe, expect, it } from 'vitest'
import { kullaniciAl, kullaniciIle, payloadAl, type TestKullanicisi } from './yardimci'

// docs/06 → "Erişim", docs/12 → "Roller"

async function restGet(yol: string, sorgu = ''): Promise<Response> {
  const { GET } = await import('@/app/(payload)/api/[...slug]/route')
  return GET(new Request(`http://localhost:3000/api/${yol}${sorgu}`), { params: Promise.resolve({ slug: yol.split('/') }) })
}

describe('ziyaretçi (REST)', () => {
  it.each(['madrasas', 'contact-points', 'users', 'ui-texts', 'announcements', 'lessons', 'registration-programs', 'audit-logs', 'push-subscriptions'])(
    '/api/%s → 403 (veya yok)',
    async (koleksiyon) => {
      const yanit = await restGet(koleksiyon)
      expect([403, 404]).toContain(yanit.status)
      if (koleksiyon !== 'audit-logs') expect(yanit.status).toBe(403)
    },
  )

  it('/api/media → 200 (görseller zaten herkese açık)', async () => {
    const yanit = await restGet('media')
    expect(yanit.status).toBe(200)
    const govde = (await yanit.json()) as { docs: { filename: string }[] }
    expect(govde.docs.length).toBeGreaterThan(0)
  })

  it('tekil kayıtlar ziyaretçiye kapalı', async () => {
    for (const slug of ['globals/appearance', 'globals/admin-settings', 'globals/site-settings']) {
      expect((await restGet(slug)).status, slug).toBe(403)
    }
  })
})

describe('roller', () => {
  let yonetici: TestKullanicisi
  let editor: TestKullanicisi
  let cevirmen: TestKullanicisi

  async function hazirla() {
    const payload = await payloadAl()
    yonetici = await kullaniciAl(payload, 'admin')
    editor = await kullaniciAl(payload, 'editor')
    cevirmen = await kullaniciAl(payload, 'translator', ['en', 'ar'])
    return payload
  }

  it('editör Görünüm ve düzen, Diller ve yasal metinler ve arayüz metinlerine yazamaz; okuyabilir/göremez ayrımı', async () => {
    const payload = await hazirla()
    // Görünüm ve düzen: editör okur, yazamaz
    await expect(payload.findGlobal({ slug: 'appearance', ...kullaniciIle(editor) })).resolves.toBeDefined()
    await expect(payload.updateGlobal({ slug: 'appearance', data: { theme: 'lacivert' }, draft: true, ...kullaniciIle(editor) })).rejects.toThrow()
    await expect(payload.updateGlobal({ slug: 'admin-settings', data: { languages: { en: false } }, draft: true, ...kullaniciIle(editor) })).rejects.toThrow()
    // Arayüz metinleri: editör hiç göremez
    await expect(payload.find({ collection: 'ui-texts', ...kullaniciIle(editor) })).rejects.toThrow()
    await expect(payload.create({ collection: 'ui-texts', data: { key: 'home.hero.lead' }, draft: true, ...kullaniciIle(editor) })).rejects.toThrow()
    // Yönetici yazabilir
    await expect(payload.updateGlobal({ slug: 'appearance', data: { theme: 'zumrut' }, draft: true, ...kullaniciIle(yonetici) })).resolves.toBeDefined()
  })

  it('çevirmen Görünüm ve düzen, Diller ve yasal metinler, arayüz metinleri ve bu kayıtların sürümlerini göremez', async () => {
    const payload = await hazirla()
    await expect(payload.findGlobal({ slug: 'appearance', ...kullaniciIle(cevirmen) })).rejects.toThrow()
    await expect(payload.findGlobal({ slug: 'admin-settings', ...kullaniciIle(cevirmen) })).rejects.toThrow()
    await expect(payload.find({ collection: 'ui-texts', ...kullaniciIle(cevirmen) })).rejects.toThrow()
    await expect(payload.findGlobalVersions({ slug: 'appearance', ...kullaniciIle(cevirmen) })).rejects.toThrow()
    await expect(payload.findGlobalVersions({ slug: 'admin-settings', ...kullaniciIle(editor) })).resolves.toBeDefined()
    await expect(payload.findVersions({ collection: 'ui-texts', ...kullaniciIle(editor) })).rejects.toThrow()
    // Çevirmen içerik koleksiyonlarını okuyabilir
    await expect(payload.find({ collection: 'announcements', ...kullaniciIle(cevirmen) })).resolves.toBeDefined()
  })

  it('sistem koleksiyonları: editör namaz vakitlerini okur ama yazamaz; abonelikleri yalnızca yönetici okur', async () => {
    const payload = await hazirla()
    await expect(payload.find({ collection: 'prayer-times', ...kullaniciIle(editor) })).resolves.toBeDefined()
    await expect(payload.create({ collection: 'prayer-times', data: {} as never, ...kullaniciIle(yonetici) })).rejects.toThrow()
    await expect(payload.find({ collection: 'push-subscriptions', ...kullaniciIle(editor) })).rejects.toThrow()
    await expect(payload.find({ collection: 'push-subscriptions', ...kullaniciIle(yonetici) })).resolves.toBeDefined()
  })

  it('medrese konumu çevirmene görünmez; editör ve yönetici görür', async () => {
    const payload = await hazirla()
    const ara = (k: TestKullanicisi) => payload.find({ collection: 'madrasas', where: { slug: { equals: 'merkez' } }, depth: 0, limit: 1, ...kullaniciIle(k) })
    const trDoc = (await ara(cevirmen)).docs[0] as unknown as Record<string, unknown>
    expect(trDoc).toBeDefined()
    expect(trDoc).not.toHaveProperty('location')
    const edDoc = (await ara(editor)).docs[0] as { location?: { lat?: number } }
    expect(edDoc.location?.lat).toBeTypeOf('number')
    const yoDoc = (await ara(yonetici)).docs[0] as { location?: { lat?: number } }
    expect(yoDoc.location?.lat).toBeTypeOf('number')
  })

  it('yayın onay alanlarını yalnızca yönetici değiştirir (editörün değişikliği yok sayılır)', async () => {
    const payload = await hazirla()
    const m = (await payload.find({ collection: 'madrasas', where: { slug: { equals: 'merkez' } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as {
      id: number
      contactConsent?: boolean
    }
    expect(m.contactConsent).toBe(true)
    await payload.update({ collection: 'madrasas', id: m.id, data: { contactConsent: false }, draft: true, ...kullaniciIle(editor) })
    const sonra = (await payload.findByID({ collection: 'madrasas', id: m.id, depth: 0, draft: true, overrideAccess: true })) as { contactConsent?: boolean }
    expect(sonra.contactConsent).toBe(true)
    await payload.update({ collection: 'madrasas', id: m.id, data: { contactConsent: false }, draft: true, ...kullaniciIle(yonetici) })
    const yoneticiSonra = (await payload.findByID({ collection: 'madrasas', id: m.id, depth: 0, draft: true, overrideAccess: true })) as { contactConsent?: boolean }
    expect(yoneticiSonra.contactConsent).toBe(false)
    // geri al (diğer testler için)
    await payload.update({ collection: 'madrasas', id: m.id, data: { contactConsent: true }, draft: true, overrideAccess: true })
  })

  it('kullanıcılar: herkes yalnızca kendi kaydını görür; rol alanını yalnızca yönetici değiştirir', async () => {
    const payload = await hazirla()
    const editorBakisi = await payload.find({ collection: 'users', ...kullaniciIle(editor) })
    expect(editorBakisi.docs.map((u) => u.id)).toEqual([editor.id])
    const yoneticiBakisi = await payload.find({ collection: 'users', ...kullaniciIle(yonetici) })
    expect(yoneticiBakisi.totalDocs).toBeGreaterThanOrEqual(3)
    await payload.update({ collection: 'users', id: editor.id, data: { role: 'admin' }, ...kullaniciIle(editor) })
    const k = (await payload.findByID({ collection: 'users', id: editor.id, depth: 0, overrideAccess: true })) as { role?: string }
    expect(k.role).toBe('editor')
  })
})
