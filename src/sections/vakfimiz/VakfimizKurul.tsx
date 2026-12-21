import { getTranslations } from 'next-intl/server'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Photo } from '@/components/ui/Photo'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { cn } from '@/lib/cn'
import type { Dil } from '@/lib/diller'
import type { PublicGorunum, PublicUye } from '@/lib/public-dto'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { BOLUM } from './baglam'

type Props = { dil: Dil; uyeler: PublicUye[]; bant: PublicGorunum['pageImages']['bandImage'] }

// reference.css .avatar: fotoğrafsız üyede altın çerçeveli daire içinde kullanıcı simgesi (34 px her genişlikte; rengi `.member span` kuralından soluk beyaz).
const AVATAR = 'mb-2.5 size-[68px] flex-none rounded-full border border-gold/45 md:size-[88px]'

// Vakfımız · Yönetim Kurulu (#yonetim, koyu zemin) + katılım çağrısı (reference.css .board, .member, .cta-x).
export async function VakfimizKurul({ dil, uyeler, bant }: Props) {
  const t = await getTranslations({ locale: dil, namespace: 'about' })

  return (
    <section id="yonetim" aria-labelledby="yonetim-baslik" className={cn(BOLUM, 'bg-night text-white')}>
      <div className="wrap">
        <SectionHeader eyebrow={t('boardEyebrow')} title={t('boardTitle')} intro={t('boardLead')} tone="dark" titleId="yonetim-baslik" />

        {uyeler.length > 0 && (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-5">
            {uyeler.map((u, sira) => (
              <article
                key={sira}
                className="glass-dark flex min-w-0 flex-col items-center gap-1.5 px-3 pt-5 pb-[18px] text-center md:px-5 md:pt-7 md:pb-6"
              >
                {u.photo ? (
                  <Photo src={u.photo.url} alt={u.photo.alt} focalX={u.photo.focalX} blur={u.photo.blurDataURL} focalY={u.photo.focalY} sizes="88px" className={AVATAR} />
                ) : (
                  <span
                    className={cn(
                      AVATAR,
                      'grid place-items-center text-white/72 [background:radial-gradient(circle_at_30%_25%,color-mix(in_srgb,var(--color-gold)_30%,transparent),rgba(255,255,255,.04))]',
                    )}
                  >
                    <Icon name="user" className="size-[34px] stroke-[1.3]" />
                  </span>
                )}
                <b className="max-w-full font-serif text-[17px] leading-[1.25] font-semibold text-white wrap-anywhere md:text-[20px]">{u.name}</b>
                {u.role && (
                  <span {...dilOznitelikleri(u.role, dil)} className="max-w-full text-[13px] text-white/72 wrap-anywhere md:text-[14.5px]">
                    {u.role.text}
                  </span>
                )}
              </article>
            ))}
          </div>
        )}

        {/* reference.css .cta-x: görsel + soldan koyu örtü (Arapçada sağdan; telefonda yukarıdan aşağı) */}
        <div className="relative mt-14 flex items-center overflow-hidden rounded-[26px] text-white shadow-[0_30px_70px_rgba(0,0,0,.3)] md:min-h-[220px]">
          <div aria-hidden="true" className="absolute inset-0">
            <Photo
              src={bant.image.url}
              alt=""
              focalX={bant.image.focalX} blur={bant.image.blurDataURL}
              focalY={bant.image.focalY}
              tasarimKonumu={bant.position === 'tasarim' ? { masaustu: '100% 60%', telefon: '70% 50%' } : undefined}
              sizes="(min-width: 1441px) 1320px, 100vw"
              className="size-full"
            />
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,9,9,.55)_0%,rgba(7,9,9,.92)_70%)] md:bg-[linear-gradient(90deg,rgba(7,9,9,.92)_0%,rgba(7,9,9,.7)_40%,rgba(7,9,9,.1)_72%,rgba(7,9,9,0)_100%)] md:rtl:bg-[linear-gradient(270deg,rgba(7,9,9,.92)_0%,rgba(7,9,9,.7)_40%,rgba(7,9,9,.1)_72%,rgba(7,9,9,0)_100%)]"
          />
          <div className="relative max-w-[720px] px-5 py-[26px] md:px-12 md:py-10">
            <h3 className="font-serif text-[26px] leading-[1.15] font-semibold text-balance wrap-anywhere md:text-[36px]">{t('ctaTitle')}</h3>
            <p className="mt-2.5 text-[17px] text-pretty text-white/84 wrap-anywhere">{t('ctaText')}</p>
            <div className="mt-6 flex flex-wrap gap-3.5">
              <Button href="/programlar" iconEnd="arrow" className="max-md:h-[52px] max-md:flex-[1_1_100%]">
                {t('ctaPrograms')}
              </Button>
              <Button href="/kayit-ve-iletisim#iletisim" variant="ghost" className="max-md:h-[52px] max-md:flex-[1_1_100%]">
                {t('ctaContact')}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
