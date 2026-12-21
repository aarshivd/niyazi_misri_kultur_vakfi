// Test veritabanı yardımcıları: bütünleşik testlerin genel kurulumu (`integration/kurulum.ts`) ve panel test sunucusu
// (`scripts/test-sunucusu.mjs`) aynı korumalı sıfırlamayı kullanır. Node'un yerel TypeScript desteğiyle de yüklenir; bu yüzden
// yol takma adı yok ve içe aktarmalar uzantılıdır.
import pg from 'pg'

// Panel test sunucularının bağlantı noktaları (docs/10 → "Test sunucusu"): 3200 `next dev`, 3201 `next start` (üretim derlemesi).
export const PANEL_TEST_PORTLARI = [3200, 3201] as const

export function testVeritabaniMi(uri: string | undefined): uri is string {
  return typeof uri === 'string' && /_test(\?|$)/.test(uri)
}

export function testVeritabaniUri(env: Readonly<Record<string, string | undefined>> = process.env): string {
  const uri = env.DATABASE_URI_TEST
  if (!uri) throw new Error("DATABASE_URI_TEST tanımlı değil (.env.example'a bakın).")
  if (!testVeritabaniMi(uri)) {
    throw new Error('DATABASE_URI_TEST bir test veritabanına işaret etmeli (adı _test ile bitmeli); geliştirme veritabanı silinmez.')
  }
  return uri
}

// `public` şemasını silip yeniden oluşturur. Yalnızca adı `_test` ile biten veritabanında çalışır.
export async function testVeritabaniniSifirla(uri: string): Promise<void> {
  if (!testVeritabaniMi(uri)) throw new Error('Sıfırlama yalnızca adı _test ile biten veritabanında çalışır.')
  const istemci = new pg.Client({ connectionString: uri })
  await istemci.connect()
  try {
    const { rows } = await istemci.query('select current_user as kullanici')
    const kullanici = (rows[0] as { kullanici: string }).kullanici
    await istemci.query('DROP SCHEMA public CASCADE')
    await istemci.query('CREATE SCHEMA public')
    await istemci.query(`GRANT ALL ON SCHEMA public TO "${kullanici}"`)
    await istemci.query('GRANT ALL ON SCHEMA public TO public')
  } finally {
    await istemci.end()
  }
}

// Bir bağlantı noktasında uygulama sunucusu yanıt veriyor mu? (Panel test sunucusu açıkken test veritabanı sıfırlanmaz.)
export async function sunucuAcikMi(port: number, zamanAsimiMs = 1500): Promise<boolean> {
  try {
    await fetch(`http://127.0.0.1:${port}/api/saglik`, { signal: AbortSignal.timeout(zamanAsimiMs), cache: 'no-store' })
    return true
  } catch {
    return false
  }
}
