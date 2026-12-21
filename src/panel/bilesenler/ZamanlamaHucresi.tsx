// Liste görünümünde "Zamanlama" sütunu (docs/12 → "Panel düzeni": durum yayında · taslak · zamanlandı). Sunucu bileşenidir: satırın ileri tarihli `schedulePublish` işlerini sorgular
// (sayfadaki satır sayısı kadar küçük bir sorgu). Zamanlanmış iş yoksa tire.
import type { Payload } from 'payload'

type Ozellikler = { rowData?: { id?: string | number }; payload: Payload; collectionSlug?: string }

const BICIM = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'short', timeStyle: 'short' })

export async function ZamanlamaHucresi({ rowData, payload, collectionSlug }: Ozellikler) {
  if (!rowData?.id || !collectionSlug) return <span>—</span>
  const { docs } = await payload.db.find({
    collection: 'payload-jobs',
    limit: 0,
    sort: 'waitUntil',
    where: {
      and: [
        { taskSlug: { equals: 'schedulePublish' } },
        { waitUntil: { greater_than: new Date() } },
        { 'input.doc.value': { equals: String(rowData.id) } },
        { 'input.doc.relationTo': { equals: collectionSlug } },
      ],
    } as never,
  })
  if (docs.length === 0) return <span>—</span>
  return (
    <span data-zamanlandi>
      {docs.map((is) => {
        const girdi = (is as { input?: { type?: string }; waitUntil?: string }).input
        const an = (is as { waitUntil?: string }).waitUntil
        return (
          <span key={String((is as { id?: unknown }).id)} style={{ display: 'block' }}>
            {girdi?.type === 'unpublish' ? 'Yayından kalkacak' : 'Yayınlanacak'}: {an ? BICIM.format(new Date(an)) : ''}
          </span>
        )
      })}
    </span>
  )
}
