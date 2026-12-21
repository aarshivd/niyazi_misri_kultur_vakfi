import { z } from '@/lib/zod'
import { siteUrl } from '@/lib/config'
import { oturumTarihte, siradakiOturum, type Oturum } from '@/lib/ders-takvimi'
import { DILLER, ONTANIMLI_DIL, dilMi, type Dil } from '@/lib/dil-kodlari'
import { dersOlaylari, oturumOlayi, takvimMetni, type IcsOlay, type IcsSecenek } from '@/lib/ics'
import { now } from '@/lib/now'
import type { PublicDers } from '@/lib/public-dto'
import { dersler, medreseler, yayindakiDillerOku } from '@/lib/queries'
import { getOverrides } from '@/lib/arayuz-metinleri'
import { mesajBul, mesajlariBirlestir, type MesajAgaci } from '@/lib/mesajlar'
import { gunKismi } from '@/lib/tarih'

// Takvim uç noktaları (docs/08-entegrasyonlar.md → "7. Takvim"): `tumu.ics`, `medrese-<kısa-ad>.ics`, `ders-<kısa-ad>.ics[?tarih=YYYY-MM-DD]`.
// Veri YALNIZCA `queries.ts`'ten gelir (yayında + aktif; taslak okunmaz). Koordinat ve açık adres hiçbir yerde yoktur.
export const dynamic = 'force-dynamic'

const KISA_AD = '[a-z0-9]+(?:-[a-z0-9]+)*'
const DOSYA_DESENI = new RegExp(`^(?:(tumu)|medrese-(${KISA_AD})|ders-(${KISA_AD}))\\.ics$`)

const TARIH_DESENI = /^\d{4}-\d{2}-\d{2}$/
// `2026-02-30` gibi gerçek olmayan tarihler geçersizdir (Date taşırır; geri çevirince değişir).
function gercekTarih(deger: string): boolean {
  const an = new Date(`${deger}T12:00:00Z`)
  return !Number.isNaN(an.getTime()) && an.toISOString().slice(0, 10) === deger
}

const sorguSemasi = z.object({
  tarih: z
    .string()
    .regex(TARIH_DESENI)
    .refine(gercekTarih)
    // Makul yıl aralığı: uçtaki yıllar gün döngülerinde taşma (5xx) üretmesin → 404.
    .refine((t) => Number(t.slice(0, 4)) >= 2000 && Number(t.slice(0, 4)) <= 2100)
    .optional(),
  // Bilinmeyen kod Türkçeye düşer (dil seçimi sayfa gibi yumuşak); yayında olmayan dil aşağıda Türkçeye çevrilir.
  dil: z.enum(DILLER).optional().catch(undefined),
})

const BASLIKLAR = {
  'Content-Type': 'text/calendar; charset=utf-8',
  'Cache-Control': 'public, max-age=300, s-maxage=3600',
  'X-Content-Type-Options': 'nosniff',
}

function bulunamadi(): Response {
  return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' } })
}

// Eski kısa ad → güncel adres (tarih ve dil korunur). Göreli `Location` geçerlidir; ters vekil arkasında iç adres sızmaz.
function yonlendir(dosyaOnek: 'ders' | 'medrese', slug: string, sorgu: URLSearchParams): Response {
  const kalan = new URLSearchParams()
  for (const ad of ['tarih', 'dil']) {
    const deger = sorgu.get(ad)
    if (deger !== null) kalan.set(ad, deger)
  }
  const s = kalan.toString()
  return new Response(null, {
    status: 308,
    headers: { Location: `/api/takvim/${dosyaOnek}-${slug}.ics${s ? `?${s}` : ''}`, 'Cache-Control': BASLIKLAR['Cache-Control'], 'X-Content-Type-Options': 'nosniff' },
  })
}

// "Okunan eser: {book}" (programs.panel.bookPrefix): arayüz metni, panel değişiklikleri dahil (request.ts ile aynı birleşim). Okunamazsa yalnızca eser adı.
async function kitapSablonu(dil: Dil): Promise<string> {
  try {
    const dilDosyasi = async (d: Dil) => (await import(`../../../../messages/${d}.json`)).default as MesajAgaci
    const diller = dil === ONTANIMLI_DIL ? [ONTANIMLI_DIL] : [ONTANIMLI_DIL, dil]
    const [trVarsayilan, dilVarsayilan, degisiklikler] = await Promise.all([
      dilDosyasi(ONTANIMLI_DIL),
      dil === ONTANIMLI_DIL ? undefined : dilDosyasi(dil),
      getOverrides(diller, { taslak: false }).catch(() => ({}) as Partial<Record<Dil, MesajAgaci>>),
    ])
    const mesajlar = mesajlariBirlestir({
      trVarsayilan,
      trDegisiklik: degisiklikler[ONTANIMLI_DIL],
      dilVarsayilan,
      dilDegisiklik: dil === ONTANIMLI_DIL ? undefined : degisiklikler[dil],
    })
    return mesajBul(mesajlar, 'programs.panel.bookPrefix') ?? '{book}'
  } catch {
    return '{book}'
  }
}

