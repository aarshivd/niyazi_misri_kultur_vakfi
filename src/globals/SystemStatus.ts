import type { GlobalConfig } from 'payload'
import { editorVeyaYoneticiMi } from '@/access/roller'

// docs/06 → `system-status` · Sistem durumu (gizli): uygulamanın ilk açılışı ve zamanlanmış işlerin son çalışması. Taslaksız, sürümsüz ve çevirisizdir.
// Yalnızca uç noktalar ve işler yazar (`overrideAccess`, `context: { disableRevalidate, fromJob }`); panelden kimse yazamaz. Site durumu ekranı ve
// `/api/saglik/denetim` okur. Bilerek `tekilKayit()` fabrikasıyla kurulmaz: sürüm, çeviri durumu ve değişiklik günlüğü kancaları gerekmez.
const isAlanlari = (ad: string, etiket: string) => ({
  name: ad,
  label: etiket,
  type: 'group' as const,
  fields: [
    { name: 'lastRunAt', label: 'Son çalışma', type: 'date' as const, admin: { description: 'İşin en son çalıştığı an.' } },
    { name: 'lastSuccessAt', label: 'Son başarılı çalışma', type: 'date' as const, admin: { description: 'İşin en son başarıyla bittiği an.' } },
    { name: 'ok', label: 'Son çalışma başarılı mı', type: 'checkbox' as const, admin: { description: 'Son çalışmanın hatasız bitip bitmediği.' } },
    { name: 'message', label: 'Kısa mesaj', type: 'text' as const, admin: { description: 'Son çalışmanın kısa özeti (kişisel veri içermez).' } },
  ],
})

export const SystemStatus: GlobalConfig = {
  slug: 'system-status',
  label: 'Sistem durumu',
  access: {
    read: ({ req }) => editorVeyaYoneticiMi(req),
    update: () => false,
  },
  admin: { hidden: true, group: 'Sistem' },
  fields: [
    { name: 'firstSeenAt', label: 'İlk açılış', type: 'date', admin: { description: 'Uygulamanın ilk açıldığı an; yeni kurulumda "iş gecikti" uyarısını bastırır.' } },
    {
      name: 'jobs',
      label: 'Zamanlanmış işler',
      type: 'group',
      fields: [
        isAlanlari('nightlyRefresh', 'Gece yenilemesi'),
        isAlanlari('prayerTimes', 'Namaz vakitleri'),
        isAlanlari('notifications', 'Bildirim gönderimi'),
        isAlanlari('siteCheck', 'Site denetimi'),
      ],
    },
  ],
}
