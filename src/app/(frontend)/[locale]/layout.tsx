import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import { SerwistProvider } from '@serwist/turbopack/react'
import type { ReactNode } from 'react'
import '../globals.css'
import { Footer } from '@/components/kabuk/Footer'
import { MenuProvider } from '@/components/kabuk/MenuProvider'
import { Masthead } from '@/components/kabuk/Masthead'
import { MobileMenu } from '@/components/kabuk/MobileMenu'
import { ArapcaYaziTipiYukleyici } from '@/components/kabuk/ArapcaYaziTipiYukleyici'
import { TabBar } from '@/components/kabuk/TabBar'
import { hizliEylemler } from '@/components/kabuk/eylemler'
import { routing } from '@/i18n/routing'
import { appEnv, siteUrl, vapidPublicKey, visualTest } from '@/lib/config'
import { yayindakiDiller } from '@/lib/dil-sunucu'
import { yon, type Dil } from '@/lib/diller'
import { SIMGE_ZEMINI } from '@/lib/marka'
import { robotsKurali } from '@/lib/seo'
import { uygulamaSimgesiDosyasi } from '@/lib/queries'
import { bugunVeYarin } from '@/lib/namaz-vakitleri'
import { ayarlariOku, gorunumOku } from '@/lib/duzen-verisi'
import { toPublicAyarlar, toPublicGorunum } from '@/lib/public-dto'
import { taslakKipi } from '@/lib/taslak'
import { LivePreviewRefresh } from '@/components/onizleme/LivePreviewRefresh'
import { ONIZLEME_YENIDEN_AC_BETIGI } from '@/components/onizleme/onizleme-betigi'
import { PreviewBanner } from '@/components/onizleme/PreviewBanner'

// Derleme veritabanına bağlanmaz: sayfalar ilk ziyarette üretilip önbelleğe alınır (ISR).
export function generateStaticParams() {
  return []
}

// Tarayıcı sekmesi ve ana ekran simgeleri (docs/08 → PWA). Adresler uygulama simgesinin sürümünü taşır; okunamazsa paket simgesi (`?v=0`).
// `metadataBase` göreli adresleri mutlaklaştırır; `robots` hazırlık ortamı ve taslak önizlemede indekslemeyi kapatır, sayfalar bunu devralır (`lib/seo.ts`).
export async function generateMetadata(): Promise<Metadata> {
  let surum = '0'
  try {
    surum = (await uygulamaSimgesiDosyasi())?.version ?? '0'
  } catch (hata) {
    console.error(
      '[düzen] uygulama simgesi sürümü okunamadı',
      hata instanceof Error ? hata.name : '',
    )
  }
  const robots = robotsKurali(appEnv(), await taslakKipi())
  // Bozuk `SITE_URL` (örn. şemasız) sayfaları düşürmesin; açılış denetimi (`acilis-denetimi.ts`) zaten staging/production'da açılışı durdurur.
  let metadataBase: URL | null = null
  try {
    metadataBase = new URL(siteUrl())
  } catch {
    console.error('[düzen] SITE_URL geçersiz; metadataBase atlandı')
  }
  return {
    ...(metadataBase ? { metadataBase } : {}),
    ...(robots ? { robots } : {}),
    icons: {
      icon: [{ url: `/simge/32.png?v=${surum}`, sizes: '32x32', type: 'image/png' }],
      apple: [{ url: `/simge/180.png?v=${surum}`, sizes: '180x180', type: 'image/png' }],
    },
  }
}

export const viewport: Viewport = { themeColor: SIMGE_ZEMINI }

// Okuma başarısız olursa kabuk öntanımlılarla yine çizilir (tek bir hata siteyi düşürmesin).
async function guvenli<T>(ad: string, oku: () => Promise<T>, yedek: T): Promise<T> {
  try {
    return await oku()
  } catch (hata) {
    console.error(`[düzen] ${ad} okunamadı`, hata instanceof Error ? hata.message : '')
    return yedek
  }
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const dil: Dil = locale

  // Taslak kipinde (yalnızca panel önizlemesi) taslak veri okunur; görev 18'e kadar her zaman yayındaki hâl.
  const taslak = await taslakKipi()
  const [gorunum, ayarlar, diller, vakitler, eylemMetni, whatsappMetni] = await Promise.all([
    guvenli('Görünüm ve düzen', () => gorunumOku(dil, taslak), toPublicGorunum(null, dil)),
    guvenli('Site ayarları', () => ayarlariOku(dil, taslak), toPublicAyarlar({}, dil, null)),
    yayindakiDiller(),
    bugunVeYarin(),
    getTranslations({ locale, namespace: 'actions' }),
    getTranslations({ locale, namespace: 'whatsapp' }),
  ])
  const gorselTest = visualTest()
  const eylemler = hizliEylemler(ayarlar, {
    call: eylemMetni('call'),
    whatsapp: eylemMetni('whatsapp'),
    map: eylemMetni('openInMaps'),
    genelMesaj: whatsappMetni('general'),
  })
  const t = await getTranslations({ locale, namespace: 'nav' })
  const onizlemeMetni = taslak ? await getTranslations({ locale, namespace: 'preview' }) : null

  return (
    <html
      lang={locale}
      dir={yon(locale)}
      data-tema={gorunum.theme}
      data-ton={gorunum.heroTone}
    >
      <body>
        {/* Taslak kipi kapalıyken: panelin önizleme çerçevesi içindeysek taslak kipini yeniden açar (ziyaretçide hiçbir şey yapmaz). */}
        {!taslak ? <script dangerouslySetInnerHTML={{ __html: ONIZLEME_YENIDEN_AC_BETIGI }} /> : null}
        <NextIntlClientProvider>
          {/* Servis çalışanı (docs/08): çevrim dışı yedek sayfa, önbellek ve bildirim. Geliştirme sunucusunda kayıtlanmaz. `reloadOnOnline` kapalı:
              bağlantı gelince açık sayfa kendiliğinden yenilenmesin (yalnızca çevrim dışı sayfası yeniler). */}
          <SerwistProvider
            swUrl="/serwist/sw.js"
            disable={process.env.NODE_ENV !== 'production'}
            reloadOnOnline={false}
          >
            <MenuProvider>
              {/* Masaüstünde üst kısım mutlak konumlu ve saydam (sayfa başlığının üstünde); telefonda yapışkan 60 px. */}
              <div className="relative overflow-x-clip">
                <a
                  href="#ana-icerik"
                  className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-gold focus:px-5 focus:py-3 focus:font-semibold focus:text-on-gold"
                >
                  {t('skipToContent')}
                </a>
                <Masthead gorunum={gorunum} ayarlar={ayarlar} diller={diller} vakitler={vakitler} />
                <main id="ana-icerik">{children}</main>
                <Footer
                  gorunum={gorunum}
                  ayarlar={ayarlar}
                  diller={diller}
                  eylemler={eylemler}
                  visualTest={gorselTest}
                  vapidKey={vapidPublicKey()}
                />
                {/* Sekme çubuğu kadar boşluk (yalnızca telefon): reference.css .tab-space */}
                <div aria-hidden="true" className="h-[78px] md:hidden" />
              </div>
              <TabBar />
              <ArapcaYaziTipiYukleyici />
              <MobileMenu diller={diller} eylemler={eylemler} visualTest={gorselTest} />
            </MenuProvider>
            {onizlemeMetni ? (
              <>
                <LivePreviewRefresh />
                <PreviewBanner etiket={onizlemeMetni('label')} cik={onizlemeMetni('exit')} />
              </>
            ) : null}
          </SerwistProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
