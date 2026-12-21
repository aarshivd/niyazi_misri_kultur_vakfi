// Arayüz çevirilerinin durum raporu: pnpm ceviri:eksik [dil…]
// Her dil için tr.json'a göre eksik/fazla anahtarlar, değişken adı farkları, ICU sözdizimi, durum.json ve kontrolBekleyen.
// Çıkış 1: ICU hatası, değişken uyuşmazlığı, tr'de olmayan anahtar veya geçersiz durum.json. Eksik anahtar yalnızca rapor edilir
// (taslak dilde eksik olabilir; eksik anahtar Türkçeye düşer).
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { parse, TYPE } from '@formatjs/icu-messageformat-parser'

const klasor = path.resolve('src/messages')
const DILLER = ['en', 'ar', 'ku', 'zza']
const DURUMLAR = ['eksik', 'taslak', 'tamam']

const oku = (ad) => JSON.parse(readFileSync(path.join(klasor, ad), 'utf8'))

function duzlestir(nesne, onek = '') {
  const sonuc = new Map()
  for (const [anahtar, deger] of Object.entries(nesne)) {
    const yol = onek + anahtar
    if (deger !== null && typeof deger === 'object') {
      for (const [k, v] of duzlestir(deger, yol + '.')) sonuc.set(k, v)
    } else {
      sonuc.set(yol, deger)
    }
  }
  return sonuc
}

// Mesajdaki değişken (ve etiket) adları kümesi; plural/select içindekiler dahil.
function degiskenler(ogeler, kume = new Set()) {
  for (const oge of ogeler) {
    switch (oge.type) {
      case TYPE.argument:
      case TYPE.number:
      case TYPE.date:
      case TYPE.time:
        kume.add(oge.value)
        break
      case TYPE.select:
      case TYPE.plural:
        kume.add(oge.value)
        for (const secenek of Object.values(oge.options)) degiskenler(secenek.value, kume)
        break
      case TYPE.tag:
        kume.add(`<${oge.value}>`)
        degiskenler(oge.children, kume)
        break
    }
  }
  return kume
}

function icuCoz(metin) {
  try {
    return { degiskenler: degiskenler(parse(metin)) }
  } catch (hata) {
    return { hata: hata instanceof Error ? hata.message : String(hata) }
  }
}

const istenen = process.argv.slice(2).filter((a) => !a.startsWith('-'))
const gecersiz = istenen.filter((d) => !DILLER.includes(d))
if (gecersiz.length) {
  console.error(`Bilinmeyen dil: ${gecersiz.join(', ')} (geçerli: ${DILLER.join(', ')})`)
  process.exit(2)
}
const hedefler = istenen.length ? istenen : DILLER

const tr = duzlestir(oku('tr.json'))
const durum = oku('durum.json')
const trDegiskenleri = new Map()
let hataSayisi = 0
const hata = (satir) => {
  hataSayisi++
  console.log(`  ✗ ${satir}`)
}

console.log(`Türkçe (kaynak): ${tr.size} anahtar`)
for (const [anahtar, metin] of tr) {
  const sonuc = icuCoz(metin)
  if (sonuc.hata) hata(`tr ICU hatası: ${anahtar} — ${sonuc.hata}`)
  else trDegiskenleri.set(anahtar, sonuc.degiskenler)
}

const ozet = []
for (const dil of hedefler) {
  console.log(`\n${dil}`)
  const mesajlar = duzlestir(oku(`${dil}.json`))
  const eksik = [...tr.keys()].filter((k) => !mesajlar.has(k))
  const fazla = [...mesajlar.keys()].filter((k) => !tr.has(k))
  const kayit = durum[dil]

  if (!kayit || !DURUMLAR.includes(kayit.durum)) {
    hata(`durum.json: "${dil}" için geçerli durum yok (eksik · taslak · tamam)`)
  }
  const bekleyen = Array.isArray(kayit?.kontrolBekleyen) ? kayit.kontrolBekleyen : null
  if (!bekleyen) hata(`durum.json: "${dil}" için kontrolBekleyen bir dizi olmalı`)
  for (const anahtar of bekleyen ?? []) {
    if (!tr.has(anahtar)) hata(`durum.json: kontrolBekleyen'de olmayan anahtar: ${anahtar}`)
  }

  for (const anahtar of fazla) hata(`tr.json'da olmayan anahtar: ${anahtar}`)
  for (const [anahtar, metin] of mesajlar) {
    if (typeof metin !== 'string' || metin.trim() === '') {
      hata(`boş veya metin olmayan değer: ${anahtar}`)
      continue
    }
    const sonuc = icuCoz(metin)
    if (sonuc.hata) {
      hata(`ICU hatası: ${anahtar} — ${sonuc.hata}`)
      continue
    }
    const beklenen = trDegiskenleri.get(anahtar)
    if (!beklenen) continue
    const eksikDegisken = [...beklenen].filter((d) => !sonuc.degiskenler.has(d))
    const fazlaDegisken = [...sonuc.degiskenler].filter((d) => !beklenen.has(d))
    if (eksikDegisken.length || fazlaDegisken.length) {
      hata(
        `değişken uyuşmazlığı: ${anahtar} (eksik: ${eksikDegisken.join(', ') || '—'}; fazla: ${fazlaDegisken.join(', ') || '—'})`,
      )
    }
  }

  console.log(`  durum: ${kayit?.durum ?? '?'} · anahtar: ${mesajlar.size}/${tr.size} · kontrol bekleyen: ${bekleyen?.length ?? '?'}`)
  if (eksik.length) {
    console.log(`  eksik anahtar (${eksik.length}, Türkçe görünür):`)
    for (const anahtar of eksik.slice(0, 25)) console.log(`    - ${anahtar}`)
    if (eksik.length > 25) console.log(`    … ve ${eksik.length - 25} tane daha`)
  }
  if (bekleyen?.length) console.log(`  kontrol bekleyen: ${bekleyen.join(', ')}`)
  ozet.push({ dil, durum: kayit?.durum ?? '?', eksik: eksik.length, bekleyen: bekleyen?.length ?? 0 })
}

console.log('\nÖzet')
console.log('dil   durum   eksik  kontrol bekleyen')
for (const o of ozet) {
  console.log(`${o.dil.padEnd(5)} ${o.durum.padEnd(8)} ${String(o.eksik).padStart(5)}  ${o.bekleyen}`)
}
if (hataSayisi) {
  console.log(`\n${hataSayisi} hata var.`)
  process.exit(1)
}
console.log('\nHata yok.')
