// Dil ve çeviri kontrolleri (docs/12 → "Kontroller"): `ceviri-eksik`, `dil-kontrolsuz`, `arayuz-varsayilan-degisti`, `arayuz-anahtar-yok`.
import { ceviriDurumlari } from '../../ceviri-durumu'
import { DIL_ADLARI } from '../../dil-kodlari'
import { bulgu } from '../meta'
import type { Belge, Kontrol, SiteBulgusu } from '../tipler'
import { kayitAdresi, listeAdresi, metin, nesne, tekilAdresi } from '../yardimci'

const CEVIRILEN: [string, string, (v: Parameters<Kontrol['calistir']>[0]) => Belge[]][] = [
  ['announcements', 'duyuru', (v) => v.duyurular],
  ['lessons', 'ders', (v) => v.dersler],
  ['calendar-notes', 'takvim notu', (v) => v.takvimNotlari],
  ['pages', 'sayfa', (v) => v.sayfalar],
  ['works', 'eser tanıtımı', (v) => v.eserler],
  ['madrasas', 'medrese', (v) => v.medreseler],
]

export const ceviriEksik: Kontrol = {
  kimlik: 'ceviri-eksik',
  calistir: (v) => {
    const sonuc: SiteBulgusu[] = []
    for (const dil of v.yayindakiDiller.filter((d) => d !== 'tr')) {
      for (const [koleksiyon, ad, sec] of CEVIRILEN) {
        const eksik = sec(v).filter((k) => 'translationStatus' in k && ceviriDurumlari(k.translationStatus)[dil as 'en'] !== 'tamam').length
        if (eksik > 0) {
          sonuc.push(bulgu('ceviri-eksik', { mesaj: `${DIL_ADLARI[dil] ?? dil}: ${eksik} ${ad} çevirisi tamamlanmadı; Türkçesi notla gösteriliyor.`, duzelt: listeAdresi(koleksiyon) }))
        }
      }
    }
    return sonuc
  },
}

export const dilKontrolsuz: Kontrol = {
  kimlik: 'dil-kontrolsuz',
  calistir: (v) =>
    v.yayindakiDiller
      .filter((d) => d !== 'tr' && v.dilKontrolu[d]?.durum !== 'tamam')
      .map((d) =>
        bulgu('dil-kontrolsuz', {
          mesaj: `${DIL_ADLARI[d] ?? d} yayında ama arayüz çevirisi anadil kontrolünden geçmedi.`,
          duzelt: tekilAdresi('admin-settings', 'languages'),
          yalnizYonetici: true,
        }),
      ),
}

export const arayuzVarsayilanDegisti: Kontrol = {
  kimlik: 'arayuz-varsayilan-degisti',
  calistir: (v) => {
    const sonuc: SiteBulgusu[] = []
    for (const k of v.arayuz) {
      if (k.deletedAt) continue
      const anahtar = metin(k.key)
      if (!anahtar || !v.arayuzAnahtarlari.has(anahtar)) continue
      const deger = nesne(k.value)
      const kaydedilen = nesne(k.defaultAtSave)
      const degisen = Object.keys(deger).filter((dil) => {
        const yeni = metin(deger[dil])
        const eski = metin(kaydedilen[dil])
        return !!yeni && !!eski && eski !== v.varsayilanMetin(anahtar, dil)
      })
      if (degisen.length > 0) {
        sonuc.push(
          bulgu('arayuz-varsayilan-degisti', {
            mesaj: `"${anahtar}" metninin öntanımlısı kod güncellemesiyle değişti (${degisen.map((d) => DIL_ADLARI[d] ?? d).join(', ')}).`,
            duzelt: kayitAdresi('ui-texts', k.id as string | number),
            yalnizYonetici: true,
          }),
        )
      }
    }
    return sonuc
  },
}

export const arayuzAnahtarYok: Kontrol = {
  kimlik: 'arayuz-anahtar-yok',
  calistir: (v) =>
    v.arayuz
      .filter((k) => !k.deletedAt && !v.arayuzAnahtarlari.has(String(k.key ?? '')))
      .map((k) => bulgu('arayuz-anahtar-yok', { mesaj: `"${String(k.key ?? '?')}" anahtarı artık sitede kullanılmıyor.`, duzelt: kayitAdresi('ui-texts', k.id as string | number), yalnizYonetici: true })),
}

export const DIL_KONTROLLERI: Kontrol[] = [ceviriEksik, dilKontrolsuz, arayuzVarsayilanDegisti, arayuzAnahtarYok]
