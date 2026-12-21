/**
 * Veritabanı adaptörünün ortama bağlı ayarı (docs/02 → "Payload yapılandırması").
 * push yalnızca geliştirmede; prodMigrations yalnızca deneme ve üretimde. Push'lu veritabanında `migrate`
 * terminal yoksa süreci sessizce kapatır, bu yüzden ikisi hiçbir zaman birlikte açılmaz.
 */
export type VeritabaniModu = {
  push: boolean
  prodMigrations: boolean
}

// `pushKapali` (PAYLOAD_PUSH=0): şema başka bir süreçte kurulmuşsa (bütünleşik testler: genel kurulum şemayı kurar, test dosyaları
// yeniden karşılaştırma yapmaz) şema eşitlemesi atlanır. Yalnızca geliştirme/test içindir.
export function veritabaniModu(appEnv: string | undefined, pushKapali = false): VeritabaniModu {
  return {
    push: appEnv === 'development' && !pushKapali,
    prodMigrations: appEnv === 'staging' || appEnv === 'production',
  }
}
