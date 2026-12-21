import { getTranslations } from 'next-intl/server'
import { sosyalOgeleri } from '@/components/kabuk/sosyal'
import { MalatyaMap } from '@/components/map/MalatyaMap'
import { Button } from '@/components/ui/Button'
import { GlassDark } from '@/components/ui/Glass'
import { Icon } from '@/components/ui/Icon'
import { Optional } from '@/components/ui/Optional'
import { SectionHeader } from '@/components/ui/SectionHeader'
import type { Dil } from '@/lib/diller'
import type { PublicAyarlar } from '@/lib/public-dto'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { IletisimYollari, konumMetni } from './IletisimYollari'

// Kayıt ve İletişim · Genel iletişim (#iletisim, koyu zemin): dört iletişim yolu, mini harita, ziyaret saatleri, kanal ve sosyal bağlantılar
// (reference.css .cways, .cway, .cgrid.dk, .mapmini, .hours, .soc2). Boş alan çizilmez; konum yalnızca ilçe ve mahalle + `/api/harita/<kısa-ad>`.
export async function GenelIletisim({ dil, ayarlar }: { dil: Dil; ayarlar: PublicAyarlar }) {
  const [t, tMed, tFooter, tSub, tAct] = await Promise.all([
    getTranslations({ locale: dil, namespace: 'registration' }),
    getTranslations({ locale: dil, namespace: 'madrasas' }),
    getTranslations({ locale: dil, namespace: 'footer' }),
    getTranslations({ locale: dil, namespace: 'subscribe' }),
    getTranslations({ locale: dil, namespace: 'actions' }),
  ])
  const merkez = ayarlar.headquarters
  const haritaHref = merkez?.hasLocation ? `/api/harita/${encodeURIComponent(merkez.slug)}` : null
  const konum = konumMetni(merkez, (name) => tMed('neighborhood', { name }))

  const sosyal = sosyalOgeleri(ayarlar.social, '', {
    youtube: tFooter('social.youtube'),
    instagram: tFooter('social.instagram'),
    x: tFooter('social.x'),
    facebook: tFooter('social.facebook'),
    whatsappKanali: tSub('channelLabel'),
  })
  const kanal = ayarlar.whatsappChannel.trim()
  const saatler = ayarlar.visitingHours
  const saatKutusu = saatler.length > 0 || kanal !== '' || sosyal.length > 0
  const haritaKutusu = merkez !== null && konum !== ''

  return (
    <section
      id="iletisim"
      aria-labelledby="iletisim-baslik"
      className="relative scroll-mt-[117px] bg-night py-16 text-white md:scroll-mt-[65px] md:py-20"
    >
      <div className="wrap">
        <SectionHeader
          eyebrow={t('generalEyebrow')}
          title={t('generalTitle')}
          intro={t('generalLead')}
          tone="dark"
          titleId="iletisim-baslik"
        />

        <IletisimYollari dil={dil} ayarlar={ayarlar} />

        {/* reference.css .cgrid.dk: her genişlikte iki eşit sütun (telefonda da; tasarımdaki bu dar düzen korunur, yalnızca taşan metin sarılır) */}
        {(haritaKutusu || saatKutusu) && (
          <div className="mt-7 grid grid-cols-2 items-start gap-7">
            {haritaKutusu && merkez && (
              <GlassDark className="min-w-0 p-5">
                {/* .mm: harita aynalanmaz; merkezin ilçesi vurgulu ve noktalı. Yollar odaklanmaz (yalnızca gösterim). */}
                <div className="relative overflow-hidden rounded-2xl bg-night-2">
                  <MalatyaMap
                    secili={merkez.district}
                    noktalar={new Set([merkez.district])}
                    className="mx-auto max-w-[460px]"
                  />
                </div>
                <div className="mt-3.5 flex items-center justify-between gap-3 max-md:flex-wrap">
                  <div className="min-w-0">
                    <b className="block font-serif text-[19px] leading-[1.25] font-semibold text-white wrap-anywhere">
                      {t('hqTitle')}
                    </b>
                    <span className="block text-sm text-white/70 wrap-anywhere">
                      {konum} · {tMed('panel.locationNote')}
                    </span>
                  </div>
                  {haritaHref && (
                    <Button
                      href={haritaHref}
                      target="_blank"
                      rel="nofollow noopener"
                      size="sm"
                      icon="map"
                      className="max-md:h-auto! max-md:min-h-12 max-md:w-full max-md:px-3! max-md:py-2 max-md:text-center max-md:whitespace-normal!"
                    >
                      {tAct('openInMapsTitle')}
                    </Button>
                  )}
                </div>
              </GlassDark>
            )}

            {saatKutusu && (
              <GlassDark className="min-w-0 px-4 py-[22px] md:px-6">
                {saatler.length > 0 && (
                  <>
                    <h3 className="font-serif text-[21px] leading-[1.2] font-semibold text-white">
                      {t('hoursTitle')}
                    </h3>
                    <ul className="mt-3 grid gap-2">
                      {saatler.map((g, i) => (
                        <li
                          key={i}
                          className="flex flex-wrap justify-between gap-x-4 text-[15px] text-white/74"
                        >
                          <span
                            {...dilOznitelikleri(g.label, dil)}
                            className="min-w-0 wrap-anywhere"
                          >
                            {g.label.text}
                          </span>
                          <b
                            {...dilOznitelikleri(g.hours, dil)}
                            className="min-w-0 text-end font-semibold text-white wrap-anywhere"
                          >
                            {g.hours.text}
                          </b>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                <Optional value={kanal}>
                  {(k) => (
                    <Button
                      href={k}
                      target="_blank"
                      rel="noopener noreferrer"
                      icon="wa"
                      className="mt-[18px] h-auto! min-h-[50px] w-full px-4! py-2 text-center whitespace-normal! max-md:gap-1.5 max-md:px-3! max-md:text-[14px]!"
                    >
                      {tSub('channel')}
                    </Button>
                  )}
                </Optional>
                {sosyal.length > 0 && (
                  <div className="mt-3.5 flex flex-wrap gap-2.5">
                    {sosyal.map((s) => (
                      <a
                        key={s.anahtar}
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={s.ad}
                        className="grid size-[46px] place-items-center rounded-full border border-white/18 bg-white/6 text-white hover:bg-white/14"
                      >
                        <Icon name={s.simge} className="size-[19px]" />
                      </a>
                    ))}
                  </div>
                )}
              </GlassDark>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
