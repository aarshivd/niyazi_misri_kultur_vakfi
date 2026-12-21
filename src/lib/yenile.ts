// Sayfa yenileme (docs/06 → "Ortak kurallar"; docs/02 → "Anında yenileme"). YALNIZCA yayındaki hâl değişince çağrılır;
// taslak ve otomatik kayıt yenileme yapmaz. Yol isteğin kaynağına göre AÇIKÇA seçilir (hata fırlatmasına güvenilmez):
//  - panelden gelen istek (`payloadAPI === 'REST'`) → `revalidatePath` doğrudan,
//  - Local API yazmaları (`'local'`: Payload işleri, zamanlanmış yayın, betikler) → `POST <INTERNAL_URL>/api/cron/yenile`
//    (Bearer `CRON_SECRET`; uç nokta yenilemeyi o istekte yapar). `CRON_SECRET` tanımlı değilse yalnızca günlüğe yazılır.
// `context.disableRevalidate` iken hiçbir şey yapılmaz. Yenileme hatası kaydı engellemez.
import { cronSecret, internalUrl } from './config'
import { DILLER } from './dil-kodlari'
import { dilliAdresler, type Etki } from './etki'

export type YenileIstegi = {
  payloadAPI?: string
  context?: Record<string, unknown>
  payload?: { logger?: { info: (m: string) => void; error: (m: unknown, ...a: unknown[]) => void } }
}

export type YenileBagimliliklari = {
  revalidatePath: (yol: string, tur?: 'page' | 'layout') => void
  // `/api/cron/yenile` iç isteği.
  icIstek: (yollar: { yollar: string[]; tum: boolean }) => Promise<void>
}

const IC_ISTEK_ZAMAN_ASIMI_MS = 10_000

/**
 * `POST <INTERNAL_URL>/api/cron/yenile`: "tüm sayfalar" gövdesiz, aksi hâlde `{ yollar }`. Yanıt başarılı değilse fırlatır (çağıran `yenile` yakalar ve
 * günlüğe yazar; kaydı engellemez). Gizli anahtar yoksa istek atılmaz.
 */
export async function icYenilemeIstegi(
  { yollar, tum }: { yollar: string[]; tum: boolean },
  secenek: { fetchFn?: typeof fetch; env?: Readonly<Record<string, string | undefined>>; logger?: { info: (m: string) => void } } = {},
): Promise<void> {
  const gizli = cronSecret(secenek.env)
  if (gizli === '') {
    secenek.logger?.info('Yenileme atlandı: CRON_SECRET tanımlı değil (iç istek atılamaz)')
    return
  }
  const yanit = await (secenek.fetchFn ?? fetch)(`${internalUrl(secenek.env)}/api/cron/yenile`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${gizli}`, ...(tum ? {} : { 'Content-Type': 'application/json' }) },
    body: tum ? undefined : JSON.stringify({ yollar }),
    signal: AbortSignal.timeout(IC_ISTEK_ZAMAN_ASIMI_MS),
    cache: 'no-store',
  })
  if (!yanit.ok) throw new Error(`/api/cron/yenile ${yanit.status} döndürdü`)
}

async function varsayilanBagimliliklar(istek: YenileIstegi): Promise<YenileBagimliliklari> {
  const { revalidatePath } = await import('next/cache')
  return {
    revalidatePath: (yol, tur) => revalidatePath(yol, tur),
    icIstek: (kapsam) => icYenilemeIstegi(kapsam, { logger: istek.payload?.logger }),
  }
}

export async function yenile(
  istek: YenileIstegi,
  etki: Etki,
  bagimliliklar?: YenileBagimliliklari,
): Promise<'atlandi' | 'rest' | 'ic-istek' | 'hata'> {
  if (istek.context?.disableRevalidate) return 'atlandi'
  if (!etki.tum && etki.yollar.length === 0) return 'atlandi'
  try {
    const b = bagimliliklar ?? (await varsayilanBagimliliklar(istek))
    if (istek.payloadAPI === 'REST') {
      if (etki.tum) b.revalidatePath('/', 'layout')
      else for (const yol of dilliAdresler(etki.yollar, DILLER)) b.revalidatePath(yol)
      return 'rest'
    }
    await b.icIstek({ yollar: etki.tum ? [] : dilliAdresler(etki.yollar, DILLER), tum: etki.tum })
    return 'ic-istek'
  } catch (hata) {
    istek.payload?.logger?.error(hata, 'Sayfa yenileme başarısız')
    return 'hata'
  }
}
