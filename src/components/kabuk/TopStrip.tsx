import { getLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { now } from '@/lib/now'
import type { PublicAyarlar, PublicVakitGunu } from '@/lib/public-dto'
import { istanbulGunu } from '@/lib/tarih'
import { PrayerStrip } from './PrayerStrip'

type Props = {
  topStrip: PublicAyarlar['topStrip']
  vakitler: readonly PublicVakitGunu[]
}

// Etkin ve bitiş tarihi geçmemiş mi? (docs/04-sayfalar/00 → Üst şerit). Şerit yine de durur; yalnızca sol taraf boşalır.
function duyuruGorunur(s: PublicAyarlar['topStrip']): boolean {
  if (!s.active || !s.text?.text) return false
  if (!s.endDate) return true
  return istanbulGunu(now()) <= s.endDate.slice(0, 10)
}

// reference.css .tb: 44 px, yalnızca ≥701 px. Sol: üst şerit duyurusu; sağ: Malatya + altı vakit.
export async function TopStrip({ topStrip, vakitler }: Props) {
  const locale = await getLocale()
  const goster = duyuruGorunur(topStrip)
  const metin = topStrip.text
  const baglanti = topStrip.linkText?.text && topStrip.link ? topStrip.link : null
  return (
    <div
      data-kabuk="ust-serit"
      className="relative border-b border-white/10 bg-[rgb(var(--overlay-rgb)/.34)] text-[14px] text-white/88 backdrop-blur-[10px] max-md:hidden"
    >
      <div className="wrap flex min-h-11 items-center justify-between gap-6">
        {goster && metin ? (
          <p className="flex min-w-0 items-center gap-3">
            <i className="size-2 flex-none rounded-full bg-gold shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-gold)_22%,transparent)]" />
            <span lang={metin.lang !== locale ? metin.lang : undefined} className="truncate">
              {metin.text}
            </span>
            {baglanti && topStrip.linkText && (
              <TopStripBaglantisi href={baglanti} className="whitespace-nowrap border-b border-gold/70 font-semibold text-white">
                {topStrip.linkText.text}
              </TopStripBaglantisi>
            )}
          </p>
        ) : (
          <span />
        )}
        <PrayerStrip gunler={vakitler} />
      </div>
    </div>
  )
}

function TopStripBaglantisi({ href, className, children }: { href: string; className: string; children: string }) {
  // Dış adres düz bağlantı; sayfa içi adres dil önekiyle.
  return /^https?:\/\//.test(href) ? (
    <a href={href} className={className} target="_blank" rel="noopener nofollow">
      {children}
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  )
}