function yanit(govde: string, dosya: string, ek: boolean): Response {
  return new Response(govde, {
    status: 200,
    headers: { ...BASLIKLAR, ...(ek ? { 'Content-Disposition': `attachment; filename="${dosya}"` } : {}) },
  })
}

export async function GET(istek: Request, { params }: { params: Promise<{ dosya: string }> }) {
  try {
    const { dosya } = await params
    const eslesme = DOSYA_DESENI.exec(dosya)
    if (!eslesme) return bulunamadi()
    const [, tumu, medreseAdi, dersAdi] = eslesme

    const sorgu = new URL(istek.url).searchParams
    const sorguSonucu = sorguSemasi.safeParse({ tarih: sorgu.get('tarih') ?? undefined, dil: sorgu.get('dil') ?? undefined })
    if (!sorguSonucu.success) return bulunamadi()
    const { tarih } = sorguSonucu.data

    // Yayında olmayan dil Türkçeye düşer.
    const istenen = sorguSonucu.data.dil ?? ONTANIMLI_DIL
    const dil: Dil = dilMi(istenen) && (await yayindakiDillerOku()).includes(istenen) ? istenen : ONTANIMLI_DIL

    const an = now()
    const liste = await dersler({ dil })
    const secenek: IcsSecenek = { dil, siteUrl: siteUrl(), an, kitapSablonu: await kitapSablonu(dil) }

    if (tumu) return yanit(takvimMetni(liste.flatMap((d) => dersOlaylari(d, secenek)), an), dosya, false)

    if (medreseAdi) {
      const medrese = (await medreseler({ dil })).find((m) => m.slug === medreseAdi || m.previousSlugs.includes(medreseAdi))
      if (!medrese) return bulunamadi()
      if (medrese.slug !== medreseAdi) return yonlendir('medrese', medrese.slug, sorgu)
      const olaylar = liste.filter((d) => d.madrasa?.slug === medrese.slug).flatMap((d) => dersOlaylari(d, secenek))
      return yanit(takvimMetni(olaylar, an), dosya, true)
    }

    const ders = liste.find((d) => d.slug === dersAdi || d.previousSlugs.includes(dersAdi as string))
    if (!ders) return bulunamadi()
    if (ders.slug !== dersAdi) return yonlendir('ders', ders.slug, sorgu)

    const oturum = oturumSec(ders, tarih, an)
    if (!oturum) return bulunamadi()
    const olay: IcsOlay = oturumOlayi(oturum, secenek)
    return yanit(takvimMetni([olay], an), dosya, true)
  } catch (hata) {
    // Günlüğe yalnızca ileti: ders/medrese verisi, konum ve kişisel veri yazılmaz.
    console.error('takvim: üretilemedi', hata instanceof Error ? hata.message : 'bilinmeyen hata')
    return new Response('Service unavailable', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })
  }
}

// `?tarih=` verilmişse o gün gerçekten dersin oturum günü olmalı (iptal / taşınan asıl gün değil); verilmemişse sıradaki oturum.
// Dönemlik programda oturum günü yoktur: tarih verilirse başlangıç gününe eşit olmalıdır.
function oturumSec(ders: PublicDers, tarih: string | undefined, an: Date): Oturum<PublicDers> | null {
  if (ders.period === 'donemlik') {
    const siradaki = siradakiOturum(ders, an)
    if (tarih === undefined) return siradaki
    return ders.startDate && gunKismi(ders.startDate) === tarih ? (siradaki ?? siradakiOturumuZorla(ders)) : null
  }
  return tarih === undefined ? siradakiOturum(ders, an) : oturumTarihte(ders, tarih)
}

// Bitmiş ama tarihle açıkça istenen dönemlik program (eski bağlantı): başlangıç gününde tüm gün etkinliği.
function siradakiOturumuZorla(ders: PublicDers): Oturum<PublicDers> | null {
  if (!ders.startDate) return null
  const gun = gunKismi(ders.startDate)
  return { ders, gun, saat: null, baslangic: new Date(`${gun}T23:59:00+03:00`), degisiklikNotu: null }
}
