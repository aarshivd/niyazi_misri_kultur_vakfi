import type { IconAdi } from '@/components/ui/icon-adlari'

// Üst menü, telefon menüsü ızgarası ve etkin sayfa hesabı tek listeden (docs/04-sayfalar/00). Adresler dil öneksizdir.
export type MenuOgesi = {
  href: string
  /** `nav.*` ve `menu.items.*` anahtarı. */
  anahtar: 'home' | 'about' | 'risale' | 'programs' | 'madrasas' | 'announcements' | 'registration'
  simge: IconAdi
}

export const MENU_OGELERI: readonly MenuOgesi[] = [
  { href: '/', anahtar: 'home', simge: 'home' },
  { href: '/vakfimiz', anahtar: 'about', simge: 'star' },
  { href: '/risale-i-nur', anahtar: 'risale', simge: 'book' },
  { href: '/programlar', anahtar: 'programs', simge: 'cal' },
  { href: '/medreseler', anahtar: 'madrasas', simge: 'mosque' },
  { href: '/duyurular', anahtar: 'announcements', simge: 'news' },
  { href: '/kayit-ve-iletisim', anahtar: 'registration', simge: 'edit' },
]

/** Bulunulan sayfa bu adrese ait mi? Alt adresler de sayılır (duyuru ayrıntısında "Duyurular" etkin). */
export function etkinMi(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

export const KAYIT_ADRESI = '/kayit-ve-iletisim#kayit'
