import { sql } from '@payloadcms/db-postgres'
import config from '@payload-config'
import { getPayload } from 'payload'

export const dynamic = 'force-dynamic'

const basliklar = { 'Cache-Control': 'no-store' }

export async function GET() {
  try {
    const payload = await getPayload({ config })
    await payload.db.drizzle.execute(sql`select 1`)
    return Response.json({ ok: true }, { headers: basliklar })
  } catch (hata) {
    console.error('saglik: veritabanı denetimi başarısız', hata instanceof Error ? hata.message : hata)
    return Response.json({ ok: false }, { status: 503, headers: basliklar })
  }
}
