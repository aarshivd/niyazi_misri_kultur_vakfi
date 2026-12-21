'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { Button } from '@/components/ui/Button'
import { dilMi, yon, type Dil } from '@/lib/dil-kodlari'

export type OfflineMetinleri = Record<Dil, { baslik: string; metin: string; yeniden: string }>

const abonelikYok = () => () => {}

// Dil sırası: adresteki dil öneki (servis çalışanı bu sayfayı istenen adreste sunar: `/en/vakfimiz` açılamadıysa adres yine `/en/…`'dir), sonra
// `NEXT_LOCALE` çerezi (next-intl, son ziyaret edilen dil), sonra tarayıcı dilinin ilk eşleşen kodu; hiçbiri yoksa Türkçe.
function dilSec(): Dil {
  const onek = window.location.pathname.split('/')[1]
  if (dilMi(onek)) return onek
  const cerez = /(?:^|;\s*)NEXT_LOCALE=([^;]+)/.exec(document.cookie)?.[1]
  if (dilMi(cerez)) return cerez
  for (const aday of navigator.languages ?? [navigator.language]) {
    const kod = aday.toLowerCase().split('-')[0]
    if (dilMi(kod)) return kod
    // Zazakî için tarayıcı dil kodu `zza`'dır (üç harf): yukarıdaki eşleşme yakalar.
  }
  return 'tr'
}

// Tasarım dili mevcut bileşenlerle: koyu zemin, serif başlık, altın düğme (404 sayfasıyla aynı kalıp). Bağlantı geri gelince sayfa kendini yeniler.
export function OfflineSayfa({ metinler }: { metinler: OfflineMetinleri }) {
  // Sunucu ve ilk istemci çizimi Türkçedir (hidrasyon uyuşmazlığı olmasın); bağlanınca seçilen dil gelir.
  const dil = useSyncExternalStore(abonelikYok, dilSec, () => 'tr' as Dil)

  useEffect(() => {
    document.documentElement.lang = dil
    document.documentElement.dir = yon(dil)
  }, [dil])

  // Bağlantı gelince sayfa kendini yeniler. `online` olayı her tarayıcıda güvenilir değildir (ör. bazı mobil tarayıcılar): sayfa açıkken 5 saniyede bir
  // sunucunun sağlık adresine bakılır (`/api/` servis çalışanından geçmez, önbellekten dönmez); yanıt gelirse yenilenir.
  useEffect(() => {
    const yenile = () => window.location.reload()
    window.addEventListener('online', yenile)
    const sayac = window.setInterval(() => {
      fetch('/api/saglik', { cache: 'no-store' }).then((y) => (y.ok ? yenile() : undefined), () => undefined)
    }, 5000)
    return () => {
      window.removeEventListener('online', yenile)
      window.clearInterval(sayac)
    }
  }, [])

  const m = metinler[dil]
  return (
    <main className="grid min-h-dvh place-items-center bg-night px-6 py-16 text-center text-white">
      <div className="grid max-w-[520px] justify-items-center gap-6">
        {/* Paket amblemi: servis çalışanı çevrim dışı sayfayla birlikte önbelleğe alır (logo panelden değişse de burada yedek amblem durur). */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/varsayilan/amblem.svg" alt="" width={72} height={72} className="size-[72px]" />
        <h1 lang={dil} className="font-serif text-[34px] leading-[1.2] font-semibold wrap-anywhere md:text-[44px]">
          {m.baslik}
        </h1>
        <p lang={dil} className="text-[17px] leading-[1.6] text-white/76 wrap-anywhere">
          {m.metin}
        </p>
        <Button onClick={() => window.location.reload()}>{m.yeniden}</Button>
      </div>
    </main>
  )
}
