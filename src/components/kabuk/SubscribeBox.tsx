'use client'

import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { BildirimDugmesi, BildirimNotu, bildirimDugmesiGorunur, useBildirim } from './BildirimDugmesi'

type Props = {
  /** Site ayarları → WhatsApp kanalı; boşsa düğme gizli. */
  kanalUrl: string
  visualTest: boolean
  /** VAPID açık anahtarı (sunucu bileşeninden; boşsa bildirim kapalıdır). */
  vapidKey?: string
}

// reference.css .sub: "Duyurulardan ilk siz haberdar olun" kutusu (alt bilginin en üst parçası). "Bildirimleri Aç" görünürlüğü: VISUAL_TEST=1 iken
// tasarımdaki hâl, değilken tarayıcı desteğine göre (destek yoksa gizli, iPhone'da önce ana ekrana ekleme ipucu).
export function SubscribeBox({ kanalUrl, visualTest, vapidKey = '' }: Props) {
  const t = useTranslations('subscribe')
  const bildirim = useBildirim(vapidKey)
  const dugmeGoster = bildirimDugmesiGorunur(visualTest, bildirim.durum)
  const iosIpucu = !visualTest && bildirim.durum === 'ios-ana-ekran'
  // reference.css: `.sub p` (16 px, üst boşluk 6) `.sub-note`u ezer; notlar da aynı ölçüde
  const notSinifi = 'mt-1.5 max-w-[560px] text-[16px] text-white/76'

  return (
    <div className="relative grid items-center gap-4 rounded-[26px] border border-white/15 bg-[linear-gradient(120deg,rgba(255,255,255,.09),rgba(255,255,255,.035))] px-5 py-[22px] md:grid-cols-[auto_minmax(0,1fr)] md:gap-7 md:px-[34px] md:py-[26px] lg:grid-cols-[auto_minmax(0,1fr)_auto]">
      <span className="hidden size-16 flex-none place-items-center rounded-full border border-gold/55 bg-black/22 text-gold md:grid">
        <Icon name="bell" className="size-7 [stroke-width:1.5]" />
      </span>
      <div>
        <h3 className="font-serif text-2xl font-semibold leading-[1.2] text-white md:text-[30px]">{t('title')}</h3>
        <p className="mt-1.5 max-w-[560px] text-[16px] text-white/76">{t('text')}</p>
      </div>
      <div className="grid w-full justify-items-start gap-3 md:col-span-full md:w-auto lg:col-span-1">
        {(kanalUrl !== '' || dugmeGoster) && (
          <div className="flex w-full flex-wrap gap-3 md:w-auto">
            {kanalUrl !== '' && (
              <Button href={kanalUrl} size="sm" icon="wa" className="w-full md:w-auto" target="_blank" rel="noopener nofollow">
                {t('channel')}
              </Button>
            )}
            <BildirimDugmesi durum={bildirim.durum} ac={bildirim.ac} visualTest={visualTest} variant="ghost" size="sm" />
          </div>
        )}
        <BildirimNotu durum={bildirim.durum} kapat={bildirim.kapat} className={notSinifi} />
        {iosIpucu && <p className={notSinifi}>{t('iosHint')}</p>}
        <p className={notSinifi}>{t('note')}</p>
      </div>
    </div>
  )
}
