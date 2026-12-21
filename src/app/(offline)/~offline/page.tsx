import ar from '@/messages/ar.json'
import en from '@/messages/en.json'
import ku from '@/messages/ku.json'
import tr from '@/messages/tr.json'
import zza from '@/messages/zza.json'
import { OfflineSayfa, type OfflineMetinleri } from './OfflineSayfa'

// Çevrim dışı yedek sayfası `/~offline` (docs/04-sayfalar/08): beş dilin yalnızca üç metni sayfaya gömülür (bütün dil dosyası istemciye gitmez).
// Panel metin değişiklikleri (`ui-texts`) burada geçerli değildir: sayfa veritabanı olmadan derlenir ve çevrim dışı çalışır.
function metin(m: typeof tr): OfflineMetinleri[keyof OfflineMetinleri] {
  return { baslik: m.common.offlineTitle, metin: m.common.offlineText, yeniden: m.actions.retry }
}

const METINLER: OfflineMetinleri = { tr: metin(tr), en: metin(en as typeof tr), ar: metin(ar as typeof tr), ku: metin(ku as typeof tr), zza: metin(zza as typeof tr) }

export default function OfflineSayfasi() {
  return <OfflineSayfa metinler={METINLER} />
}
