// Panel uç noktaları (`/api/panel/*`, docs/12 → "Kod yerleşimi"): Payload kök `endpoints`. Hepsi yalnızca yönetici ve editöre açıktır (çevirmen 403), kullanıcının
// yetkisiyle okur (`overrideAccess: false`) ve yanıtlarında HİÇBİR ZAMAN medrese konumu bulunmaz: yalnızca bulgu iletileri, sayılar ve adresler döner.
import type { CollectionSlug, Endpoint, GlobalSlug, PayloadRequest } from 'payload'
import { editorVeyaYoneticiMi, yoneticiMi } from '@/access/roller'
import { kayitBulgulari } from '@/hooks/denetim-sunucu'
import { hedefiHazirla } from '@/hooks/kullanim-korumasi'
import type { GezginAlan } from '@/lib/denetim/alan-gezgini'
import { bekleyenDiller } from '@/lib/denetim/dil-farki'
import { DIL_ADLARI } from '@/lib/denetim/motor'
import { kayitKurallari } from '@/lib/denetim/kurallar'
import type { Belge, Bulgu } from '@/lib/denetim/tipler'
import { DILLER } from '@/lib/dil-kodlari'
import { etkilenenAdresler, type EtkiHedefi } from '@/lib/etki'
import { etkiVerisiTopla } from '@/lib/etki-veri'
import { kullanimlariBul } from '@/lib/iliskiler'
import { yayindakiKayit, yayindakiTekil } from '@/lib/yayindaki'
import { PANEL_METINLERI } from '@/panel/metinler'

const BASLIKLAR = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' }

export function yanit(durum: number, govde: unknown): Response {
  return Response.json(govde, { status: durum, headers: BASLIKLAR })
}

// Giriş yoksa 401, çevirmense 403; aksi hâlde null.
export function yetkiHatasi(req: PayloadRequest): Response | null {
  if (!req.user) return yanit(401, { hata: PANEL_METINLERI.uc.girisGerekli })
  if (!editorVeyaYoneticiMi(req)) return yanit(403, { hata: PANEL_METINLERI.uc.yetkiYok })
  return null
}

// Kayıt kimliği: yalnızca harf, rakam, alt çizgi ve tire (sorgu enjeksiyonu ve yol gezintisi yok).
const KIMLIK_DESENI = /^[\w-]{1,64}$/
export const kimlikGecerli = (id: string): boolean => KIMLIK_DESENI.test(id)

export type Hedef =
  | { tur: 'koleksiyon'; slug: string; id: string; alanlar: GezginAlan[] }
  | { tur: 'tekil'; slug: string; alanlar: GezginAlan[] }

// Yapılandırmada olan, taslaklı içerik kaydı (`kayitKurallari` tablosu) için hedef; değilse null.
export function hedefKur(
  payload: PayloadRequest['payload'],
  girdi: { koleksiyon?: string | null; global?: string | null; id?: string | number | null },
): Hedef | null {
  if (girdi.koleksiyon) {
    const id = girdi.id === undefined || girdi.id === null ? '' : String(girdi.id)
    const ayar = payload.config.collections.find((c) => c.slug === girdi.koleksiyon)
    if (!ayar || !id || !kimlikGecerli(id) || !(girdi.koleksiyon in kayitKurallari)) return null
    return { tur: 'koleksiyon', slug: girdi.koleksiyon, id, alanlar: ayar.fields as unknown as GezginAlan[] }
  }
  if (girdi.global) {
    const ayar = payload.config.globals.find((g) => g.slug === girdi.global)
    if (!ayar || !(girdi.global in kayitKurallari)) return null
    return { tur: 'tekil', slug: girdi.global, alanlar: ayar.fields as unknown as GezginAlan[] }
  }
  return null
}

// `?koleksiyon=…&id=…` veya `?global=…`.
export function hedefCoz(req: PayloadRequest): Hedef | null {
  const sorgu = new URL(req.url ?? 'http://x.invalid').searchParams
  return hedefKur(req.payload, { koleksiyon: sorgu.get('koleksiyon'), id: sorgu.get('id'), global: sorgu.get('global') })
}

