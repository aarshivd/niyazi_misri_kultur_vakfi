import type { Metadata } from 'next'
import { hasLocale } from 'next-intl'
import { setRequestLocale } from 'next-intl/server'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { routing } from '@/i18n/routing'
import { appEnv } from '@/lib/config'

// Hata sayfasının (error.tsx) uçtan uca testi için fikstür: yalnızca geliştirme ortamında açılır, aranamaz.
// `hata-fikstur` çerezi varken sayfa hata fırlatır; çerez silinip "Yeniden dene" denince sayfa toparlanır.
export const metadata: Metadata = { title: 'Hata fikstürü', robots: { index: false, follow: false } }

// Çerez okuduğu için önbelleğe alınmaz (ISR sayfasında `cookies()` her istekte hata verirdi ve "toparlanma" denenemezdi).
export const dynamic = 'force-dynamic'

export default async function HataFikstur({ params }: { params: Promise<{ locale: string }> }) {
  if (appEnv() !== 'development') notFound()
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  if ((await cookies()).has('hata-fikstur')) throw new Error('HATA-FIKSTURU-AYRINTISI')
  return (
    <section className="wrap py-40">
      <h1 className="font-serif text-4xl">Hata fikstürü toparlandı</h1>
    </section>
  )
}
