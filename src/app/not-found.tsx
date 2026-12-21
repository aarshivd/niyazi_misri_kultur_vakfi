import { createTranslator } from 'next-intl'
import Link from 'next/link'
import '@/app/(frontend)/globals.css'
import trMesajlari from '@/messages/tr.json'

// Proxy dışında kalan nadir durumlar için kök 404: kendi <html lang="tr">'sini çizer, metinler tr.json'dan gelir.
export default function KokBulunamadi() {
  const t = createTranslator({ locale: 'tr', messages: trMesajlari, namespace: 'common' })
  return (
    <html lang="tr" dir="ltr" data-tema="zumrut" data-ton="gunbatimi">
      <body>
        <main className="wrap flex min-h-[60vh] flex-col items-start justify-center gap-4 py-16">
          <h1 className="font-serif text-3xl font-semibold">{t('notFoundTitle')}</h1>
          <p>{t('notFoundText')}</p>
          <Link href="/tr" className="underline">
            {createTranslator({ locale: 'tr', messages: trMesajlari, namespace: 'nav' })('home')}
          </Link>
        </main>
      </body>
    </html>
  )
}
