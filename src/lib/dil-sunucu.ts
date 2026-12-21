// Yalnızca SUNUCU: yayındaki dillerin okunması ve her sayfa başındaki dil denetimi. Payload'a dokunduğu için middleware'e
// (`proxy.ts`) ve istemci bileşenlerine bağlanmamalıdır; onlar `diller.ts`'i kullanır.
import { notFound, redirect } from 'next/navigation'
import { cache } from 'react'
import { ONTANIMLI_DIL, dilMi, type Dil } from './dil-kodlari'
import { taslakKipi } from './taslak'

// Yayındaki diller: Diller ve yasal metinler (`admin-settings` → `languages`) kaydından okunur; Türkçe her zaman açıktır. Okuma başarısız
// olursa beş dil açık sayılır (site açılsın). İstek başına bir kez okunur (React `cache`).
const diller = cache(async (): Promise<readonly Dil[]> => {
  const { yayindakiDillerOku } = await import('./queries')
  return yayindakiDillerOku()
})

export function yayindakiDiller(): Promise<readonly Dil[]> {
  return diller()
}

// Her sayfa başında çağrılır: geçersiz kod 404, yayında olmayan dil `/tr` karşılığına yönlenir.
export async function liveLocaleOrRedirect(locale: string, yol: string): Promise<Dil> {
  if (!dilMi(locale)) notFound()
  // Taslak kipinde yayında olmayan dil de açılır: çeviri, dil açılmadan önce önizlemede görülür (docs/12). `yayindakiDiller` değişmez: kapalı dil menüye girmez.
  if (await taslakKipi()) return locale
  if (!(await yayindakiDiller()).includes(locale)) {
    redirect(`/${ONTANIMLI_DIL}${yol === '/' ? '' : yol}`)
  }
  return locale
}
