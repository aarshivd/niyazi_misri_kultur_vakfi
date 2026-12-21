import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { Icon } from '@/components/ui/Icon'
import { Link } from '@/i18n/navigation'
import type { Dil } from '@/lib/diller'
import { now } from '@/lib/now'
import type { PublicAyarlar, PublicGorunum } from '@/lib/public-dto'
import { telBaglantisi, telefonGoster } from '@/lib/telefon'
import { istanbulGunu } from '@/lib/tarih'
import { whatsappBaglantisi } from '@/lib/whatsapp'
import { EylemOgesi } from './EylemOgesi'
import { FooterLanguages } from './FooterLanguages'
import { Marka } from './Marka'
import { PwaBanner } from './PwaBanner'
import { SubscribeBox } from './SubscribeBox'
import { sosyalOgeleri } from './sosyal'
import type { Eylem } from './eylemler'

type Props = {
  gorunum: PublicGorunum
  ayarlar: PublicAyarlar
  diller: readonly Dil[]
  eylemler: readonly Eylem[]
  visualTest: boolean
  /** VAPID açık anahtarı (`lib/config.ts`; boşsa bildirim düğmesi çizilmez). */
  vapidKey?: string
}

type Satir = PublicGorunum['footerLinks']['about'][number]

const YASAL = [
  { href: '/kvkk', anahtar: 'kvkk' },
  { href: '/cerez-politikasi', anahtar: 'cookies' },
  { href: '/kunye', anahtar: 'imprint' },
] as const

