// `pnpm denetle:konum` (docs/10 → "Denetim betikleri"): çalışan uygulamanın HTML, RSC ve API yanıtlarında ve yüklenen JS dosyalarında
// seed koordinatları geçmemeli; HTML, RSC ve API yanıtlarında `"lat"`, `"lng"`, `"location"`, `"coordinates"` anahtarları geçmemeli
// (JS paketleri anahtar denetiminden muaftır: istemci kodu `/api/en-yakin`'e `{ lat, lng }` gönderir); ziyaretçi `GET /api/madrasas` → 403.
// `/api/harita/<kısa-ad>`: gövde BOŞ olmalı; koordinatın göründüğü tek yer 302 yanıtının `Location` başlığıdır (tasarım gereği, sızıntı sayılmaz);
// başka bir başlıkta koordinat varsa sızıntıdır. `POST /api/en-yakin` (örnek konum): yanıt koordinat ve yasak anahtar taşımamalı.
// Bulunan değer çıktıya YAZILMAZ (yalnızca adres ve neyin bulunduğu).
import { EN_YAKIN_ORNEGI, haritaAdresleri, seedKoordinatlari, taranacakAdresler } from './adresler.ts'
import { getir, gonder, sunucuAc, type Yanit } from './ortak.ts'

const YASAK_ANAHTARLAR = ['"lat"', '"lng"', '"location"', '"coordinates"']
const bulgular: string[] = []

function tara(adres: string, tur: string, yanit: Yanit, anahtarDenetimi: boolean, koordinatlar: string[]): void {
  for (const k of koordinatlar) {
    if (yanit.metin.includes(k)) bulgular.push(`${adres} [${tur}]: seed koordinat değeri bulundu`)
  }
  if (anahtarDenetimi) {
    for (const a of YASAK_ANAHTARLAR) {
      if (yanit.metin.includes(a)) bulgular.push(`${adres} [${tur}]: ${a} anahtarı bulundu`)
    }
  }
}

// `Location` dışındaki başlıklarda seed koordinatı geçmemeli (yönlendirme adresi tasarım gereği koordinat taşır).
function basliklariTara(adres: string, yanit: Yanit, koordinatlar: string[]): void {
  for (const [ad, deger] of yanit.baslik) {
    if (ad.toLowerCase() === 'location') continue
    for (const k of koordinatlar) {
      if (deger.includes(k)) bulgular.push(`${adres} [başlık ${ad}]: seed koordinat değeri bulundu`)
    }
  }
}

// `/api/harita/<kısa-ad>`: 302 (konumlu) veya 404; gövde boş; `Location` dışı başlıklarda koordinat yok; önbelleğe alınamaz.
// Hız sınırı (IP başına dakikada 20) nedeniyle medrese başına tek istek yapılır.
async function haritaDenetle(taban: string, koordinatlar: string[]): Promise<number> {
  const adresler = haritaAdresleri()
  for (const adres of adresler) {
    const yanit = await getir(`${taban}${adres}`)
    if (yanit.durum === 429) {
      bulgular.push(`${adres}: hız sınırına takıldı (429); bir dakika sonra yeniden çalıştırın`)
      continue
    }
    if (yanit.durum !== 302 && yanit.durum !== 404) bulgular.push(`${adres}: beklenmeyen durum ${yanit.durum} (302 veya 404 olmalı)`)
    if (yanit.metin !== '') bulgular.push(`${adres}: gövde boş olmalı`)
    if (!(yanit.baslik.get('cache-control') ?? '').includes('no-store')) bulgular.push(`${adres}: Cache-Control no-store olmalı`)
    basliklariTara(adres, yanit, koordinatlar)
  }
  return adresler.length
}

// `POST /api/en-yakin`: yanıt yalnızca `{ slug, km }` listesidir; koordinat ve yasak anahtar yok. Gövde ve konum çıktıya yazılmaz.
async function enYakinDenetle(taban: string, koordinatlar: string[]): Promise<void> {
  const adres = '/api/en-yakin'
  const yanit = await gonder(`${taban}${adres}`, EN_YAKIN_ORNEGI)
  if (yanit.durum === 429) {
    bulgular.push(`${adres}: hız sınırına takıldı (429); bir dakika sonra yeniden çalıştırın`)
    return
  }
  if (yanit.durum !== 200) {
    bulgular.push(`${adres}: beklenmeyen durum ${yanit.durum} (200 olmalı)`)
    return
  }
  tara(`POST ${adres}`, 'API', yanit, true, koordinatlar)
  basliklariTara(adres, yanit, koordinatlar)
  try {
    const liste = JSON.parse(yanit.metin) as unknown
    const duzgun =
      Array.isArray(liste) &&
      liste.every((k) => typeof k === 'object' && k !== null && Object.keys(k).sort().join() === 'km,slug')
    if (!duzgun) bulgular.push(`POST ${adres} [API]: yanıt yalnızca { slug, km } kayıtları taşımalı`)
  } catch {
    bulgular.push(`POST ${adres} [API]: yanıt JSON değil`)
  }
}

const sunucu = await sunucuAc()
let cikis = 0
try {
  const koordinatlar = seedKoordinatlari()
  const adresler = taranacakAdresler()
  const jsDosyalari = new Set<string>()
  let taranan = 0

  for (const adres of adresler) {
    const url = `${sunucu.url}${adres}`
    const api = adres.startsWith('/api/') || adres.endsWith('.xml')
    const html = await getir(url, { Accept: api ? '*/*' : 'text/html' })
    tara(adres, api ? 'API' : 'HTML', html, true, koordinatlar)
    taranan++
    if (!api) {
      const rsc = await getir(url, { RSC: '1', Accept: 'text/x-component' })
      tara(adres, 'RSC', rsc, true, koordinatlar)
      for (const e of html.metin.matchAll(/\/_next\/static\/[^"'\s)\\]+\.js/g)) jsDosyalari.add(e[0])
    }
  }
  for (const js of jsDosyalari) {
    const yanit = await getir(`${sunucu.url}${js}`)
    tara(js, 'JS', yanit, false, koordinatlar)
  }

  const haritaSayisi = await haritaDenetle(sunucu.url, koordinatlar)
  await enYakinDenetle(sunucu.url, koordinatlar)
  taranan += haritaSayisi + 1

  // Ziyaretçi REST ile medreseleri okuyamamalı.
  const rest = await getir(`${sunucu.url}/api/madrasas`)
  if (rest.durum !== 403) bulgular.push(`/api/madrasas: ziyaretçiye ${rest.durum} döndü (403 olmalı)`)

  console.log(`Konum denetimi: ${taranan} adres, ${jsDosyalari.size} JS dosyası tarandı.`)
  if (bulgular.length > 0) {
    console.error(`SORUN (${bulgular.length}):`)
    for (const b of bulgular) console.error(`  - ${b}`)
    cikis = 1
  } else {
    console.log('Temiz: konum bilgisi sızmıyor.')
  }
} catch (hata) {
  console.error(hata instanceof Error ? hata.message : hata)
  cikis = 2
} finally {
  await sunucu.kapat()
}
process.exit(cikis)
