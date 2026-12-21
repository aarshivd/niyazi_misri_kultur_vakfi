'use client'

// reference.css .dside: Duyurulardan haberdar olun · Yaklaşan etkinlikler · Arşiv. Telefonda ana sütunun altında, masaüstünde yapışkan.
// Yaklaşan etkinlikler sunucudan adaylarla gelir; tarihi geçen (ISR sayfası bayatlamış olabilir) istemcide elenir. "Bildirimleri Aç" davranışı görev 16'da.
import { useLocale, useTranslations } from 'next-intl'
import { useMemo } from 'react'
import { Button } from '@/components/ui/Button'
import { DateBadge } from '@/components/ui/DateBadge'
import { Link } from '@/i18n/navigation'
import { BildirimDugmesi, BildirimNotu, bildirimDugmesiGorunur, useBildirim } from '@/components/kabuk/BildirimDugmesi'
import type { Dil } from '@/lib/diller'
import { sorguNesnesi } from '@/lib/sorgu'
import { dilOzellikleri } from '@/sections/home/kayit-yardimcilari'
import { useSimdi } from '@/sections/home/useSimdi'
import type { YaklasanEtkinlik } from './duyuru-verisi'
import { filtreParametreleri, type DuyuruFiltresi } from './filtre'
import { arsivAyiMetni, rozetParcalari } from './tarih-metni'

const GORUNEN_ETKINLIK = 3

type Props = {
  /** Site ayarları → WhatsApp kanalı; boşsa düğme gizli. */
  kanalUrl: string
  visualTest: boolean
  /** VAPID açık anahtarı; boşsa bildirim düğmesi çizilmez. */
  vapidKey: string
  etkinlikler: readonly YaklasanEtkinlik[]
  /** Sunucunun "şimdi"si (ISO). */
  an: string
  /** Arşivdeki aylar (`YYYY-MM`). */
  aylar: readonly string[]
  filtre: DuyuruFiltresi
}

const KUTU = 'glass px-6 pt-6 pb-[22px]'
const KUTU_BASLIK = 'font-serif text-[23px] leading-[1.2] font-semibold wrap-anywhere'

export function YanSutun({ kanalUrl, visualTest, vapidKey, etkinlikler, an: anIso, aylar, filtre }: Props) {
  const t = useTranslations('announcements')
  const tAbone = useTranslations('subscribe')
  const dil = useLocale() as Dil
  const an = useSimdi(anIso)
  const bildirim = useBildirim(vapidKey)
  const dugmeGoster = bildirimDugmesiGorunur(visualTest, bildirim.durum)

  const gorunen = useMemo(() => etkinlikler.filter((e) => new Date(e.an).getTime() >= an.getTime()).slice(0, GORUNEN_ETKINLIK), [etkinlikler, an])

  // Adresle gelen ay son 6 ay listesinde yoksa da görünür ve vurgulu kalır: süzgeç kaldırılamaz bir tuzak olmasın.
  const arsivAylari = filtre.ay && !aylar.includes(filtre.ay) ? [filtre.ay, ...aylar] : aylar

  // Seçili aya tekrar basınca ay kalkar; kategori süzgeci korunur.
  const ayAdresi = (ay: string) => ({
    pathname: '/duyurular' as const,
    query: sorguNesnesi(filtreParametreleri({ ...filtre, ay: filtre.ay === ay ? null : ay })),
  })

  return (
    <aside className="grid min-w-0 gap-5 lg:sticky lg:top-5">
      {(kanalUrl !== '' || dugmeGoster) && (
        <div className={KUTU}>
          <h3 className={KUTU_BASLIK}>{t('subscribeTitle')}</h3>
          <p className="mt-2 text-[15px] text-ink-2">{t('subscribeText')}</p>
          <div className="mt-4 grid gap-2.5">
            {kanalUrl !== '' && (
              <Button variant="ink" icon="wa" href={kanalUrl} target="_blank" rel="noopener nofollow" className="h-[50px]! w-full text-[15.5px]!">
                {tAbone('channel')}
              </Button>
            )}
            <BildirimDugmesi durum={bildirim.durum} ac={bildirim.ac} visualTest={visualTest} variant="line" className="h-[50px]! w-full text-[15.5px]!" />
            <BildirimNotu durum={bildirim.durum} kapat={bildirim.kapat} className="text-[14px] text-ink-2" />
          </div>
        </div>
      )}

      {gorunen.length > 0 && (
        <div className={KUTU}>
          <h3 className={KUTU_BASLIK}>{t('upcoming')}</h3>
          <ul className="mt-3 grid gap-1">
            {gorunen.map((e) => {
              const rozet = rozetParcalari(e.gun, dil)
              return (
                <li key={e.slug} className="border-t border-[rgba(16,25,23,.08)] first:border-t-0">
                  <Link href={`/programlar?ders=${e.slug}`} className="flex min-h-11 items-center gap-3.5 py-2.5">
                    <DateBadge orta gun={rozet.gun} ay={rozet.ay} dateTime={e.gun} />
                    <span className="min-w-0">
                      <b {...dilOzellikleri(e.baslik, dil)} className="line-clamp-3 text-[15.5px] leading-[1.35] font-semibold wrap-anywhere">
                        {e.baslik.text}
                      </b>
                      {e.alt !== '' && <span className="mt-0.5 block text-[13.5px] text-ink-3 wrap-anywhere">{e.alt}</span>}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {arsivAylari.length > 0 && (
        <nav aria-label={t('archive')} className={KUTU}>
          <h3 className={KUTU_BASLIK}>{t('archive')}</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {arsivAylari.map((ay) => (
              <Link
                key={ay}
                href={ayAdresi(ay)}
                scroll={false}
                aria-current={filtre.ay === ay ? 'true' : undefined}
                className={
                  filtre.ay === ay
                    ? /* reference.css .arch-l a: 34 px (tasarım ölçüsü) */ 'inline-flex h-[34px] items-center rounded-full border border-ink bg-ink px-[13px] text-sm font-semibold text-white'
                    : 'inline-flex h-[34px] items-center rounded-full border border-[rgba(16,25,23,.14)] bg-white/70 px-[13px] text-sm hover:bg-white'
                }
              >
                {arsivAyiMetni(ay, dil)}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </aside>
  )
}
