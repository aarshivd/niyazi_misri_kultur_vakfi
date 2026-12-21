// Bir arayüz metninin kaydını bulur, çöpteyse geri yükler, yoksa taslak olarak oluşturur (docs/12 → "Arayüz metinleri": "Değiştir" ve "Marka yazısını düzenle").
// İstemci yardımcısıdır: Payload REST'ini oturum çerezi ve yöneticinin yetkisiyle çağırır. Anahtar benzersizdir; çöpteki kayıt da anahtarı tutar.
type Kayit = { id: string | number; deletedAt?: string | null }

async function json(adres: string, secenek?: RequestInit): Promise<{ ok: boolean; govde: unknown }> {
  const y = await fetch(adres, { credentials: 'include', ...secenek })
  return { ok: y.ok, govde: y.ok ? await y.json().catch(() => null) : null }
}

/** Kaydın kimliğini döner; açılamazsa hata fırlatır. */
export async function uiMetniKaydiniHazirla(anahtar: string): Promise<string | number> {
  const bul = await json(`/api/ui-texts?where[key][equals]=${encodeURIComponent(anahtar)}&trash=true&limit=1&depth=0&draft=true&select[key]=true&select[deletedAt]=true`)
  const mevcut = (bul.govde as { docs?: Kayit[] } | null)?.docs?.[0]
  if (!bul.ok) throw new Error('arayüz metni sorgulanamadı')
  if (mevcut) {
    if (mevcut.deletedAt) {
      const geri = await json(`/api/ui-texts/${mevcut.id}?trash=true`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deletedAt: null }),
      })
      if (!geri.ok) throw new Error('çöpteki arayüz metni geri yüklenemedi')
    }
    return mevcut.id
  }
  const yeni = await json('/api/ui-texts?draft=true&locale=tr', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key: anahtar, _status: 'draft' }),
  })
  const doc = (yeni.govde as { doc?: Kayit } | null)?.doc
  if (!yeni.ok || !doc) throw new Error('arayüz metni oluşturulamadı')
  return doc.id
}
