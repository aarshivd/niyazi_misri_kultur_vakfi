// Kural motoru (docs/12 → "Denetim kutusu, sayaçlar ve yayın onayı"): alan yapılandırmasını `gez` ile dolaşır ve bulguları üretir. Sunucu (yayın kancası,
// `reviewStatus`, `/api/panel/yayin-ozeti`) ve tarayıcı (denetim kutusu) AYNI işlevi çağırır. Saf modül: `payload` ve Node içe aktarmaz
// (tests/unit/kaynak-taramasi.test.ts zorlar); sunucuya bağlı girdiler `baglam.cozucu` ile gelir, yoksa o kural atlanır.
//
// Denetimler: metin uzunluğu (en fazla = engel, önerilen = uyarı), dizi satır sayısı, beş dilde içerik kuralları (kesin = engel, bağlamsal = uyarı;
// zengin metin dahil), görsel ölçüsü, ilişkinin yayında olması, iç adresler, zengin metin bağlantıları ve kayda özel kurallar (`kurallar/index.ts`).
// "Yayındaki sürüme göre değişti" kuralı: görsel, ilişki ve iç adres engelleri yalnızca alan yayındaki sürüme göre değiştiyse ENGELdir; değişmemiş eski değer UYARI verir.
import { adresDenetle } from '../adresler'
import { DILLER } from '../dil-kodlari'
import { gorselAciklamasi, gorselDegerlendir, type GorselKullanimi } from '../icerik-sinirlari'
import { esit } from '../yayindaki'
import { alanEtiketi, gez, type GezginAlan, type Ziyaret } from './alan-gezgini'
import { icerikKurallariniUygula } from './icerik-kurallari'
import { DIL_ADLARI } from '../dil-kodlari'
import { baglantilariTopla, lexicalMetni } from './lexical'
import { asenkronKayitKurallari, kayitKurallari } from './kurallar'
import type { AdresKumeleri, Belge, Bulgu, KuralBaglami, Seviye } from './tipler'

export { DIL_ADLARI }

function dilEki(dil?: string): string {
  return dil ? ` (${DIL_ADLARI[dil] ?? dil})` : ''
}

function kimlikOku(deger: unknown): string | number | undefined {
  if (deger === null || deger === undefined || deger === '') return undefined
  if (typeof deger === 'object') return (deger as { id?: string | number }).id
  return deger as string | number
}

// `admin.custom` işaretleri (istemci yapılandırması kök `custom`'ı siler, `admin.custom`'ı korur).
function isaret(alan: GezginAlan, ad: string): unknown {
  return alan.admin?.custom?.[ad]
}

// İşaretli alanların değerlerini yayındaki belgeden toplar: "alan değişti mi?" karşılaştırması için.
function yayindakiDegerler(alanlar: readonly GezginAlan[], yayindaki: Belge | null, bayrak: string): Set<string> {
  const kume = new Set<string>()
  if (!yayindaki) return kume
  gez(alanlar, yayindaki, { tur: 'duz' }, (z) => {
    if (z.tur !== 'yaprak' || !isaret(z.alan, bayrak)) return
    for (const d of Array.isArray(z.deger) ? z.deger : [z.deger]) {
      const k = kimlikOku(d)
      if (k !== undefined) kume.add(String(k))
    }
  })
  return kume
}

function bulguKur(seviye: Seviye, kod: string, mesaj: string, alan?: string, dil?: string, oneri?: string): Bulgu {
  return { seviye, kod, mesaj, ...(oneri ? { oneri } : {}), ...(alan ? { alan } : {}), ...(dil ? { dil } : {}) }
}

// Metin alanlarının içerik kuralı denetimine girmesi: gizli sistem alanları (arama metni, tohum anahtarı) ve kısa ad dışında.
function icerikDenetlenir(alan: GezginAlan): boolean {
  if (alan.admin?.hidden) return false
  if (alan.name === 'slug' || alan.name === 'key') return false
  return alan.type === 'text' || alan.type === 'textarea' || alan.type === 'richText'
}

export type MotorGirdisi = {
  alanlar: readonly GezginAlan[]
  // Denetlenen dilin düz verisi (+ yerelleştirilmemiş alanlar).
  veri: Belge
  baglam: KuralBaglami
  // Diğer dillerin son taslak değerleri (`locale: 'all'`); yayın bütün dilleri denetler.
  digerDiller?: { veri: Belge; diller: readonly string[] }
  // Kayda özel kuralların çalıştırılacağı koleksiyon veya tekil kayıt kısa adı (`kurallar/index.ts`).
  kayit?: string
  // Kayda özel kurallara verilecek birleşik veri (kayıt + gelen değişiklik); verilmezse `veri`.
  birlesikVeri?: Belge
}

