// `pnpm denetle:icerik [--statik] [--ayrintili]` (docs/10 → "Denetim betikleri"): `docs/05` → "Kesin yasaklar" ifadelerini arar.
//  - `--statik`: yalnızca `src/messages/*.json` ve `seed/*.json` taranır (sunucu açılmaz, derleme gerekmez).
//  - bayraksız: ayrıca çalışan sayfaların görünür metni taranır (kendi sunucusunu açar; önce `pnpm build`).
// Eşleşme dilin küçük harf kuralıyla, TAM kelime/öbek olarak yapılır; yanlış pozitifler `izinli.json`'da gerekçesiyle tutulur.
// Kesin liste → engel (çıkış kodu 1); bağlamsal liste → uyarı (sayısı yazılır, `--ayrintili` ile satırları).
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { icerikKurallariniUygula, type Eslesme } from '../../src/lib/denetim/icerik-kurallari.ts'
import { taranacakAdresler } from './adresler.ts'
import { bayrakVarMi, getir, KOK, sunucuAc } from './ortak.ts'

type Dil = 'tr' | 'en' | 'ar' | 'ku' | 'zza'
const DILLER: readonly Dil[] = ['tr', 'en', 'ar', 'ku', 'zza']
const dilMi = (d: string): d is Dil => (DILLER as readonly string[]).includes(d)

type Izin = { kaynak: string; yol: string; ifade: string; gerekce: string }
const izinler: Izin[] = (JSON.parse(readFileSync(path.join(KOK, 'scripts', 'denetle', 'izinli.json'), 'utf8')) as { izinli: Izin[] }).izinli
for (const i of izinler) {
  if (!i.gerekce || i.gerekce.trim() === '') throw new Error(`izinli.json: "${i.kaynak} · ${i.yol}" için gerekçe yazılmalı.`)
}

type Bulgu = { kaynak: string; yol: string; eslesme: Eslesme }
const bulgular: Bulgu[] = []
let taranan = 0

function metniTara(kaynak: string, yol: string, metin: string, dil: Dil): void {
  const izinliIfadeler = izinler.filter((i) => i.kaynak === kaynak && i.yol === yol).map((i) => i.ifade)
  taranan++
  for (const eslesme of icerikKurallariniUygula(metin, dil, { baglamsal: true, izinliIfadeler })) bulgular.push({ kaynak, yol, eslesme })
}

const DIL_HARITASI = (d: unknown): d is Record<string, unknown> =>
  typeof d === 'object' && d !== null && !Array.isArray(d) && Object.keys(d).length > 0 && Object.keys(d).every(dilMi)

function dolas(kaynak: string, deger: unknown, yol: string, dil: Dil): void {
  if (typeof deger === 'string') return metniTara(kaynak, yol, deger, dil)
  if (Array.isArray(deger)) return deger.forEach((d, i) => dolas(kaynak, d, `${yol}[${i}]`, dil))
  if (typeof deger !== 'object' || deger === null) return
  if (DIL_HARITASI(deger)) {
    for (const [d, v] of Object.entries(deger)) if (dilMi(d)) dolas(kaynak, v, `${yol}.${d}`, d)
    return
  }
  for (const [ad, v] of Object.entries(deger)) {
    // `_not`: seed dosyalarının yazarlara notudur (yasak ifadeleri anlatabilir), yayınlanmaz.
    if (ad === '_not') continue
    dolas(kaynak, v, yol ? `${yol}.${ad}` : ad, dil)
  }
}

// 1) Dil dosyaları
for (const dil of DILLER) {
  const dosya = `src/messages/${dil}.json`
  dolas(dosya, JSON.parse(readFileSync(path.join(KOK, dosya), 'utf8')), '', dil)
}
// 2) Seed
for (const ad of readdirSync(path.join(KOK, 'seed')).filter((d) => d.endsWith('.json'))) {
  dolas(`seed/${ad}`, JSON.parse(readFileSync(path.join(KOK, 'seed', ad), 'utf8')), '', 'tr')
}

// 3) Çalışan sayfaların görünür metni
function gorunurMetin(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
}

let cikis = 0
if (!bayrakVarMi('--statik')) {
  const sunucu = await sunucuAc().catch((hata: unknown) => {
    console.error(hata instanceof Error ? hata.message : hata)
    process.exit(2)
  })
  try {
    for (const adres of taranacakAdresler().filter((a) => !a.startsWith('/api/') && !a.endsWith('.xml'))) {
      const yanit = await getir(`${sunucu.url}${adres}`, { Accept: 'text/html' })
      if (yanit.durum >= 300 && yanit.durum < 400) continue
      const dil = adres.split('/')[1] ?? 'tr'
      metniTara(`sayfa ${adres}`, 'görünür metin', gorunurMetin(yanit.metin), dilMi(dil) ? dil : 'tr')
    }
  } finally {
    await sunucu.kapat()
  }
}

const engeller = bulgular.filter((b) => b.eslesme.seviye === 'engel')
const uyarilar = bulgular.filter((b) => b.eslesme.seviye === 'uyari')
console.log(`İçerik denetimi: ${taranan} metin tarandı · ${engeller.length} engel · ${uyarilar.length} uyarı.`)
for (const b of engeller) console.error(`  ENGEL  ${b.kaynak} · ${b.yol}  [${b.eslesme.kod}]  "${b.eslesme.ifade}" — ${b.eslesme.aciklama}`)
if (bayrakVarMi('--ayrintili')) {
  for (const b of uyarilar) console.log(`  uyarı  ${b.kaynak} · ${b.yol}  [${b.eslesme.kod}]  "${b.eslesme.ifade}"`)
}
if (engeller.length > 0) cikis = 1
else console.log('Temiz: kesin yasak ifade yok.')
process.exit(cikis)
