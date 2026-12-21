// Erişim kümeleri (docs/06 → "Erişim"; docs/12 → "Roller"). Her koleksiyon ve tekil kayıt `readVersions` dahil AÇIKÇA yazılır:
// erişim verilmezse Payload "girişli herkes"e izin verir (çevirmen Görünüm'ün sürümlerini okuyabilirdi).
import type { Access, CollectionConfig, GlobalConfig, PayloadRequest } from 'payload'
import { cevirmenDilindeMi, cevirmenMi, editorVeyaYoneticiMi, girisliMi, yoneticiMi } from './roller'

type KoleksiyonErisimi = NonNullable<CollectionConfig['access']>
type TekilErisim = NonNullable<GlobalConfig['access']>

const girisli: Access = ({ req }) => girisliMi(req)
const editorVeYonetici: Access = ({ req }) => editorVeyaYoneticiMi(req)
const yonetici: Access = ({ req }) => yoneticiMi(req)

// Koleksiyon güncellemesi:
//  - yönetici ve editör: serbest (yayın, zamanlama, çöpe atma, geri yükleme dahil),
//  - çevirmen: yalnızca `req.locale` kendi dillerindeyse; yayınlayamaz (`_status: 'published'` → false; Payload "Yayınla" düğmesini göstermez)
//    ve çöpe atamaz. Çöpten geri yükleme ve sürüm geri yükleme kancalarla ayrıca reddedilir (`hooks/cevirmen-korumasi.ts`).
const koleksiyonGuncelle: Access = ({ req, data }) => {
  if (editorVeyaYoneticiMi(req)) return true
  if (cevirmenMi(req)) {
    if (!cevirmenDilindeMi(req)) return false
    if (data?._status === 'published') return false
    if (data?.deletedAt) return false
    return true
  }
  return false
}

// Silme: `data.deletedAt` doluysa istek çöpe atmadır (editöre açık); `data` yoksa kalıcı silmedir (yalnızca yönetici).
const koleksiyonSil: Access = ({ req, data }) => (data?.deletedAt ? editorVeyaYoneticiMi(req) : yoneticiMi(req))

// İçerik koleksiyonları (duyurular, dersler, takvim notları, medreseler, kayıt programları, iletişim noktaları, eserler, günün sözleri,
// yönetim kurulu, sayfalar): yönetici tam; editör oluşturur, günceller, yayınlar, çöpe atar; çevirmen kendi dilinde taslak.
export const icerikErisimi: KoleksiyonErisimi = {
  read: girisli,
  readVersions: girisli,
  create: editorVeYonetici,
  update: koleksiyonGuncelle,
  delete: koleksiyonSil,
}

// Yalnızca yöneticinin yönettiği koleksiyon (arayüz metinleri): editör ve çevirmen göremez.
export const yoneticiErisimi: KoleksiyonErisimi = {
  read: yonetici,
  readVersions: yonetici,
  create: yonetici,
  update: yonetici,
  delete: yonetici,
}

// Yalnızca işlerin yazdığı sistem koleksiyonları (`overrideAccess` ile): panelden hiç yazılamaz.
export const sistemOkumaErisimi = (okuyan: 'yonetici' | 'editor-ve-yonetici'): KoleksiyonErisimi => ({
  read: okuyan === 'yonetici' ? yonetici : editorVeYonetici,
  readVersions: yonetici,
  create: () => false,
  update: () => false,
  delete: () => false,
})

// Tekil kayıtlar. Site ayarları, Vakfımız ve Risale-i Nur sayfaları: editör düzenler ve yayınlar; çevirmen kendi dilinde taslak.
// Not: tekil kayıtta panel form yetkisini kaydın KENDİ `_status`'uyla sorar; yayımlanmış kayıtta `_status` koşulu çevirmeni salt okunura
// düşürürdü. Bu yüzden burada `_status` aranmaz; yayın reddi `beforeChange` kancasındadır (`hooks/cevirmen-korumasi.ts`).
export const tekilIcerikErisimi: TekilErisim = {
  read: girisli,
  readVersions: girisli,
  update: ({ req }) => {
    if (editorVeyaYoneticiMi(req)) return true
    return cevirmenMi(req) && cevirmenDilindeMi(req)
  },
}

// Diller ve yasal metinler, Görünüm ve düzen: yalnızca yönetici yazar; editör okur; çevirmen göremez.
export const yoneticiYazarErisimi: TekilErisim = {
  read: editorVeYonetici,
  readVersions: editorVeYonetici,
  update: yonetici,
}

// Medya: ziyaretçi okur (görseller zaten herkese açık); editör oluşturur, günceller, çöpe atar; çevirmen yalnızca alt metin
// (dosya ve çöp işlemleri kancayla reddedilir); kalıcı silme yalnızca yönetici.
export const medyaErisimi: KoleksiyonErisimi = {
  read: () => true,
  create: editorVeYonetici,
  update: koleksiyonGuncelle,
  delete: koleksiyonSil,
}

// Kullanıcılar: yönetici tam; herkes kendi kaydını görür ve günceller. `role` ve `languages` alanlarını yalnızca yönetici yazar.
export const kullaniciErisimi: KoleksiyonErisimi = {
  read: ({ req }) => (yoneticiMi(req) ? true : req.user ? { id: { equals: req.user.id } } : false),
  create: yonetici,
  update: ({ req }) => (yoneticiMi(req) ? true : req.user ? { id: { equals: req.user.id } } : false),
  delete: yonetici,
  // Panel kullanıcıları (yönetici, editör, çevirmen) panele girer.
  admin: ({ req }) => girisliMi(req),
}

// Alan düzeyi erişimler (FieldAccess yalnızca boolean döner).
type Istek = { req: PayloadRequest }
const alanYonetici = ({ req }: Istek) => yoneticiMi(req)
const alanEditorVeYonetici = ({ req }: Istek) => editorVeyaYoneticiMi(req)
export const alanYalnizcaYonetici = { create: alanYonetici, update: alanYonetici }
export const alanYalnizcaYoneticiVeEditor = {
  read: alanEditorVeYonetici,
  create: alanEditorVeYonetici,
  update: alanEditorVeYonetici,
}
// Sunucunun yazdığı alanlar: panelden ve REST'ten yazılamaz (Local API'de `overrideAccess` ile yazılır).
export const alanSistemYazar = { create: () => false, update: () => false }
