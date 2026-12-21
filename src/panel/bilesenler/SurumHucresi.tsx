'use client'

// Değişiklik günlüğü listesinde "Sürüm" hücresi (docs/12 → "Geri alma": her satırdan ilgili sürüme gidilir). Medya, silme ve zamanlama satırlarında sürüm yoktur: tire.
// Çok eski sürümler kayıt başına 50 sınırı nedeniyle silinmiş olabilir; bağlantı o durumda sürüm ekranının "bulunamadı" sayfasına gider.
import { useConfig } from '@payloadcms/ui'
import { PANEL_METINLERI } from '../metinler'

type Ozellikler = { cellData?: unknown; rowData?: Record<string, unknown> }

export function SurumHucresi({ cellData, rowData }: Ozellikler) {
  const { config } = useConfig()
  if (!cellData) return <span>—</span>
  const yonetim = config.routes.admin
  const kayit = String(rowData?.entity ?? '')
  const adres =
    rowData?.entityType === 'global'
      ? `${yonetim}/globals/${kayit}/versions/${String(cellData)}`
      : `${yonetim}/collections/${kayit}/${String(rowData?.docId ?? '')}/versions/${String(cellData)}`
  return <a href={adres}>{PANEL_METINLERI.gunluk.surumuAc}</a>
}
