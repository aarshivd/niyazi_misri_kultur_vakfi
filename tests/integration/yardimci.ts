// Bütünleşik testler için ortak yardımcılar: Payload örneği, rol kullanıcıları ve yerel istek.
import config from '@payload-config'
import { getPayload } from 'payload'
import type { Payload, PayloadRequest } from 'payload'

export async function payloadAl(): Promise<Payload> {
  return getPayload({ config })
}

export type Rol = 'admin' | 'editor' | 'translator'
export type TestKullanicisi = { id: number | string; collection: 'users'; role: Rol; languages?: string[]; email: string }

// Rol kullanıcıları test başına bir kez oluşturulur (aynı e-postayla varsa yeniden kullanılır).
export async function kullaniciAl(payload: Payload, rol: Rol, diller: string[] = rol === 'translator' ? ['en', 'ar'] : []): Promise<TestKullanicisi> {
  const email = `${rol}-${diller.join('-') || 'x'}@ornek.test`
  const mevcut = (await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1, overrideAccess: true })).docs[0]
  const kayit =
    mevcut ??
    (await payload.create({
      collection: 'users',
      data: { email, password: 'Deneme-12345', name: `Test ${rol}`, role: rol, languages: diller as never },
      overrideAccess: true,
    }))
  return { id: kayit.id, collection: 'users', role: rol, languages: diller, email }
}

// Erişim kurallarının uygulandığı Local API çağrısı için ortak seçenekler (`overrideAccess: false`).
export function kullaniciIle(kullanici: TestKullanicisi | null) {
  return { overrideAccess: false, user: kullanici as never }
}

export async function koleksiyonBul(payload: Payload, koleksiyon: string, where: Record<string, unknown>) {
  const sonuc = await payload.find({ collection: koleksiyon as never, where: where as never, limit: 1, depth: 0, trash: true, overrideAccess: true })
  return sonuc.docs[0] as Record<string, unknown> | undefined
}

export type { Payload, PayloadRequest }
