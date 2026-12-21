// Dil bilgisi taşıyan metin parçalarını " · " ile birleştirir: Türkçeye düşen parça `lang="tr"` (Arapça sayfada ayrıca `dir="ltr"`) ile sarılır,
// böylece karışık yönlü satırda sıra bozulmaz (docs/07). Sunucu ve istemci bileşenlerinden kullanılabilir.
import { Fragment } from 'react'
import type { Dil } from '@/lib/diller'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import type { YerelParca } from './program-verisi'

export function YerelParcalar({
  parcalar,
  dil,
  ayrac = ' · ',
}: {
  parcalar: readonly YerelParca[]
  dil: Dil
  ayrac?: string
}) {
  return (
    <>
      {parcalar.map((p, i) => (
        <Fragment key={i}>
          {i > 0 && ayrac}
          {p.lang && p.lang !== dil ? (
            <span {...dilOznitelikleri({ lang: p.lang as Dil }, dil)}>{p.text}</span>
          ) : (
            p.text
          )}
        </Fragment>
      ))}
    </>
  )
}
