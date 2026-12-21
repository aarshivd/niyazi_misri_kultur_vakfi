import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { PageHero } from '@/components/sayfa/PageHero'
import { Button } from '@/components/ui/Button'

export const metadata: Metadata = { robots: { index: false, follow: false } }

// Dil düzeninde 404 (docs/04-sayfalar/08): desenli sayfa başlığı + üç düğme. Üst çubuk ve alt bilgi düzenden gelir; durum kodu 404.
export default async function DilBulunamadi() {
  const [t, tNav] = await Promise.all([getTranslations('common'), getTranslations('nav')])
  // Sayfa başlığı gerekir (WCAG 2.4.2, axe `document-title`). `generateMetadata` burada istek başlığını okuyup statik sayfayı bozduğundan başlık bileşenden verilir (React 19 `<title>`'ı `<head>`'e taşır).
  return (
    <>
      <title>{t('notFoundTitle')}</title>
      <PageHero
        tur="patx"
        title={t('notFoundTitle')}
        lead={t('notFoundText')}
        ekmek={[{ ad: tNav('home'), href: '/' }, { ad: t('notFoundTitle') }]}
      >
        <Button href="/">{tNav('home')}</Button>
        <Button href="/programlar" variant="ghost">
          {tNav('programs')}
        </Button>
        <Button href="/medreseler" variant="ghost">
          {tNav('madrasas')}
        </Button>
      </PageHero>
    </>
  )
}
