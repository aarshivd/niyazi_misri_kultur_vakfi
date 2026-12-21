import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { CeviriNotu } from '@/components/icerik/CeviriNotu'
import ar from '../../../src/messages/ar.json'
import en from '../../../src/messages/en.json'
import tr from '../../../src/messages/tr.json'

// next-intl/server istek bağlamı ister; testte dil dosyalarından okuyan basit bir çeviri işlevi kullanılır.
vi.mock('next-intl/server', () => {
  const mesajlar = async (dil: string) => (await import(`../../../src/messages/${dil}.json`)).default as Record<string, Record<string, string>>
  return {
    getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) => {
      const m = await mesajlar(locale)
      return (anahtar: string) => m[namespace]?.[anahtar] ?? `${namespace}.${anahtar}`
    },
  }
})

describe('CeviriNotu', () => {
  it('"Bu içerik henüz çevrilmedi." notunu seçili dilde çizer', async () => {
    expect(renderToStaticMarkup(await CeviriNotu({ dil: 'tr' }))).toContain(tr.common.untranslated)
    expect(renderToStaticMarkup(await CeviriNotu({ dil: 'en' }))).toContain(en.common.untranslated)
    expect(renderToStaticMarkup(await CeviriNotu({ dil: 'ar' }))).toContain(ar.common.untranslated)
  })

  it('bilgi simgesi süstür; metin yer tutucu anahtar olarak kalmaz', async () => {
    const m = renderToStaticMarkup(await CeviriNotu({ dil: 'tr' }))
    expect(m).toContain('href="/icons.svg#i-info"')
    expect(m).toContain('aria-hidden="true"')
    expect(m).not.toContain('common.untranslated')
    expect(m).not.toMatch(/undefined|null/)
  })

  it('ek sınıf eklenebilir ve yalnızca mantıksal yön sınıfı kullanılır', async () => {
    const m = renderToStaticMarkup(await CeviriNotu({ dil: 'tr', className: 'ek-sinif' }))
    expect(m).toContain('ek-sinif')
    expect(m).not.toMatch(/class="[^"]*\b(ml|mr|pl|pr|left|right)-/)
  })
})
