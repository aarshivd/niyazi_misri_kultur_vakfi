// Roller (docs/12 → "Roller"): yönetici, editör, çevirmen. Erişim fonksiyonları bu yardımcıları kullanır.
// Panel erişim fonksiyonlarını `data` olmadan da çağırır; bu yüzden `data?.` kullanılır (ayrıntı: docs/06).
import type { PayloadRequest } from 'payload'

export type Rol = 'admin' | 'editor' | 'translator'

type KullaniciBilgisi = { collection?: string; role?: string | null; languages?: string[] | null; id?: number | string }

export function kullanici(req: PayloadRequest): KullaniciBilgisi | null {
  const k = req.user as KullaniciBilgisi | null | undefined
  return k && k.collection === 'users' ? k : null
}

// Rolü olmayan eski kayıt en az yetkili içerik rolü sayılır (editör; docs/06 → öntanımlı `editor`).
export function rol(req: PayloadRequest): Rol | null {
  const k = kullanici(req)
  if (!k) return null
  if (k.role === 'admin' || k.role === 'translator') return k.role
  return 'editor'
}

export const girisliMi = (req: PayloadRequest): boolean => rol(req) !== null
export const yoneticiMi = (req: PayloadRequest): boolean => rol(req) === 'admin'
export const editorVeyaYoneticiMi = (req: PayloadRequest): boolean => {
  const r = rol(req)
  return r === 'admin' || r === 'editor'
}
export const cevirmenMi = (req: PayloadRequest): boolean => rol(req) === 'translator'

// Çevirmen yalnızca kendi dillerinde yazar (docs/06 → "Çevirmen kuralı"); Türkçe kaynak dil çevirmene kapalıdır.
export function cevirmenDilindeMi(req: PayloadRequest, dil: string | undefined = req.locale ?? undefined): boolean {
  const k = kullanici(req)
  return !!dil && !!k?.languages?.includes(dil)
}
