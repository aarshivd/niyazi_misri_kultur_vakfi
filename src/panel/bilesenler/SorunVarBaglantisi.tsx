'use client'

// Liste görünümünün başındaki "Sorun var" süzgeci (docs/12 → "Panel düzeni"): denetim durumu uyarı veya engel olan kayıtları gösterir. Süzgeç Payload'ın
// kendi `where` sorgusudur; liste, süzgeç çubuğunu adresten doldurur. Yalnızca Payload'ın arayüz parçaları kullanılır.
import { Pill, useListQuery } from '@payloadcms/ui'
import { usePathname, useRouter } from 'next/navigation'
import { PANEL_METINLERI } from '../metinler'

export function SorunVarBaglantisi() {
  const pathname = usePathname()
  const router = useRouter()
  const { query } = useListQuery()
  const m = PANEL_METINLERI.liste
  const where = JSON.stringify(query?.where ?? {})
  const etkin = where.includes('"reviewStatus"')

  const git = (sorunlu: boolean) => {
    const parametreler = new URLSearchParams()
    if (sorunlu) {
      parametreler.set('where[reviewStatus][in][0]', 'uyari')
      parametreler.set('where[reviewStatus][in][1]', 'engel')
    }
    router.push(`${pathname}${parametreler.size > 0 ? `?${parametreler.toString()}` : ''}`)
  }

  return (
    <div data-sorun-var style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBlockEnd: '1rem' }}>
      <Pill pillStyle={etkin ? 'always-white' : 'light'} onClick={() => git(!etkin)} aria-checked={etkin} aria-label={etkin ? m.sorunVarTemizle : m.sorunVar}>
        {etkin ? m.sorunVarTemizle : m.sorunVar}
      </Pill>
      <span style={{ opacity: 0.7 }}>{m.sorunVarAciklama}</span>
    </div>
  )
}