export type OzetBulgu = Pick<Bulgu, 'seviye' | 'kod' | 'mesaj' | 'oneri' | 'alan'>
export type DilOzeti = {
  dil: string
  ad: string
  engel: number
  uyari: number
  bilgi: number
  bulgular: OzetBulgu[]
}
export type YayinOzeti = {
  diller: DilOzeti[]
  // Açık dilin dışında, yayındaki sürümden farklı taslağı olan diller.
  bekleyen: string[]
  etki: { yollar: string[]; tum: boolean }
  // Kaydın kendi sayfa adları (kısa ad ve eski adlar): "Bu kaydın sayfası" satırı için.
  bununSayfasi: string[]
  yayinda: boolean
}

function ozetle(bulgular: Bulgu[], dil: string): DilOzeti {
  const bu = bulgular.filter((b) => (b.dil ?? 'tr') === dil)
  return {
    dil,
    ad: DIL_ADLARI[dil] ?? dil,
    engel: bu.filter((b) => b.seviye === 'engel').length,
    uyari: bu.filter((b) => b.seviye === 'uyari').length,
    bilgi: bu.filter((b) => b.seviye === 'bilgi').length,
    bulgular: bu.map(({ seviye, kod, mesaj, oneri, alan }) => ({
      seviye,
      kod,
      mesaj,
      ...(oneri ? { oneri } : {}),
      ...(alan ? { alan } : {}),
    })),
  }
}

// Kaydın son taslağını bütün dillerde denetler ve yayınlanınca etkilenecek adresleri hesaplar. Kullanıcının yetkisiyle okunur (erişimi olmayan kayıt 404).
// `yalnizEtki`: "Nerede görünür?" kutusu denetimi çalıştırmadan yalnızca etkilenen adresleri ister (diller boş döner).
export async function yayinOzetiHesapla(
  req: PayloadRequest,
  hedef: Hedef,
  // `tamErisim`: istek sahibi yoktur (iş kuyruğu kancası, yetki ayrıca denetlenmiştir): erişim kuralları uygulanmadan okunur.
  secenek: { yalnizEtki?: boolean; tamErisim?: boolean } = {},
): Promise<YayinOzeti | null> {
  let taslakTr: Belge
  let taslakTum: Belge
  let yayindaki: Belge | null
  try {
    if (hedef.tur === 'koleksiyon') {
      const oku = (locale: 'tr' | 'all') =>
        req.payload.findByID({
          collection: hedef.slug as CollectionSlug,
          id: hedef.id,
          draft: true,
          locale,
          fallbackLocale: false,
          depth: 0,
          trash: true,
          overrideAccess: secenek.tamErisim === true,
          user: req.user,
        }) as unknown as Promise<Belge>
      ;[taslakTr, taslakTum] = await Promise.all([oku('tr'), oku('all')])
      yayindaki = await yayindakiKayit({ payload: req.payload }, hedef.slug, hedef.id)
    } else {
      const oku = (locale: 'tr' | 'all') =>
        req.payload.findGlobal({
          slug: hedef.slug as GlobalSlug,
          draft: true,
          locale,
          fallbackLocale: false,
          depth: 0,
          overrideAccess: secenek.tamErisim === true,
          user: req.user,
        }) as unknown as Promise<Belge>
      ;[taslakTr, taslakTum] = await Promise.all([oku('tr'), oku('all')])
      yayindaki = await yayindakiTekil({ payload: req.payload }, hedef.slug)
    }
  } catch {
    return null
  }

  const bulgular = secenek.yalnizEtki
    ? []
    : await kayitBulgulari({
        req,
        hedef:
          hedef.tur === 'koleksiyon'
            ? { tur: 'koleksiyon', slug: hedef.slug, id: hedef.id }
            : { tur: 'tekil', slug: hedef.slug },
        alanlar: hedef.alanlar,
        veri: taslakTr,
        birlesikVeri: taslakTr,
        yayindaki,
        dil: 'tr',
        digerDiller: true,
        taslak: taslakTum,
      })

  const veri = await etkiVerisiTopla(
    { payload: req.payload },
    hedef.slug as EtkiHedefi,
    { ...taslakTr, id: hedef.tur === 'koleksiyon' ? hedef.id : undefined },
    yayindaki,
  )
  const etki = etkilenenAdresler(hedef.slug as EtkiHedefi, veri)
  return {
    diller: secenek.yalnizEtki ? [] : DILLER.map((d) => ozetle(bulgular, d)),
    bekleyen: bekleyenDiller(hedef.alanlar, taslakTum, yayindaki, DILLER),
    etki: { yollar: etki.yollar, tum: etki.tum },
    bununSayfasi: [veri.slug, ...(veri.eskiSlugler ?? [])].filter(
      (s): s is string => typeof s === 'string' && s !== '',
    ),
    yayinda: !!yayindaki,
  }
}

