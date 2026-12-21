// `/simge/logo` yanıtı: SVG olduğu gibi (kısıtlayıcı CSP + nosniff), bit eşlem en çok 512 px PNG. Önbellek: istenen sürüm yayındakiyle
// eşleşirse `immutable` (adres sürüm taşır), eşleşmezse veya yedek amblemde kısa (docs/02 → "/simge/[ad]").
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { r2Ayari } from './config'
import { SIMGE_ZEMINI } from './marka'
import { logoDosyasi, medyaYerelKlasoru, uygulamaSimgesiDosyasi } from './queries'

const IMMUTABLE = 'public, max-age=31536000, immutable'
const KISA = 'public, max-age=300'
// Taslak kipinde (canlı önizleme) yanıt hiçbir yerde önbelleğe alınmaz: aynı adres yayındaki ziyaretçiye yayındaki dosyayı verir.
const TASLAK = 'private, no-store'

const ORTAK_BASLIKLAR = {
  'X-Content-Type-Options': 'nosniff',
  // SVG içindeki betik ve dış kaynak çalışmasın; yalnızca satır içi stil.
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'",
} as const

async function yedekAmblem(): Promise<Response> {
  const bayt = await readFile(path.join(process.cwd(), 'public', 'varsayilan', 'amblem.svg'))
  return new Response(new Uint8Array(bayt), { headers: { ...ORTAK_BASLIKLAR, 'Content-Type': 'image/svg+xml', 'Cache-Control': KISA } })
}

async function dosyaBaytlari(dosyaAdi: string): Promise<Uint8Array | null> {
  // Dosya adı veritabanından gelir; yalnızca son parça kullanılır (klasör gezintisi olmasın).
  const ad = path.basename(dosyaAdi)
  const r2 = r2Ayari()
  if (r2) {
    const yanit = await fetch(`${r2.publicUrl}/${encodeURIComponent(ad)}`)
    return yanit.ok ? new Uint8Array(await yanit.arrayBuffer()) : null
  }
  const klasor = await medyaYerelKlasoru()
  if (!klasor) return null
  try {
    return new Uint8Array(await readFile(path.join(klasor, ad)))
  } catch {
    return null
  }
}

// --- Uygulama simgeleri (`/simge/32.png` … `maskable-512.png`) ------------------------------------------------------------------
// Kaynak: Görünüm ve düzen → uygulama simgesi; yoksa veya okunamıyorsa paketteki simge (`public/simgeler`). Her boyut sharp ile üretilir.
// `maskable`: işletim sistemi simgeyi daire/yuvarlak kareyle keser; içerik %80'lik güvenli alana küçültülür, kenarlar koyu zeminle genişletilir.

const PAKET_SIMGESI = path.join('public', 'simgeler', 'uygulama-simgesi-512.png')

export const SIMGE_BOYUTLARI = {
  '32.png': { boyut: 32, maskable: false },
  '180.png': { boyut: 180, maskable: false },
  '192.png': { boyut: 192, maskable: false },
  '512.png': { boyut: 512, maskable: false },
  'maskable-512.png': { boyut: 512, maskable: true },
} as const
export type SimgeAdi = keyof typeof SIMGE_BOYUTLARI

export function simgeAdiMi(ad: string): ad is SimgeAdi {
  return Object.hasOwn(SIMGE_BOYUTLARI, ad)
}

export async function simgeUret(kaynak: Uint8Array, boyut: number, maskable: boolean): Promise<Buffer> {
  // Saydam kaynak koyu zemine oturtulur (ana ekranda saydam simge siyah/beyaz kalırdı).
  const kare = sharp(kaynak).flatten({ background: SIMGE_ZEMINI })
  if (!maskable) return kare.resize(boyut, boyut, { fit: 'cover' }).png().toBuffer()
  const ic = Math.round(boyut * 0.8)
  const kenar = Math.floor((boyut - ic) / 2)
  const icerik = await kare.resize(ic, ic, { fit: 'cover' }).png().toBuffer()
  // `copy`: kenar pikselleri yinelenir; paket simgesinin degrade zemini araya çizgi bırakmadan uzar.
  return sharp(icerik)
    .extend({ top: kenar, bottom: boyut - ic - kenar, left: kenar, right: boyut - ic - kenar, extendWith: 'copy' })
    .png()
    .toBuffer()
}

// Yanıt, istenen simge sürümü kaynağınkiyle eşleşiyorsa `immutable` (adres sürümü taşır); yedek simge `?v=0` ile eşleşir. Bozuk özel simge yedeğe düşer ve kısa önbellek alır.
export async function simgeYaniti(ad: SimgeAdi, istenenSurum: string | null, taslak = false): Promise<Response> {
  const { boyut, maskable } = SIMGE_BOYUTLARI[ad]
  const baslik = (onbellek: string) => ({ 'Content-Type': 'image/png', 'Cache-Control': taslak ? TASLAK : onbellek, 'X-Content-Type-Options': 'nosniff' })

  const ozel = await uygulamaSimgesiDosyasi(taslak)
  if (ozel) {
    const bayt = await dosyaBaytlari(ozel.filename)
    if (bayt) {
      try {
        const png = await simgeUret(bayt, boyut, maskable)
        return new Response(new Uint8Array(png), { headers: baslik(istenenSurum === ozel.version ? IMMUTABLE : KISA) })
      } catch {
        // Bozuk görsel: aşağıdaki paket simgesi, kısa önbellekle.
      }
    }
    const yedek = await simgeUret(await readFile(path.join(process.cwd(), PAKET_SIMGESI)), boyut, maskable)
    return new Response(new Uint8Array(yedek), { headers: baslik(KISA) })
  }
  const png = await simgeUret(await readFile(path.join(process.cwd(), PAKET_SIMGESI)), boyut, maskable)
  return new Response(new Uint8Array(png), { headers: baslik(istenenSurum === '0' ? IMMUTABLE : KISA) })
}

export async function logoYaniti(istenenSurum: string | null, taslak = false): Promise<Response> {
  const logo = await logoDosyasi(taslak)
  if (!logo) return yedekAmblem()
  const bayt = await dosyaBaytlari(logo.filename)
  if (!bayt) return yedekAmblem()

  const onbellek = taslak ? TASLAK : istenenSurum === logo.version ? IMMUTABLE : KISA
  if (logo.mimeType === 'image/svg+xml') {
    return new Response(new Uint8Array(bayt), { headers: { ...ORTAK_BASLIKLAR, 'Content-Type': 'image/svg+xml', 'Cache-Control': onbellek } })
  }
  try {
    const png = await sharp(bayt).resize(512, 512, { fit: 'inside', withoutEnlargement: true }).png().toBuffer()
    return new Response(new Uint8Array(png), { headers: { ...ORTAK_BASLIKLAR, 'Content-Type': 'image/png', 'Cache-Control': onbellek } })
  } catch {
    // Bozuk görsel siteyi bozmasın: paket amblemi.
    return yedekAmblem()
  }
}