export async function denetle(girdi: MotorGirdisi): Promise<Bulgu[]> {
  const { alanlar, veri, baglam, digerDiller } = girdi
  const { dil, yayindaki, cozucu } = baglam
  const bulgular: Bulgu[] = []
  const islemler: Promise<void>[] = []
  let kumeler: Promise<AdresKumeleri> | null = null
  const adresKumeleri = (): Promise<AdresKumeleri> => (kumeler ??= cozucu?.adresKumeleri?.() ?? Promise.resolve({}))

  // --- 1. Her dil: uzunluk, satır sayısı ve içerik kuralları -----------------------------------------------------------------
  const dilZiyareti = (z: Ziyaret) => {
    const etiket = alanEtiketi(z.alan)
    const zDil = z.dil
    if (z.tur === 'dizi') {
      const n = z.deger.length
      if (z.alan.minRows !== undefined && n < z.alan.minRows) {
        bulgular.push(bulguKur('engel', 'satir-az', `${etiket}${dilEki(zDil)}: en az ${z.alan.minRows} satır olmalı; şu an ${n}.`, z.yol, zDil))
      }
      if (z.alan.maxRows !== undefined && n > z.alan.maxRows) {
        bulgular.push(bulguKur('engel', 'satir-cok', `${etiket}${dilEki(zDil)}: en fazla ${z.alan.maxRows} satır olabilir; şu an ${n}.`, z.yol, zDil))
      }
      const onerilenSatir = isaret(z.alan, 'onerilen')
      if (typeof onerilenSatir === 'number' && n > onerilenSatir && (z.alan.maxRows === undefined || n <= z.alan.maxRows)) {
        bulgular.push(bulguKur('uyari', 'satir-onerilen', `${etiket}${dilEki(zDil)}: önerilen ${onerilenSatir} satırı aşıyor; şu an ${n}.`, z.yol, zDil))
      }
      return
    }

    let metin: string | undefined
    if ((z.alan.type === 'text' || z.alan.type === 'textarea') && typeof z.deger === 'string') {
      metin = z.deger
      if (z.alan.maxLength !== undefined && z.deger.length > z.alan.maxLength) {
        bulgular.push(
          bulguKur('engel', 'uzunluk-asildi', `${etiket}${dilEki(zDil)}: en fazla ${z.alan.maxLength} karakter olabilir; şu an ${z.deger.length}. Metni kısaltın.`, z.yol, zDil),
        )
      } else {
        const onerilen = isaret(z.alan, 'onerilen')
        if (typeof onerilen === 'number' && z.deger.length > onerilen) {
          bulgular.push(
            bulguKur(
              'uyari',
              'uzunluk-onerilen',
              `${etiket}${dilEki(zDil)}: önerilen ${onerilen} karakteri aşıyor; şu an ${z.deger.length} (en fazla ${z.alan.maxLength ?? '—'}).`,
              z.yol,
              zDil,
              'Metni kısaltmak sayfada daha düzgün görünür.',
            ),
          )
        }
      }
    } else if (z.alan.type === 'richText' && z.deger) {
      metin = lexicalMetni(z.deger)
    }

    if (metin && icerikDenetlenir(z.alan)) {
      // Yerelleştirilmemiş metnin hangi dilde yazıldığı bilinmez: Türkçe + açık dilin kuralları birlikte uygulanır.
      const kuralDilleri = z.alan.localized === true && zDil ? [zDil] : [...new Set(['tr', zDil ?? dil])]
      for (const kuralDili of kuralDilleri) {
        if (!(DILLER as readonly string[]).includes(kuralDili)) continue
        for (const e of icerikKurallariniUygula(metin, kuralDili as (typeof DILLER)[number], { baglamsal: true })) {
          // Koordinat ve harita bağlantısı iletiye yazılmaz (konum gizliliği).
          const gizli = e.kod === 'koordinat' || e.kod === 'harita-baglantisi'
          bulgular.push(
            bulguKur(
              e.seviye,
              `icerik-${e.kod}`,
              gizli ? `${etiket}${dilEki(zDil)}: ${e.aciklama}` : `${etiket}${dilEki(zDil)}: "${e.ifade}" ifadesi kullanılamaz. ${e.aciklama}`,
              z.yol,
              zDil,
            ),
          )
        }
      }
    }
  }
  gez(alanlar, veri, { tur: 'duz', dil }, dilZiyareti)
  if (digerDiller && digerDiller.diller.length > 0) gez(alanlar, digerDiller.veri, { tur: 'tum', diller: digerDiller.diller }, dilZiyareti)

  // --- 2. Alan işaretli denetimler (yerelleştirilmemiş alanlar; gelen veri üzerinde) ----------------------------------------------
  const yayindakiGorseller = yayindakiDegerler(alanlar, yayindaki, 'gorselKullanimi')
  const yayindakiIliskiler = yayindakiDegerler(alanlar, yayindaki, 'iliskiYayinda')

  gez(alanlar, veri, { tur: 'duz' }, (z) => {
    if (z.tur !== 'yaprak') return
    const etiket = alanEtiketi(z.alan)

    const kullanim = isaret(z.alan, 'gorselKullanimi')
    if (typeof kullanim === 'string' && cozucu?.medya) {
      const medyaCozucu = cozucu.medya
      for (const d of Array.isArray(z.deger) ? z.deger : [z.deger]) {
        const kimlik = kimlikOku(d)
        if (kimlik === undefined) continue
        const degisti = !yayindakiGorseller.has(String(kimlik))
        islemler.push(
          (async () => {
            const medya = await medyaCozucu(kimlik).catch(() => null)
            if (!medya || medya.paket) return
            const sonuc = gorselDegerlendir(kullanim as GorselKullanimi, { genislik: medya.genislik, yukseklik: medya.yukseklik, svg: medya.svg })
            if (sonuc === 'tamam') return
            const aciklama = gorselAciklamasi(kullanim as GorselKullanimi)
            if (sonuc === 'engel') {
              bulgular.push(
                bulguKur(degisti ? 'engel' : 'uyari', 'gorsel-kucuk', `${etiket}: seçilen görsel çok küçük (${medya.genislik} × ${medya.yukseklik}). ${aciklama}`, z.yol),
              )
            } else {
              bulgular.push(bulguKur('uyari', 'gorsel-onerilen-alti', `${etiket}: görsel önerilen ölçünün altında (${medya.genislik} × ${medya.yukseklik}). ${aciklama}`, z.yol))
            }
          })(),
        )
      }
    }

    const iliskiAdi = isaret(z.alan, 'iliskiYayinda')
    if (typeof iliskiAdi === 'string' && typeof z.alan.relationTo === 'string' && cozucu?.yayinda) {
      const hedef = z.alan.relationTo
      const yayindaCozucu = cozucu.yayinda
      for (const d of Array.isArray(z.deger) ? z.deger : [z.deger]) {
        const kimlik = kimlikOku(d)
        if (kimlik === undefined) continue
        const degisti = !yayindakiIliskiler.has(String(kimlik))
        islemler.push(
          (async () => {
            if (await yayindaCozucu(hedef, kimlik).catch(() => true)) return
            bulgular.push(
              bulguKur(degisti ? 'engel' : 'uyari', 'iliski-yayinda-degil', `${etiket}: seçili ${iliskiAdi} yayında değil. Önce o kaydı yayınlayın veya başka bir kayıt seçin.`, z.yol),
            )
          })(),
        )
      }
    }

    const icAdres = isaret(z.alan, 'icAdres')
    if (icAdres !== undefined && typeof z.deger === 'string' && z.deger !== '') {
      const disAdres = (icAdres as { disAdres?: boolean }).disAdres === true
      let eski: unknown
      gez(alanlar, yayindaki ?? {}, { tur: 'duz' }, (y) => {
        if (y.tur === 'yaprak' && y.yol === z.yol) eski = y.deger
      })
      const degisti = !esit(eski, z.deger)
      islemler.push(
        (async () => {
          for (const b of adresDenetle(z.deger as string, { disAdres, ...(await adresKumeleri()) })) {
            // Değişmemiş eski adres yayını durdurmaz (uyarı); Site durumu da bunu gösterir.
            const seviye: Seviye = b.seviye === 'engel' && !degisti ? 'uyari' : b.seviye
            bulgular.push(bulguKur(seviye, b.kod, `${etiket}: ${b.mesaj}`, z.yol, undefined, b.oneri))
          }
        })(),
      )
    }

    if (z.alan.type === 'richText' && z.deger) {
      for (const baglanti of baglantilariTopla(z.deger)) {
        islemler.push(
          (async () => {
            if (baglanti.tur === 'ozel') {
              for (const b of adresDenetle(baglanti.url, { disAdres: true, ...(await adresKumeleri()) })) {
                bulgular.push(bulguKur(b.seviye, b.kod, `${etiket}: "${baglanti.url}" bağlantısı geçersiz. ${b.mesaj}`, z.yol, undefined, b.oneri))
              }
              return
            }
            if (!cozucu?.yayinda) return
            if (!(await cozucu.yayinda(baglanti.koleksiyon, baglanti.kimlik).catch(() => true))) {
              bulgular.push(bulguKur('engel', 'baglanti-yayinda-degil', `${etiket}: metindeki bir bağlantı yayında olmayan bir kayda gidiyor. Bağlantıyı düzeltin.`, z.yol))
            }
          })(),
        )
      }
    }
  })
  await Promise.all(islemler)

  // --- 3. Kayda özel kurallar ------------------------------------------------------------------------------------------------------
  const kural = girdi.kayit ? kayitKurallari[girdi.kayit] : undefined
  const kuralBaglami = digerDiller ? { ...baglam, digerDiller } : baglam
  if (kural) bulgular.push(...kural(girdi.birlesikVeri ?? veri, kuralBaglami))
  const asenkronKural = girdi.kayit ? asenkronKayitKurallari[girdi.kayit] : undefined
  if (asenkronKural) bulgular.push(...(await asenkronKural(girdi.birlesikVeri ?? veri, kuralBaglami).catch(() => [])))
  return bulgular
}

// Bulguların en yüksek seviyesi (`reviewStatus` ve denetim kutusu özeti).
export function enYuksekSeviye(bulgular: readonly Bulgu[]): 'temiz' | 'uyari' | 'engel' {
  if (bulgular.some((b) => b.seviye === 'engel')) return 'engel'
  if (bulgular.some((b) => b.seviye === 'uyari')) return 'uyari'
  return 'temiz'
}
