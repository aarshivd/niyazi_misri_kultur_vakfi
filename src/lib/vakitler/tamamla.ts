// Vakitleri kaynaklardan alıp `prayer-times`'a yazar (docs/08 → "İş planı"). Hem Payload işi (`jobs/namaz-vakitleri`), hem `/api/cron/namaz-vakitleri`
// yedeği, hem de kaydı olmayan yer için `/api/vakitler` bu modülü kullanır. Yazan taraf bir iştir: `disableRevalidate` + `fromJob`.
//
//  1. Diyanet (resmî): `diyanetHedefGunu`nde resmî kaydı olmayan ve kimliği bilinen en çok 4 yer için aylık vakitler. Ayın 20'sinden sonra hedef gelecek
//     ayın 1'idir (yeni ay önceden gelsin); öncesinde hedef bugündür (kaçırılan gün sonraki gün kendiliğinden telafi edilir). Yanıttaki bugünden sonraki
//     bütün günler yazılır; resmî kayıt hesaplanmışın üstüne yazar, tersi olmaz.
//  2. Aladhan (yedek): bugün veya yarın kaydı olmayan her yer için ayın vakitleri hesaplanıp eksik günler yazılır.
import type { Payload } from 'payload'
import { diyanetAyari } from '../config'
import { VAKIT_YERLERI, type VakitYeri } from '../ilceler'
import { now } from '../now'
import { gunEkle, istanbulGunu } from '../tarih'
import { aladhanAy } from './aladhan'
import { DiyanetSinirHatasi, diyanetIstemcisi, GUNLUK_DIYANET_ISTEK, type DiyanetIstemcisi } from './diyanet'
import type { GunVakti, VakitKaynagi } from './tip'
import { diyanetYerleri, type DiyanetYeri } from './yerler'

export const VAKIT_BAGLAMI = { disableRevalidate: true, fromJob: true } as const

/** Ayın bu gününden sonra Diyanet'ten gelecek ay istenir (docs/08: 12 yer, günde 4 yer → 20, 21, 22). */
const YENI_AY_GUNU = 20

/** Diyanet'te resmî kaydı aranan gün: ayın 20'sinden sonra gelecek ayın ilk günü, öncesinde bugün. */
export function diyanetHedefGunu(bugun: string): string {
  const [yil = 0, ay = 0, gun = 0] = bugun.split('-').map(Number)
  if (gun < YENI_AY_GUNU) return bugun
  const sonrakiAy = ay === 12 ? 1 : ay + 1
  const sonrakiYil = ay === 12 ? yil + 1 : yil
  return `${String(sonrakiYil).padStart(4, '0')}-${String(sonrakiAy).padStart(2, '0')}-01`
}

/**
 * Günün başlangıç sırası: her gün `limit` yer ilerler (12 yer, günde 4 → üç günde bir tur). Yanıtı hedef günü kapsamayan veya hata veren yerler
 * kendiliğinden tamam olmayacağından sıra dönmezse hep aynı yerler istenir ve ötekiler aç kalırdı.
 */
export function diyanetDonusu(bugun: string, yerSayisi: number, limit: number = GUNLUK_DIYANET_ISTEK): number {
  const gun = Number(bugun.slice(8, 10))
  return yerSayisi === 0 ? 0 : ((gun - 1) * limit) % yerSayisi
}

/** Resmî kaydı hedef günde olmayan, kimliği bilinen ilk `limit` yer; sıra `baslangic`ından başlayıp döner (`VAKIT_YERLERI` sırasıyla). */
export function diyanetSirasi(yerler: readonly DiyanetYeri[], tamam: ReadonlySet<string>, limit: number = GUNLUK_DIYANET_ISTEK, baslangic = 0): VakitYeri[] {
  const donmus = [...yerler.slice(baslangic), ...yerler.slice(0, baslangic)]
  return donmus
    .filter((y) => y.diyanetId !== null && !tamam.has(y.yer))
    .slice(0, Math.max(0, limit))
    .map((y) => y.yer)
}

type Mevcut = { id: number | string; place: string; date: string; source: string } & Record<string, unknown>

