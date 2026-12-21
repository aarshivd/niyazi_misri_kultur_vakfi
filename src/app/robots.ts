import type { MetadataRoute } from 'next'
import { appEnv, siteUrl } from '@/lib/config'
import { robotsDosyasi } from '@/lib/site-haritasi'

// robots.txt (docs/09: hazırlık ortamı her şeyi kapatır). Aynı imaj her ortamda çalıştığı için ortam çalışma anında okunur.
export const dynamic = 'force-dynamic'

export default function robots(): MetadataRoute.Robots {
  return robotsDosyasi(appEnv(), siteUrl())
}
