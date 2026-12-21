import { getTranslations } from 'next-intl/server'
import { RichText } from '@/components/icerik/RichText'
import { AcKapaDugme, AcKapaKap } from '@/components/ui/AcKapa'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { cn } from '@/lib/cn'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { BOLUM, H2, type RisaleCtx } from './baglam'
import './Risale.css'

// Risale-i Nur · Bediüzzaman (#bediuzzaman, koyu zemin): solda tanıtım, sağda cam kutuda hayat çizelgesi (reference.css .bio, .bio-tl, .vtl).
// Masaüstünde çizelge hep açık; telefonda kapalı gelir, "Hayatından önemli tarihler" düğmesi açar/kapatır (JavaScript yokken açık kalır).
export async function RisaleBediuzzaman({ dil, sayfa }: RisaleCtx) {
  const t = await getTranslations({ locale: dil, namespace: 'risale' })
  const olaylar = sayfa.lifeEvents

  return (
    <section id="bediuzzaman" aria-labelledby="bediuzzaman-baslik" className={cn(BOLUM, 'bg-night text-white')}>
      <div className="wrap grid grid-cols-[minmax(0,1fr)] items-start gap-8 md:gap-[72px] lg:grid-cols-[minmax(0,1fr)_minmax(0,.9fr)]">
        <div className="min-w-0">
          <Eyebrow>{t('authorEyebrow')}</Eyebrow>
          <h2 id="bediuzzaman-baslik" className={H2}>
            {t('authorTitle')}
          </h2>
          <div className="mt-6">
            <RichText metin={sayfa.bio} dil={dil} ton="koyu" baslikKaydir={1} />
          </div>
        </div>

        {olaylar.length > 0 && (
          <AcKapaKap hedefId="hayat-cizelgesi" className="glass-dark min-w-0 px-5 py-4 md:px-8 md:pt-[30px] md:pb-[22px]">
            {/* Telefonda başlığı düğme taşır; düğme JavaScript yokken gizli olduğundan o durumda eyebrow görünür. */}
            <Eyebrow className="max-md:hidden max-md:[@media(scripting:none)]:flex">{t('lifeEyebrow')}</Eyebrow>
            <AcKapaDugme
              kapaliEtiket={t('lifeTitle')}
              className="min-h-10 w-full items-center justify-between gap-3 text-start text-[16px] font-semibold text-white md:hidden!"
              ikonClassName="text-gold"
            />
            <ol id="hayat-cizelgesi" className="risale-vtl risale-kapanir mt-2 md:mt-3.5">
              {olaylar.map((olay, sira) => (
                <li key={sira}>
                  {olay.year && (
                    <b className="block text-[13px] leading-[1.2] font-semibold tracking-[.16em] text-gold">
                      <bdi dir="ltr">{olay.year}</bdi>
                    </b>
                  )}
                  <span
                    {...dilOznitelikleri(olay.text, dil)}
                    className={cn('block text-[15.5px] leading-normal text-white/88 wrap-anywhere md:text-[17px]', olay.year && 'mt-1.5')}
                  >
                    {olay.text.text}
                  </span>
                </li>
              ))}
            </ol>
          </AcKapaKap>
        )}
      </div>
    </section>
  )
}
