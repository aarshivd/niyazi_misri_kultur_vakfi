// Yerel geliştirme veritabanını sıfırlar: public şemasını silip yeniden kurar. Ardından: pnpm seed
import pg from 'pg'

if (process.env.APP_ENV !== 'development') {
  console.error(`db:sifirla yalnızca APP_ENV=development iken çalışır (şu an: ${process.env.APP_ENV ?? 'tanımsız'}).`)
  process.exit(1)
}

const uri = process.env.DATABASE_URI
if (!uri) {
  console.error('DATABASE_URI tanımlı değil (.env dosyasını kontrol edin).')
  process.exit(1)
}

const client = new pg.Client({ connectionString: uri })
await client.connect()
try {
  const { rows } = await client.query('select current_database() as ad, current_user as kullanici')
  const { ad, kullanici } = rows[0]
  await client.query('DROP SCHEMA public CASCADE')
  await client.query('CREATE SCHEMA public')
  await client.query(`GRANT ALL ON SCHEMA public TO "${kullanici}"`)
  await client.query('GRANT ALL ON SCHEMA public TO public')
  console.log(`"${ad}" veritabanı sıfırlandı. Şemayı pnpm dev kurar; içerik için pnpm seed çalıştırın.`)
} finally {
  await client.end()
}
