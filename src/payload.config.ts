import { postgresAdapter } from '@payloadcms/db-postgres'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { s3Storage } from '@payloadcms/storage-s3'
import { tr } from '@payloadcms/translations/languages/tr'
import path from 'path'
import { buildConfig } from 'payload'
import type { Field } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Announcements } from './collections/Announcements'
import { AuditLogs } from './collections/AuditLogs'
import { BoardMembers } from './collections/BoardMembers'
import { CalendarNotes } from './collections/CalendarNotes'
import { ContactPoints } from './collections/ContactPoints'
import { DailyQuotes } from './collections/DailyQuotes'
import { Lessons } from './collections/Lessons'
import { Madrasas } from './collections/Madrasas'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { PrayerTimes } from './collections/PrayerTimes'
import { PushSubscriptions } from './collections/PushSubscriptions'
import { RegistrationPrograms } from './collections/RegistrationPrograms'
import { SiteChecks } from './collections/SiteChecks'
import { UiTexts } from './collections/UiTexts'
import { Users } from './collections/Users'
import { Works } from './collections/Works'
import { AboutPage } from './globals/AboutPage'
import { AdminSettings } from './globals/AdminSettings'
import { Appearance } from './globals/Appearance'
import { RisalePage } from './globals/RisalePage'
import { SiteSettings } from './globals/SiteSettings'
import { SystemStatus } from './globals/SystemStatus'
import { bildirimGonder } from './jobs/bildirim-gonder'
import { namazVakitleri } from './jobs/namaz-vakitleri'
import { siteDenetimi } from './jobs/site-denetimi'
import { r2Ayari } from './lib/config'
import { ilkGorulmeyiYaz } from './lib/sistem-durumu'
import { aciklama, metinSiniri } from './lib/icerik-sinirlari'
import { onizlemeAdresi } from './lib/onizleme'
import { isKuyruguGecersizKilma } from './payload/is-kuyrugu'
import { acilKaldirUcNoktasi } from './payload/acil-kaldir'
import { varsayilanaDonUcNoktasi } from './payload/varsayilana-don'
import { panelUcNoktalari } from './payload/panel-uc-noktalari'
import { veritabaniModu } from './lib/veritabani'
import { migrations } from './migrations'
import { duzenleyici } from './payload/editor'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const mod = veritabaniModu(process.env.APP_ENV, process.env.PAYLOAD_PUSH === '0')
const r2 = r2Ayari()

// SEO alanları (docs/12 → "SEO alanları (her kayıtta)"): başlık 60/70, açıklama 155/170; sınır tek kaynaktan.
function seoAlanlari({ defaultFields }: { defaultFields: Field[] }): Field[] {
  return defaultFields.map((alan) => {
    if (!('name' in alan)) return alan
    if (alan.name === 'title') {
      return { ...alan, label: 'Sayfa başlığı (arama sonuçları)', minLength: 0, maxLength: metinSiniri('seo.title').enFazla, admin: { ...alan.admin, description: aciklama('seo.title') } } as Field
    }
    if (alan.name === 'description') {
      return { ...alan, label: 'Açıklama (arama sonuçları)', minLength: 0, maxLength: metinSiniri('seo.description').enFazla, admin: { ...alan.admin, description: aciklama('seo.description') } } as Field
    }
    if (alan.name === 'image') {
      return { ...alan, label: 'Paylaşım görseli' } as Field
    }
    return alan
  })
}

