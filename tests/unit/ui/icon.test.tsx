import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Icon } from '@/components/ui/Icon'
import { ICON_ADLARI, YONLU_SIMGELER } from '@/components/ui/icon-adlari'

describe('Icon', () => {
  it('icon-adlari.ts, public/icons.svg içindeki simgelerle birebir aynıdır', () => {
    const svg = readFileSync('public/icons.svg', 'utf8')
    const dosyadaki = [...svg.matchAll(/<symbol id="i-([^"]+)"/g)].map((m) => m[1]).sort()
    expect([...ICON_ADLARI].sort()).toEqual(dosyadaki)
  })

  it('süs simgesidir: aria-hidden, odaklanamaz, doğru <use> adresi', () => {
    const html = renderToStaticMarkup(<Icon name="wa" />)
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('focusable="false"')
    expect(html).toContain('href="/icons.svg#i-wa"')
  })

  it('yönlü simgeler RTL’de aynalanır, diğerleri aynalanmaz', () => {
    for (const ad of YONLU_SIMGELER) {
      expect(renderToStaticMarkup(<Icon name={ad} />)).toContain('rtl:-scale-x-100')
    }
    for (const ad of ['clock', 'phone', 'map'] as const) {
      expect(renderToStaticMarkup(<Icon name={ad} />)).not.toContain('rtl:-scale-x-100')
    }
  })
})
