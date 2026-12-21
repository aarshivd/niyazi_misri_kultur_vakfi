import type { TaskConfig } from 'payload'
import { geceDenetimiCalistir } from '@/lib/site-durumu/denetim'

// Gece denetimi (docs/12 → "Gece denetimi"): veri kontrolleri + sitenin kendi içinden taranması + temizlik. Her gece 00.40'ta Coolify `node scripts/cron.mjs site-denetimi` ile
// `POST /api/cron/site-denetimi` çağrılır; uç nokta işi kuyruğa koyup `202` döner (uzun iş isteği bekletmez), `jobs.autoRun` işi çalıştırır. Çıktı yalnızca sayılardır.
export const siteDenetimi: TaskConfig<{ input: Record<string, never>; output: Record<string, never> }> = {
  slug: 'siteDenetimi',
  label: 'Siteyi denetle (gece denetimi)',
  // Hatada yeniden denenmez: aynı gece iki sonuç satırı yazılmasın (Site durumu "gece-denetimi" ve `is-gecikti` hatayı gösterir).
  retries: 0,
  handler: async ({ req }) => {
    const sonuc = await geceDenetimiCalistir(req.payload)
    req.payload.logger.info(`[site-denetimi] ${sonuc.sonuc}: ${sonuc.hata} hata, ${sonuc.uyari} uyarı, ${sonuc.bilgi} bilgi`)
    return { output: {} }
  },
}
