// Site durumunun hesaplanması (docs/12 → "Ekran"): verileri yükler, bütün kontrolleri çalıştırır, bulguları seviyeye ve alana göre sıralar. Sunucu bileşeni ve gece denetimi kullanır.
// Ekran için 60 sn bellek önbelleği vardır ("Yenile" önbelleği atlar); gece denetimi her zaman taze hesaplar.
import type { Payload } from 'payload'
import { KONTROLLER } from './kontroller'
import type { Kontrol, SiteBulgusu, SiteSeviyesi, SiteVerisi } from './tipler'
import { siteVerisiTopla } from './veri'

export type SiteDurumuSonucu = {
  hesaplandi: string
  bulgular: SiteBulgusu[]
  ozet: Record<SiteSeviyesi, number>
  veri: SiteVerisi
}

const SIRA: Record<SiteSeviyesi, number> = { error: 0, warning: 1, info: 2 }

export function ozetle(bulgular: readonly SiteBulgusu[]): Record<SiteSeviyesi, number> {
  return {
    error: bulgular.filter((b) => b.seviye === 'error').length,
    warning: bulgular.filter((b) => b.seviye === 'warning').length,
    info: bulgular.filter((b) => b.seviye === 'info').length,
  }
}

/** Bir kontrol hata verirse ekran çökmez: o kontrol kendi bulgusunu üretir. */
export function kontrolleriCalistir(veri: SiteVerisi, simdi: Date, kontroller: readonly Kontrol[] = KONTROLLER): SiteBulgusu[] {
  const bulgular: SiteBulgusu[] = []
  for (const k of kontroller) {
    try {
      bulgular.push(...k.calistir(veri, simdi))
    } catch (hata) {
      console.error(`[site-durumu] ${k.kimlik} çalıştırılamadı`, hata instanceof Error ? hata.message : '')
      bulgular.push({
        kimlik: k.kimlik,
        alan: 'Sistem ve işler',
        seviye: 'warning',
        mesaj: `"${k.kimlik}" kontrolü çalıştırılamadı.`,
        neden: 'Bu başlıktaki sorunlar ekranda görünmeyebilir.',
        cozum: 'Sayfayı yenileyin; sorun sürerse sunucu günlüğüne bakın.',
      })
    }
  }
  return bulgular.sort((a, b) => SIRA[a.seviye] - SIRA[b.seviye] || a.alan.localeCompare(b.alan, 'tr') || a.kimlik.localeCompare(b.kimlik))
}

export async function siteDurumunuHesapla(payload: Payload, simdi: Date): Promise<SiteDurumuSonucu> {
  const veri = await siteVerisiTopla(payload, simdi)
  const bulgular = kontrolleriCalistir(veri, simdi)
  // Zamanlanmış yayınlar "Yakında olacaklar"da listelenir, bulgu satırı değildir; özet sayaçlarına girmez (liste ve sayılar tutarlı kalsın).
  return { hesaplandi: simdi.toISOString(), bulgular, ozet: ozetle(bulgular.filter((b) => b.kimlik !== 'zamanli-yayin')), veri }
}

// 60 sn bellek önbelleği: ekran ve pano özeti aynı sonucu paylaşır; yazma kancaları önbelleği bozmaz (60 sn bayatlık kabul edilir).
const ONBELLEK_MS = 60_000
let onbellek: { an: number; sonuc: Promise<SiteDurumuSonucu> } | null = null

export function siteDurumu(payload: Payload, simdi: Date, taze = false): Promise<SiteDurumuSonucu> {
  if (!taze && onbellek && simdi.getTime() - onbellek.an < ONBELLEK_MS && simdi.getTime() >= onbellek.an) return onbellek.sonuc
  const sonuc = siteDurumunuHesapla(payload, simdi)
  onbellek = { an: simdi.getTime(), sonuc }
  // Hata önbellekte kalmasın.
  sonuc.catch(() => {
    if (onbellek?.sonuc === sonuc) onbellek = null
  })
  return sonuc
}

export function onbellegiTemizle(): void {
  onbellek = null
}