// reference.css .ft: abone kutusu, (telefonda hızlı eylemler + ana ekrana ekleme), marka + tanıtım + sosyal bağlantılar, Vakfımız / Programlar /
// İletişim sütunları (telefonda akordeon), diller, © ve yasal bağlantılar. `id` verilmez (Kayıt ve İletişim'deki #iletisim ile çakışmasın).
export async function Footer({ gorunum, ayarlar, diller, eylemler, visualTest, vapidKey = '' }: Props) {
  const t = await getTranslations()
  const logoUrl = `${gorunum.logo.url}?v=${gorunum.logo.version}`
  const yil = istanbulGunu(now()).slice(0, 4)

  // Bağlantı yazısı: panelde yazılan (bu dilde) → bilinen adres için arayüz metni → Sayfalar kaydının başlığı. Hiçbiri yoksa satır çizilmez.
  const yazi = (satir: Satir): string | null => {
    if (satir.label) return satir.label
    return satir.otomatik?.tur === 'mesaj' ? t(satir.otomatik.anahtar as never) : null
  }
  const sutun = (satirlar: readonly Satir[]) =>
    satirlar.flatMap((s) => {
      const ad = yazi(s)
      return ad ? [{ href: s.href, ad }] : []
    })
  const hakkinda = sutun(gorunum.footerLinks.about)
  const programlar = sutun(gorunum.footerLinks.programs)

  const { phone, whatsapp, email } = ayarlar.contact
  const merkez = ayarlar.headquarters
  const adres1 = merkez?.neighborhood ? t('footer.addressLine1', { neighborhood: merkez.neighborhood }) : null
  const adres2 = merkez?.districtName ? t('footer.addressLine2', { district: merkez.districtName }) : null
  const wa = whatsappBaglantisi(whatsapp, t('whatsapp.general'))
  const sosyal = sosyalOgeleri(ayarlar.social, ayarlar.whatsappChannel, {
    youtube: t('footer.social.youtube'),
    instagram: t('footer.social.instagram'),
    x: t('footer.social.x'),
    facebook: t('footer.social.facebook'),
    whatsappKanali: t('subscribe.channelLabel'),
  })

  const liste = (satirlar: readonly { href: string; ad: string }[]) =>
    // Anahtar sıra numarasını da taşır: panelden aynı adres ve yazıyla iki satır girilebilir (dayanıklılık: React anahtar çakışması).
    satirlar.map((s, i) => (
      <li key={`${i}-${s.href}-${s.ad}`} className="[&+&]:mt-3">
        <Link href={s.href} className="hover:text-white">
          {s.ad}
        </Link>
      </li>
    ))

  // İletişim satırları (masaüstü sütunu ve telefon akordeonu aynı veriden); boş alan çizilmez.
  const iletisim = (adresAyirac: 'br' | 'virgul') => (
    <ul className="grid gap-3">
      {(adres1 || adres2) && (
        <li className="flex items-start gap-3">
          <Icon name="pin" className="mt-[3px] size-[18px] text-gold" />
          <span>
            {adres1}
            {adres1 && adres2 && (adresAyirac === 'br' ? <br /> : ', ')}
            {adres2}
          </span>
        </li>
      )}
      {phone.trim() !== '' && (
        <li className="flex items-start gap-3">
          <Icon name="phone" className="mt-[3px] size-[18px] text-gold" />
          <KosulluBaglanti href={telBaglantisi(phone)}>{telefonGoster(phone) ?? phone}</KosulluBaglanti>
        </li>
      )}
      {email.trim() !== '' && (
        <li className="flex items-start gap-3">
          <Icon name="mail" className="mt-[3px] size-[18px] text-gold" />
          <KosulluBaglanti href={email.includes('@') ? `mailto:${email}` : null}>{email}</KosulluBaglanti>
        </li>
      )}
      {adresAyirac === 'br' && whatsapp.trim() !== '' && (
        <li className="flex items-start gap-3">
          <Icon name="wa" className="mt-[3px] size-[18px] text-gold" />
          <KosulluBaglanti href={wa} disari>
            {t('footer.whatsappLine')}
          </KosulluBaglanti>
        </li>
      )}
    </ul>
  )

  const akordeon = (baslik: string, icerik: ReactNode) => (
    <details className="group border-b border-white/10">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between font-sans text-[13.5px] font-semibold leading-none tracking-[.16em] text-gold [&::-webkit-details-marker]:hidden">
        {baslik}
        <Icon name="down" className="size-[18px] text-white/70 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="pb-[18px]">{icerik}</div>
    </details>
  )

  const baslikSinifi = 'mb-[22px] font-sans text-[13.5px] font-semibold leading-none tracking-[.18em] text-gold'

  return (
    <footer data-kabuk="alt-bilgi" className="relative bg-night-2 pb-6 pt-14 text-[16px] leading-[1.6] text-white/80 md:pt-16">
      <div className="wrap">
        <SubscribeBox kanalUrl={ayarlar.whatsappChannel} visualTest={visualTest} vapidKey={vapidKey} />

        {/* Telefon: hızlı eylemler ve ana ekrana ekleme */}
        {eylemler.length > 0 && (
          <div className="mt-[22px] grid grid-cols-3 gap-2.5 md:hidden">
            {eylemler.map((e) => (
              <EylemOgesi
                key={e.anahtar}
                eylem={e}
                simgeSinifi="size-[22px] text-gold"
                className="flex min-h-[70px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-white/16 bg-white/4 text-[13.5px] font-semibold text-white"
              />
            ))}
          </div>
        )}
        <PwaBanner visualTest={visualTest} />

        <div className="grid grid-cols-1 gap-6 pb-2 pt-9 md:grid-cols-2 md:gap-12 md:border-b md:border-white/10 md:pb-10 md:pt-[52px] lg:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]">
          <div>
            <Marka logoUrl={logoUrl} yaziGoster={gorunum.showBrandText} yer="alt" />
            <p className="mt-[22px] max-w-[380px] leading-[1.65] text-white/72">{t('footer.about')}</p>
            {sosyal.length > 0 && (
              <div className="mt-[26px] flex gap-2.5">
                {sosyal.map((s) => (
                  <a
                    key={s.anahtar}
                    href={s.href}
                    aria-label={s.ad}
                    target="_blank"
                    rel="noopener nofollow"
                    className="grid size-11 place-items-center rounded-full border border-white/20 text-white hover:bg-white/10"
                  >
                    <Icon name={s.simge} className="size-[19px]" />
                  </a>
                ))}
              </div>
            )}
          </div>
          {hakkinda.length > 0 && (
            <nav aria-label={t('footer.colAbout')} className="max-md:hidden">
              <h3 className={baslikSinifi}>{t('footer.colAbout')}</h3>
              <ul>{liste(hakkinda)}</ul>
            </nav>
          )}
          {programlar.length > 0 && (
            <nav aria-label={t('footer.colPrograms')} className="max-md:hidden">
              <h3 className={baslikSinifi}>{t('footer.colPrograms')}</h3>
              <ul>{liste(programlar)}</ul>
            </nav>
          )}
          <div className="max-md:hidden">
            <h3 className={baslikSinifi}>{t('footer.colContact')}</h3>
            {iletisim('br')}
          </div>
        </div>

        {/* Telefon: sütunlar akordeon (masaüstü sütunlarıyla aynı listeler) */}
        <div className="border-t border-white/10 md:hidden">
          {hakkinda.length > 0 && akordeon(t('footer.colAbout'), <ul>{liste(hakkinda)}</ul>)}
          {programlar.length > 0 && akordeon(t('footer.colPrograms'), <ul>{liste(programlar)}</ul>)}
          {akordeon(t('footer.colContact'), iletisim('virgul'))}
        </div>

        <div className="flex flex-col flex-wrap justify-between gap-x-7 gap-y-3.5 pt-[22px] text-[14px] text-white/64 md:flex-row md:pt-7">
          <span>{t('footer.copyright', { year: yil })}</span>
          <FooterLanguages diller={diller} />
          <nav aria-label={t('footer.legal')} className="flex flex-wrap gap-x-6 gap-y-2.5">
            {YASAL.map((y) => (
              <Link key={y.href} href={y.href} className="hover:text-white">
                {t(`footer.${y.anahtar}`)}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  )
}

// Geçerli bağlantısı varsa `<a>`, yoksa (ör. doldurulmamış numara) aynı görünümde düz metin.
function KosulluBaglanti({ href, disari, children }: { href: string | null; disari?: boolean; children: ReactNode }) {
  if (!href) return <span>{children}</span>
  return (
    <a href={href} className="hover:text-white" {...(disari ? { target: '_blank', rel: 'nofollow noopener' } : {})}>
      {children}
    </a>
  )
}
