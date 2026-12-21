// Ana sayfa "Son Duyurular" cam kartı (reference.css .nlist): başlık + "Tümü →", son 4 yayımlanmış duyuru satırı (tarih rozeti, kategori, başlık).
// Sunucu bileşeni; satır sayısı sabit, başlık 2 satırda kesilir, boş alan çizilmez.
import { getTranslations } from 'next-intl/server'
import { CategoryLabel, DUYURU_KATEGORILERI, type DuyuruKategorisi } from '@/components/ui/CategoryLabel'
import { DateBadge } from '@/components/ui/DateBadge'
import { Glass } from '@/components/ui/Glass'
import { Icon } from '@/components/ui/Icon'
import { Link } from '@/i18n/navigation'
import type { Dil } from '@/lib/diller'
import { tarihParcalari } from '@/lib/intl'
import type { PublicDuyuru } from '@/lib/public-dto'
import { istanbulGunu } from '@/lib/tarih'
import { dilOzellikleri } from './kayit-yardimcilari'

const SATIR_SAYISI = 4

function kategoriMi(deger: string): deger is DuyuruKategorisi {
  return (DUYURU_KATEGORILERI as readonly string[]).includes(deger)
}

export async function SonDuyurular({ duyurular, dil }: { duyurular: readonly PublicDuyuru[]; dil: Dil }) {
  const t = await getTranslations('home.registration')
  const tKategori = await getTranslations('categories')
  const tEylem = await getTranslations('actions')
  const satirlar = duyurular.slice(0, SATIR_SAYISI)

  return (
    <Glass as="aside" aria-label={t('latestLabel')} className="flex min-w-0 flex-col px-[18px] pt-5 pb-2 md:px-7 md:pt-7 md:pb-[18px]">
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <h3 className="min-w-0 font-serif text-[23px] leading-[1.2] font-semibold wrap-anywhere md:text-[26px]">
          {t('latest')}
        </h3>
        <Link
          href="/duyurular"
          className="inline-flex min-h-11 flex-none items-center gap-2.5 border-b border-current py-2 text-base font-semibold whitespace-nowrap"
        >
          {tEylem('all')}
          <Icon name="arrow" className="size-[18px]" />
        </Link>
      </div>

      {satirlar.length > 0 && (
        <ul>
          {satirlar.map((d) => {
            const yayin = d.publishedAt ? new Date(d.publishedAt) : null
            const gecerli = yayin && !Number.isNaN(yayin.getTime()) ? yayin : null
            const parca = gecerli ? tarihParcalari(gecerli, dil) : null
            return (
              <li key={d.slug} className="border-t border-[rgba(16,25,23,.08)] first:border-t-0">
                <Link
                  href={`/duyurular/${d.slug}`}
                  className="flex items-center gap-4 py-4 transition-transform duration-200 hover:translate-x-[3px] motion-reduce:transition-none motion-reduce:hover:transform-none rtl:hover:-translate-x-[3px]"
                >
                  {gecerli && parca && (
                    <DateBadge gun={parca.gun} ay={parca.ay} dateTime={istanbulGunu(gecerli)} className="overflow-hidden" />
                  )}
                  <div className="min-w-0">
                    {kategoriMi(d.category) && (
                      <CategoryLabel variant="cat">{tKategori(d.category)}</CategoryLabel>
                    )}
                    <h4
                      {...dilOzellikleri(d.title, dil)}
                      className="mt-1 line-clamp-2 font-sans text-[16.5px] leading-[1.4] font-semibold text-ink wrap-anywhere"
                    >
                      {d.title.text}
                    </h4>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Glass>
  )
}