export default buildConfig({
  admin: {
    user: Users.slug,
    // Zamanlanmış yayın saati her zaman İstanbul saatiyle girilir (tarayıcının saat dilimine göre yorumlanmaz; docs/12 → "Zamanlanmış yayın").
    timezones: { defaultTimezone: 'Europe/Istanbul', supportedTimezones: [{ label: 'İstanbul (UTC+3)', value: 'Europe/Istanbul' }] },
    importMap: {
      baseDir: path.resolve(dirname),
    },
    // Canlı önizleme (docs/12): site sayfaları taslak kipinde çerçeve içinde açılır ve her otomatik kayıtta yenilenir (`LivePreviewRefresh`).
    livePreview: {
      collections: [
        'announcements',
        'lessons',
        'calendar-notes',
        'madrasas',
        'registration-programs',
        'contact-points',
        'works',
        'daily-quotes',
        'board-members',
        'pages',
        'ui-texts',
      ],
      globals: ['site-settings', 'admin-settings', 'appearance', 'about-page', 'risale-page'],
      breakpoints: [
        { name: 'telefon', label: 'Telefon', width: 390, height: 844 },
        { name: 'tablet', label: 'Tablet', width: 768, height: 1024 },
        { name: 'masaustu', label: 'Masaüstü', width: 1440, height: 900 },
      ],
      // Adres göreli ve veritabanı okumaz: her otomatik kayıtta yeniden hesaplanır (`lib/onizleme.ts`).
      url: ({ data, locale, collectionConfig, globalConfig }) =>
        onizlemeAdresi({ hedef: collectionConfig?.slug ?? globalConfig?.slug, data, dil: locale?.code }),
    },
    meta: {
      titleSuffix: ' · Niyazi Mısri Kültür Vakfı',
      icons: [{ rel: 'icon', type: 'image/svg+xml', url: '/varsayilan/amblem.svg' }],
    },
    components: {
      graphics: {
        Logo: '/panel/bilesenler/Amblem#Logo',
        Icon: '/panel/bilesenler/Amblem#Icon',
      },
      // Site durumu (docs/12 → "Site durumu"): sol menüde bağlantı, panonun başında özet kutusu ve `/admin/site-durumu` ekranı.
      afterNavLinks: ['/panel/bilesenler/SiteDurumuBaglantisi#SiteDurumuBaglantisi'],
      beforeDashboard: ['/panel/bilesenler/SiteStatusSummary#SiteStatusSummary'],
      views: {
        siteDurumu: { Component: '/panel/gorunumler/SiteDurumu#SiteDurumu', path: '/site-durumu' },
      },
    },
  },
  // Menü grupları docs/12 → "Panel düzeni": İçerik · Medreseler ve kayıt · Vakıf · Medya · Site · Sistem (sıra ilk görünüşe göre).
  collections: [
    Announcements,
    Lessons,
    CalendarNotes,
    Pages,
    DailyQuotes,
    Works,
    Madrasas,
    RegistrationPrograms,
    ContactPoints,
    BoardMembers,
    Media,
    UiTexts,
    Users,
    AuditLogs,
    SiteChecks,
    PrayerTimes,
    PushSubscriptions,
  ],
  globals: [SiteSettings, Appearance, AdminSettings, AboutPage, RisalePage, SystemStatus],
  // Uygulama ilk açılışta `system-status.firstSeenAt`'i yazar (yeni kurulumda "iş gecikti" bulgusu ve sağlık yanıtı buna göre; docs/12 → "Gece denetimi").
  onInit: async (payload) => {
    if (process.env.VITEST) return
    await ilkGorulmeyiYaz(payload)
  },
  editor: duzenleyici,
  secret: process.env.PAYLOAD_SECRET || '',
  graphQL: { disable: true },
  // Panel uç noktaları (`/api/panel/*`): yalnızca yönetici ve editör (docs/12 → "Kod yerleşimi").
  endpoints: [...panelUcNoktalari, acilKaldirUcNoktasi, varsayilanaDonUcNoktasi],
  // 10 MB (docs/08 → Medya deposu)
  upload: { limits: { fileSize: 10_000_000 } },
  // docs/07 → İçerik metinleri: Türkçe kaynak, eksik çeviri Türkçeye düşer.
  localization: {
    locales: [
      { code: 'tr', label: 'Türkçe' },
      { code: 'en', label: 'English' },
      { code: 'ar', label: 'العربية', rtl: true },
      { code: 'ku', label: 'Kurdî' },
      { code: 'zza', label: 'Zazakî' },
    ],
    defaultLocale: 'tr',
    fallback: true,
  },
  i18n: {
    supportedLanguages: { tr },
    fallbackLanguage: 'tr',
    // Sürüm ekranı, sunucunun hata iletisini göstermez; tek cümlelik çeviri geri yüklemenin neden reddedilmiş olabileceğini söyler (docs/12 → "Sürümler").
    translations: {
      tr: {
        version: {
          problemRestoringVersion: "Sürüm geri yüklenemedi. Yayımlanmış bir sürümü 'Taslak olarak geri yükle' ile geri getirin; yetkiniz yoksa yöneticiye başvurun.",
        },
      },
    },
  },
  // Arka plan işleri (docs/02): zamanlanmış yayın (`schedulePublish`, taslak ayarından otomatik eklenir), bildirim gönderimi, namaz vakitleri (her gece).
  // `autoRun` dakikada bir döner; testlerde zamanlayıcı kapalıdır (iş elle `payload.jobs.run()` ile çalıştırılır).
  jobs: {
    tasks: [bildirimGonder, namazVakitleri, siteDenetimi],
    autoRun: [{ cron: '* * * * *', queue: 'default' }],
    shouldAutoRun: () => !process.env.VITEST,
    // Zamanlama oluşturulurken engel ve yetki denetimi (`payload/is-kuyrugu.ts`); kanca çalışsın diye iş işlemleri standart API'den geçer (iş sayısı az, maliyet önemsiz).
    runHooks: true,
    jobsCollectionOverrides: isKuyruguGecersizKilma,
  },
  plugins: [
    seoPlugin({
      collections: ['announcements', 'madrasas', 'pages'],
      globals: ['about-page', 'risale-page'],
      uploadsCollection: 'media',
      tabbedUI: false,
      fields: seoAlanlari,
    }),
    // R2 değişkenleri yoksa yerel disk (public/media) kullanılır; yayında R2 zorunludur (docs/09).
    s3Storage({
      enabled: r2 !== null,
      bucket: r2?.bucket ?? 'yerel',
      collections: {
        media: {
          disablePayloadAccessControl: true,
          generateFileURL: ({ filename }) => `${r2?.publicUrl ?? ''}/${filename}`,
        },
      },
      config: {
        endpoint: r2 ? `https://${r2.accountId}.r2.cloudflarestorage.com` : undefined,
        region: 'auto',
        forcePathStyle: true,
        credentials: { accessKeyId: r2?.accessKeyId ?? '', secretAccessKey: r2?.secretAccessKey ?? '' },
      },
    }),
  ],
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI || '',
    },
    push: mod.push,
    prodMigrations: mod.prodMigrations ? migrations : undefined,
  }),
  sharp,
})