const yayinOzeti: Endpoint = {
  path: '/panel/yayin-ozeti',
  method: 'get',
  handler: async (req) => {
    const hata = yetkiHatasi(req)
    if (hata) return hata
    const hedef = hedefCoz(req)
    if (!hedef) return yanit(400, { hata: PANEL_METINLERI.uc.hedefGecersiz })
    const yalnizEtki = new URL(req.url ?? 'http://x.invalid').searchParams.get('yalnizEtki') === '1'
    const ozet = await yayinOzetiHesapla(req, hedef, { yalnizEtki })
    if (!ozet) return yanit(404, { hata: PANEL_METINLERI.uc.bulunamadi })
    return yanit(200, ozet)
  },
}

export type KullanimYaniti = {
  kullanimlar: { tur_etiketi: string; baslik: string; alan?: string; adres: string; durum?: 'yayinda' | 'taslak' | 'copte' }[]
  // Kayıt sitede görünüyor mu? (Kullanım yalnızca görünen kayıt için engel olur; medya her zaman görünür sayılır.)
  gorunur: boolean
}

// Bir kaydı kullanan, sitede görünen kayıtlar ("Nerede kullanılıyor?"). Medya da sorulabilir.
const kullanim: Endpoint = {
  path: '/panel/kullanim',
  method: 'get',
  handler: async (req) => {
    const hata = yetkiHatasi(req)
    if (hata) return hata
    const sorgu = new URL(req.url ?? 'http://x.invalid').searchParams
    const koleksiyon = sorgu.get('koleksiyon')
    const id = sorgu.get('id')
    const ayar = req.payload.config.collections.find((c) => c.slug === koleksiyon)
    if (!koleksiyon || !ayar || !id || !kimlikGecerli(id) || (!(koleksiyon in kayitKurallari) && koleksiyon !== 'media')) {
      return yanit(400, { hata: PANEL_METINLERI.uc.hedefGecersiz })
    }
    let belge: Belge
    try {
      belge = (await req.payload.findByID({ collection: koleksiyon as CollectionSlug, id, depth: 0, trash: true, locale: 'all', fallbackLocale: false, overrideAccess: false, user: req.user })) as unknown as Belge
    } catch {
      return yanit(404, { hata: PANEL_METINLERI.uc.bulunamadi })
    }
    const gorunur = koleksiyon === 'media' ? true : belge._status === 'published' && !belge.deletedAt
    // `tum=1` (yalnızca yönetici; Acil kaldır onay penceresi): bekleyen taslaklar ve çöp kutusu da listelenir.
    const tum = sorgu.get('tum') === '1' && koleksiyon === 'media' && yoneticiMi(req)
    const bulunan = await kullanimlariBul(req.payload, hedefiHazirla(koleksiyon, belge), req, tum ? { taslaklarDahil: true } : {})
    const yonetim = req.payload.config.routes.admin
    const govde: KullanimYaniti = {
      gorunur,
      kullanimlar: bulunan.map((k) => ({
        tur_etiketi: k.tur_etiketi,
        baslik: k.baslik,
        ...(k.alan ? { alan: k.alan } : {}),
        ...(k.durum ? { durum: k.durum } : {}),
        adres: k.tur === 'tekil' ? `${yonetim}/globals/${k.slug}` : `${yonetim}/collections/${k.slug}/${k.id}`,
      })),
    }
    return yanit(200, govde)
  },
}

export const panelUcNoktalari: Endpoint[] = [yayinOzeti, kullanim]
