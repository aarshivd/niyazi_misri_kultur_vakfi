// Pano özeti (`beforeDashboard`; docs/12 → "Ekran"): "Site durumu: 1 hata, 4 uyarı · Gece denetimi bugün 00.40'ta temiz" + en önemli üç bulgu + hızlı işlemler.
// Sunucu bileşeni; Site durumu ekranıyla aynı 60 sn önbelleği paylaşır. Yalnızca yönetici ve editör görür; hesaplama hata verirse pano bozulmaz (hiçbir şey çizilmez).
import Link from 'next/link'
import { siteDurumu } from '@/lib/site-durumu/hesapla'
import { now } from '@/lib/now'
import { istanbulGunu } from '@/lib/tarih'
import { PANEL_METINLERI } from '../metinler'
import { ozetMetni } from '../gorunumler/SiteDurumu'

type Ozellikler = { payload: import('payload').Payload; user?: { role?: string } | null }

const saatMetni = (zaman: string): string => new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }).format(new Date(zaman))

export async function SiteStatusSummary({ payload, user }: Ozellikler) {
  const rol = user?.role
  if (rol !== 'admin' && rol !== 'editor') return null
  const m = PANEL_METINLERI.siteDurumu
  const simdi = now()
  let sonuc
  try {
    sonuc = await siteDurumu(payload, simdi)
  } catch (hata) {
    console.error('[site-durumu] pano özeti hesaplanamadı', hata instanceof Error ? hata.message : '')
    return null
  }
  const { ozet, bulgular, veri } = sonuc
  const enOnemli = bulgular.filter((b) => b.kimlik !== 'zamanli-yayin').slice(0, 3)
  const gece = veri.sonDenetim
  const geceMetni = gece
    ? `${istanbulGunu(new Date(gece.bitis ?? gece.baslangic ?? simdi.toISOString())) === istanbulGunu(simdi) ? 'bugün' : istanbulGunu(new Date(gece.bitis ?? gece.baslangic ?? simdi.toISOString()))} ${saatMetni(gece.bitis ?? gece.baslangic ?? simdi.toISOString())}'te ${m.geceSonuclari[gece.sonuc]}`
    : 'henüz çalışmadı'
  const ozetYazisi = ozet.error + ozet.warning + ozet.info === 0 ? m.panoTemiz : m.panoOzet(ozetMetni(ozet))

  return (
    <section data-site-durumu-ozeti aria-label={m.panoBaslik} style={{ marginBlockEnd: '1.5rem', padding: '1rem', border: '1px solid var(--theme-elevation-150)', borderRadius: 'var(--style-radius-m, 6px)' }}>
      <p style={{ marginBlock: 0, fontWeight: 600 }}>
        <Link href="/admin/site-durumu" data-ozet-baglanti>
          {ozetYazisi}
        </Link>{' '}
        · {m.panoGece(geceMetni)}
      </p>
      {enOnemli.length > 0 ? (
        <div style={{ marginBlockStart: '0.75rem' }}>
          <strong>{m.panoEnOnemli}</strong>
          <ul data-en-onemli style={{ margin: '0.25rem 0 0', paddingInlineStart: '1.25rem' }}>
            {enOnemli.map((b, i) => (
              <li key={`${b.kimlik}-${i}`} data-seviye={b.seviye}>
                {b.mesaj}{' '}
                {b.duzelt && !(b.yalnizYonetici && rol !== 'admin') ? (
                  <Link href={b.duzelt} data-duzelt>
                    {m.duzelt}
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div style={{ marginBlockStart: '0.75rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }} data-hizli-islemler aria-label={m.panoHizli}>
        <Link className="btn btn--style-secondary btn--size-small" href="/admin/collections/announcements/create">
          {m.hizliYeniDuyuru}
        </Link>
        <Link className="btn btn--style-secondary btn--size-small" href="/admin/collections/lessons">
          {m.hizliDersler}
        </Link>
        <Link className="btn btn--style-secondary btn--size-small" href="/admin/globals/site-settings?alan=topStrip">
          {m.hizliUstSerit}
        </Link>
        <Link className="btn btn--style-secondary btn--size-small" href="/admin/site-durumu">
          {m.hizliSiteDurumu}
        </Link>
      </div>
    </section>
  )
}
