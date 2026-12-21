import type tr from '../messages/tr.json'
import type { Dil } from '@/lib/diller'

// Olmayan mesaj anahtarı derleme hatası verir (Messages tipi tr.json'dan gelir).
declare module 'next-intl' {
  interface AppConfig {
    Locale: Dil
    Messages: typeof tr
  }
}
