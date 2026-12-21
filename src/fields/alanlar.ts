// Alan kurucuları: görsel, ilişki ve koşullu zorunlu alanlar. Denetimler `admin.custom` işaretleriyle kural motoruna (`lib/denetim/motor.ts`) bağlanır:
// işaretler `admin.custom`'dadır çünkü panelin istemci yapılandırması kök `custom`'ı siler, `admin.custom`'ı korur (denetim kutusu tarayıcıda da çalışır).
import type { Field, Validate } from 'payload'
import { editorVeyaYoneticiMi } from '@/access/roller'
import { adresDenetle } from '@/lib/adresler'
import { gorselAciklamasi, type GorselKullanimi } from '@/lib/icerik-sinirlari'

type Veri = Record<string, unknown>

// Görsel alanı: ölçü kuralı `custom.gorselKullanimi` ile yayın denetimine bağlanır (docs/12 → "Görsel kuralları"); alanın açıklaması
// gereken ölçüyü yazar. SVG yalnızca logo alanında seçilebilir (medya kütüphanesi SVG'yi alan düzeyinde süzer: `filterOptions`).
export function gorselAlani(
  kullanim: GorselKullanimi,
  ayar: { name: string; label: string; required?: boolean; hasMany?: boolean; minRows?: number; maxRows?: number; description?: string; admin?: Record<string, unknown> },
): Field {
  const { admin, description, ...geri } = ayar
  return {
    ...geri,
    type: 'upload',
    relationTo: 'media',
    admin: { ...admin, custom: { ...((admin?.custom as Record<string, unknown> | undefined) ?? {}), gorselKullanimi: kullanim }, description: description ?? gorselAciklamasi(kullanim) },
    ...(kullanim === 'logo' ? {} : { filterOptions: { mimeType: { not_equals: 'image/svg+xml' } } }),
  } as Field
}

// İlişki alanı: hedef yayınlanırken yayında ve çöpte olmayan bir kayıt olmalı (yalnızca alan değiştiyse engel; docs/12).
export function iliskiAlani(ayar: {
  name: string
  label: string
  relationTo: string
  adi: string
  hasMany?: boolean
  required?: boolean
  description?: string
  admin?: Record<string, unknown>
  access?: Field extends { access?: infer A } ? A : never
}): Field {
  const { adi, admin, description, ...geri } = ayar
  return {
    ...geri,
    type: 'relationship',
    admin: { ...admin, custom: { ...((admin?.custom as Record<string, unknown> | undefined) ?? {}), iliskiYayinda: adi }, ...(description ? { description } : {}) },
  } as Field
}

// Koşullu zorunlu alan: `kosul` doğruysa değer boş bırakılamaz. Taslakta doğrulama kapalı olduğundan yalnızca yayında çalışır;
// koşul sağlanmıyorsa Payload alanı zaten doğrulamaz (`admin.condition`).
export function kosulluZorunlu(kosul: (veri: Veri) => boolean, mesaj: string): Validate {
  return (deger, { data }) => {
    if (!kosul(data as Veri)) return true
    const bos = deger === undefined || deger === null || deger === '' || (Array.isArray(deger) && deger.length === 0)
    return bos ? mesaj : true
  }
}

// İç adres alanı: biçim denetimi alan doğrulamasında; hedef varlığı ve gizli bölüm denetimi yayın kancasında (`custom.icAdres`).
export function icAdresAlani(ayar: { name: string; label: string; description?: string; disAdres?: boolean; required?: boolean }): Field {
  const { disAdres, description, ...geri } = ayar
  return {
    ...geri,
    type: 'text',
    admin: {
      custom: { icAdres: { disAdres: disAdres === true } },
      description:
        description ??
        (disAdres
          ? 'Dil öneki olmadan site adresi (/programlar?tur=kuran) veya https:// ile başlayan dış adres.'
          : 'Dil öneki olmadan site adresi yazın (örn. /programlar?tur=kuran veya /kayit-ve-iletisim#kayit).'),
      placeholder: '/programlar',
    },
    validate: (deger: unknown, { previousValue }: { previousValue?: unknown }) => {
      if (deger === undefined || deger === null || deger === '') return true
      if (deger === previousValue) return true
      const engel = adresDenetle(String(deger), { disAdres: disAdres === true }).find((b) => b.seviye === 'engel')
      return engel ? `${engel.mesaj}${engel.oneri ? ` ${engel.oneri}` : ''}` : true
    },
  } as Field
}

// Dış adres alanı (sosyal medya, WhatsApp kanalı, tanıtım filmi): yalnızca `https://` ile başlayan adres kabul edilir.
export function disAdresAlani(ayar: { name: string; label: string; description?: string }): Field {
  const { description, ...geri } = ayar
  return {
    ...geri,
    type: 'text',
    admin: { description: description ?? 'https:// ile başlayan tam adres. Boşsa sitede gösterilmez.', placeholder: 'https://' },
    validate: (deger: unknown, { previousValue }: { previousValue?: unknown }) => {
      if (deger === undefined || deger === null || deger === '') return true
      if (deger === previousValue) return true
      return /^https:\/\/[^\s]+$/i.test(String(deger)) || 'Adres "https://" ile başlamalı ve boşluk içermemeli.'
    },
  } as Field
}

// Panelde yalnızca yönetici ve editörün gördüğü alan (örn. medrese konumu).
export const yalnizcaEditorGorur = {
  read: ({ req }: { req: Parameters<typeof editorVeyaYoneticiMi>[0] }) => editorVeyaYoneticiMi(req),
}