async function mevcutKayitlar(payload: Payload, yerler: readonly string[], gunler: readonly string[]): Promise<Mevcut[]> {
  if (yerler.length === 0 || gunler.length === 0) return []
  const sonuc = await payload.find({
    collection: 'prayer-times',
    where: { and: [{ place: { in: [...yerler] } }, { date: { in: [...gunler] } }] },
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  return sonuc.docs as unknown as Mevcut[]
}

const SAAT_ALANLARI = ['imsak', 'gunes', 'ogle', 'ikindi', 'aksam', 'yatsi'] as const

/**
 * Bir yerin günlerini yazar. `ustuneYaz` açıkken (resmî kaynak) var olan kayıt güncellenir; kapalıyken (hesaplanmış) var olan kayıt korunur.
 * Eşzamanlı yazımda benzersiz dizin çakışması sessizce geçilir (diğer yazan aynı günü zaten yazdı). Yazılan gün sayısını döndürür.
 */
export async function vakitleriYaz(payload: Payload, yer: VakitYeri, gunler: readonly GunVakti[], kaynak: VakitKaynagi, ustuneYaz: boolean): Promise<number> {
  if (gunler.length === 0) return 0
  const mevcut = await mevcutKayitlar(payload, [yer], gunler.map((g) => g.date))
  let yazilan = 0
  for (const gun of gunler) {
    const kayit = mevcut.find((m) => m.date === gun.date)
    const veri = { place: yer, date: gun.date, ...gun.times, source: kaynak }
    try {
      if (!kayit) {
        await payload.create({ collection: 'prayer-times', data: veri as never, context: VAKIT_BAGLAMI, overrideAccess: true })
        yazilan += 1
      } else if (ustuneYaz) {
        const ayni = kayit.source === kaynak && SAAT_ALANLARI.every((alan) => kayit[alan] === gun.times[alan])
        if (ayni) continue
        await payload.update({ collection: 'prayer-times', id: kayit.id, data: veri as never, context: VAKIT_BAGLAMI, overrideAccess: true })
        yazilan += 1
      }
    } catch (hata) {
      // Eşzamanlı yazım: aynı yer ve gün başka bir istekte yazılmış olabilir; gerçek hata yeniden okumada (eksik gün) görünür.
      payload.logger.warn(`[namaz-vakitleri] ${yer} ${gun.date} yazılamadı: ${hata instanceof Error ? hata.message : 'bilinmeyen hata'}`)
    }
  }
  return yazilan
}

export type TamamlamaBagimliliklari = {
  an?: Date
  /** `undefined`: ortam değişkenlerinden (hesap yoksa Diyanet atlanır); `null`: Diyanet kapalı. */
  diyanet?: DiyanetIstemcisi | null
  aladhan?: (yer: VakitYeri, yil: number, ay: number) => Promise<GunVakti[]>
  yerler?: readonly DiyanetYeri[]
}

let ortamDiyanet: { anahtar: string; istemci: DiyanetIstemcisi } | null = null

// Belirteç ve günlük sayaç süreç boyunca korunur (her iş çalışmasında yeniden giriş yapılmaz); hesap değişirse yeniden kurulur.
function varsayilanDiyanet(): DiyanetIstemcisi | null {
  const ayar = diyanetAyari()
  if (!ayar) return null
  const anahtar = `${ayar.email}\n${ayar.password}`
  if (ortamDiyanet?.anahtar !== anahtar) ortamDiyanet = { anahtar, istemci: diyanetIstemcisi(ayar, { simdi: () => now(), gun: istanbulGunu }) }
  return ortamDiyanet.istemci
}

function ayinParcalari(gun: string): { yil: number; ay: number } {
  const [yil = 0, ay = 0] = gun.split('-').map(Number)
  return { yil, ay }
}

/**
 * Bir yerin bugün ve yarın vakitlerini Aladhan'dan tamamlar (kayıtlı günlere dokunmaz); bugünden sonraki eksik günler de yazılır.
 * Hata fırlatmaz: yazılan gün sayısını döndürür, çağıran yeniden okuyarak eksiği görür.
 */
export async function yerTamamla(payload: Payload, yer: VakitYeri, b: Pick<TamamlamaBagimliliklari, 'an' | 'aladhan'> = {}): Promise<number> {
  const bugun = istanbulGunu(b.an ?? now())
  const aylar = new Map<string, { yil: number; ay: number }>()
  for (const gun of [bugun, gunEkle(bugun, 1)]) {
    const { yil, ay } = ayinParcalari(gun)
    aylar.set(`${yil}-${ay}`, { yil, ay })
  }
  const getir = b.aladhan ?? ((y: VakitYeri, yil: number, ay: number) => aladhanAy(y, yil, ay))
  let yazilan = 0
  for (const { yil, ay } of aylar.values()) {
    try {
      const gunler = (await getir(yer, yil, ay)).filter((g) => g.date >= bugun)
      yazilan += await vakitleriYaz(payload, yer, gunler, 'aladhan', false)
    } catch (hata) {
      payload.logger.error(`[namaz-vakitleri] ${yer} Aladhan ${yil}-${ay} alınamadı: ${hata instanceof Error ? hata.message : 'bilinmeyen hata'}`)
    }
  }
  return yazilan
}

export type TamamlamaOzeti = {
  /** Diyanet'ten başarıyla alınan yerler. */
  diyanet: VakitYeri[]
  /** Aladhan'dan tamamlanan yerler. */
  aladhan: VakitYeri[]
  /** İş bittiğinde bugün veya yarın kaydı hâlâ olmayan yerler. */
  eksik: VakitYeri[]
  uyarilar: string[]
}

export async function eksikleriTamamla(payload: Payload, b: TamamlamaBagimliliklari = {}): Promise<TamamlamaOzeti> {
  const an = b.an ?? now()
  const bugun = istanbulGunu(an)
  const yarin = gunEkle(bugun, 1)
  const hedef = diyanetHedefGunu(bugun)
  const ozet: TamamlamaOzeti = { diyanet: [], aladhan: [], eksik: [], uyarilar: [] }

  const diyanet = b.diyanet === undefined ? varsayilanDiyanet() : b.diyanet
  if (diyanet) {
    const resmi = new Set((await mevcutKayitlar(payload, VAKIT_YERLERI, [hedef])).filter((k) => k.source === 'diyanet').map((k) => k.place))
    const yerler = b.yerler ?? diyanetYerleri()
    for (const yer of diyanetSirasi(yerler, resmi, diyanet.kalanIstek(), diyanetDonusu(bugun, yerler.length))) {
      const kimlik = yerler.find((y) => y.yer === yer)?.diyanetId
      if (kimlik == null) continue
      try {
        const gunler = (await diyanet.aylik(kimlik)).filter((g) => g.date >= bugun)
        await vakitleriYaz(payload, yer, gunler, 'diyanet', true)
        ozet.diyanet.push(yer)
        if (!gunler.some((g) => g.date === hedef)) ozet.uyarilar.push(`${yer}: Diyanet yanıtı ${hedef} gününü içermiyor`)
      } catch (hata) {
        const mesaj = hata instanceof Error ? hata.message : 'bilinmeyen hata'
        payload.logger.error(`[namaz-vakitleri] ${yer} Diyanet alınamadı: ${mesaj}`)
        ozet.uyarilar.push(`${yer}: Diyanet alınamadı (${mesaj})`)
        if (hata instanceof DiyanetSinirHatasi) break
      }
    }
  }

  const gerekli = [bugun, yarin]
  const varOlan = await mevcutKayitlar(payload, VAKIT_YERLERI, gerekli)
  const eksikYerler = VAKIT_YERLERI.filter((yer) => gerekli.some((gun) => !varOlan.some((k) => k.place === yer && k.date === gun)))
  for (const yer of eksikYerler) {
    const yazilan = await yerTamamla(payload, yer, { an, aladhan: b.aladhan })
    if (yazilan > 0) ozet.aladhan.push(yer)
  }

  if (eksikYerler.length > 0) {
    const sonra = await mevcutKayitlar(payload, eksikYerler, gerekli)
    ozet.eksik = eksikYerler.filter((yer) => gerekli.some((gun) => !sonra.some((k) => k.place === yer && k.date === gun)))
  }
  return ozet
}
