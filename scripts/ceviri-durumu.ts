// `pnpm ceviri:durum`: çeviri durumu `tamam` olmayan kayıtları dil bazında listeler (docs/06 `translationStatus`).
import config from '@payload-config'
import { getPayload } from 'payload'
import type { CollectionSlug, GlobalSlug } from 'payload'
import { DILLER } from '../src/lib/dil-kodlari'
import { ceviriDurumlari, tamamOlmayanDiller } from '../src/lib/ceviri-durumu'

const payload = await getPayload({ config })

type Satir = { kaynak: string; kayit: string; durum: Record<string, string> }
const satirlar: Satir[] = []

function baslik(belge: Record<string, unknown>): string {
  for (const alan of ['title', 'name', 'key', 'role', 'slug']) {
    const d = belge[alan]
    if (typeof d === 'string' && d) return d
    if (d && typeof d === 'object') {
      const tr = (d as Record<string, unknown>).tr
      if (typeof tr === 'string' && tr) return tr
    }
  }
  return String(belge.id ?? '?')
}

// translationStatus alanı olan koleksiyonlar ve tekil kayıtlar
for (const koleksiyon of payload.config.collections) {
  if (!koleksiyon.fields.some((f) => 'name' in f && f.name === 'translationStatus')) continue
  const sonuc = await payload.find({
    collection: koleksiyon.slug as CollectionSlug,
    locale: 'all',
    fallbackLocale: false,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  for (const d of sonuc.docs as unknown as Record<string, unknown>[]) {
    if (tamamOlmayanDiller(d.translationStatus).length > 0) satirlar.push({ kaynak: koleksiyon.slug, kayit: baslik(d), durum: ceviriDurumlari(d.translationStatus) })
  }
}
for (const tekil of payload.config.globals) {
  if (!tekil.fields.some((f) => 'name' in f && f.name === 'translationStatus')) continue
  const d = (await payload.findGlobal({ slug: tekil.slug as GlobalSlug, locale: 'all', fallbackLocale: false, depth: 0, overrideAccess: true })) as unknown as Record<string, unknown>
  if (tamamOlmayanDiller(d.translationStatus).length > 0) satirlar.push({ kaynak: tekil.slug, kayit: '(tekil kayıt)', durum: ceviriDurumlari(d.translationStatus) })
}

if (satirlar.length === 0) {
  console.log('Bütün içerikler tüm dillerde "tamam".')
} else {
  console.log(`Çevirisi tamamlanmamış ${satirlar.length} kayıt:`)
  console.table(satirlar.map((s) => ({ kaynak: s.kaynak, kayit: s.kayit.slice(0, 40), ...Object.fromEntries(DILLER.map((d) => [d, s.durum[d]])) })))
}
