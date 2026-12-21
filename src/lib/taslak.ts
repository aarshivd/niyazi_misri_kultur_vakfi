// Taslak kipi (docs/12 → "Canlı önizleme"): sayfa `draftMode()`'u ve panel oturumunu okur; ikisi de varsa `queries.ts`'e `{ taslak: true }` geçer.
// Taslak kipi çerezi tarayıcının tamamında geçerlidir; çıkış yapılmış ya da oturumu düşmüş tarayıcıda çerez kalsa da yayındaki hâl çizilir.
//
// Kurallar:
//  - `draftMode()` önce ve try dışında okunur: kapalıyken (ziyaretçi) başka hiçbir şey yapılmaz, sayfa ISR önbelleğinden sunulur.
//  - `headers()` ve Payload YALNIZCA kip açıkken çağrılır (Next taslak isteğini zaten önbelleksiz çizer) ve `payload` dinamik içe aktarılır.
//  - Oturum denetimi hatası taslağı kapatır (yayındaki hâl çizilir); bir veritabanı hatası taslak sayfaları ve (request.ts üzerinden) çevirileri düşürmesin.
//  - Yalnızca sayfa, düzen ve `generateMetadata` çağırır; `generateStaticParams`, işler ve kancalar çağırmaz.
import { draftMode, headers } from 'next/headers'
import { cache } from 'react'

export const taslakKipi = cache(async (): Promise<boolean> => {
  const { isEnabled } = await draftMode()
  if (!isEnabled) return false
  try {
    const { getPayload } = await import('payload')
    const { default: config } = await import('@payload-config')
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: await headers() })
    return !!user
  } catch (hata) {
    console.error('[taslak] oturum denetlenemedi; yayındaki hâl gösterilecek', hata instanceof Error ? hata.message : '')
    return false
  }
})
