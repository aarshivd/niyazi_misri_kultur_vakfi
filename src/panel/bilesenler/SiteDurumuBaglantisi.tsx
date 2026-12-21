// Sol menü bağlantısı (`afterNavLinks`; docs/12 → "Ekran"): Site durumu ekranına. Yalnızca yönetici ve editör görür (çevirmen ekranı açamaz). Her sayfada çizildiğinden hesaplama yapmaz.
import Link from 'next/link'
import { PANEL_METINLERI } from '../metinler'

type Ozellikler = { user?: { role?: string } | null }

export function SiteDurumuBaglantisi({ user }: Ozellikler) {
  if (user?.role !== 'admin' && user?.role !== 'editor') return null
  return (
    <div className="nav-group" data-site-durumu-baglantisi style={{ paddingBlock: '0.5rem' }}>
      <Link className="nav__link" href="/admin/site-durumu" id="nav-site-durumu">
        {PANEL_METINLERI.siteDurumu.menu}
      </Link>
    </div>
  )
}
