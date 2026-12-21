'use client'

// "Varsayılana dön" (docs/12 → "Geri alma"; yalnızca yönetici): Görünüm ve düzen'in tamamını, yalnızca ana sayfa bölüm sırasını ("Sırayı sıfırla") ya da tek bir arayüz metnini paket
// varsayılanına döndürür. Görünüm TASLAK olarak yazılır (önizleyip yayınlarsınız). `POST /api/panel/varsayilana-don`; yönetici değilse hiçbir şey çizmez, uç nokta ayrıca doğrular.
// Belge ekranına `ui` alanı olarak bağlanır; bölüm sırası düğmesi `admin.custom.hedef = 'appearance.homeSections'` taşır.
import { Button, Modal, toast, useAuth, useDocumentInfo, useModal } from '@payloadcms/ui'
import { useId, useState } from 'react'
import { PANEL_METINLERI } from '../metinler'

type Hedef = 'appearance' | 'appearance.homeSections' | 'ui-texts'
type Ozellikler = { field?: { admin?: { custom?: { hedef?: Hedef } } } }

export function ResetToDefault({ field }: Ozellikler) {
  const { id, globalSlug, collectionSlug } = useDocumentInfo()
  const { user } = useAuth()
  const { openModal, closeModal } = useModal()
  const modalSlug = `varsayilana-don-${useId().replace(/[^\w-]/g, '')}`
  const [calisiyor, setCalisiyor] = useState(false)
  const m = PANEL_METINLERI.varsayilanaDon

  if ((user as { role?: string } | null)?.role !== 'admin') return null
  const ozel = field?.admin?.custom?.hedef
  const hedef: Hedef | null = ozel ?? (globalSlug === 'appearance' ? 'appearance' : collectionSlug === 'ui-texts' && id ? 'ui-texts' : null)
  if (!hedef) return null
  const sira = hedef === 'appearance.homeSections'
  const aciklama = hedef === 'appearance' ? m.aciklamaGorunum : sira ? m.aciklamaSira : m.aciklamaMetin
  const etiket = sira ? m.siraEtiket : m.etiket
  // Aynı sayfada iki düğme olabilir (kenar çubuğu + bölüm sırası): kimlikler hedefe göre ayrılır.
  const kod = hedef.replace(/\W/g, '-')

  async function onayla() {
    setCalisiyor(true)
    try {
      const y = await fetch('/api/panel/varsayilana-don', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(hedef === 'ui-texts' ? { hedef, id } : { hedef }),
      })
      const govde = (await y.json().catch(() => null)) as { mesaj?: string; hata?: string } | null
      if (!y.ok || !govde) {
        toast.error(govde?.hata ?? m.basarisiz)
        return
      }
      toast.success(govde.mesaj ?? '')
      closeModal(modalSlug)
      // Taslak sunucuda yazıldı; form durumu ve önizleme bayat kalmasın diye sayfa yenilenir.
      window.location.reload()
    } catch {
      toast.error(m.basarisiz)
    } finally {
      setCalisiyor(false)
    }
  }

  return (
    <section data-varsayilana-don={hedef} aria-label={etiket} style={{ marginBlockEnd: '1.5rem' }}>
      <Button buttonStyle="secondary" size="medium" id={`varsayilana-don-ac-${kod}`} onClick={() => openModal(modalSlug)}>
        {etiket}
      </Button>
      <Modal slug={modalSlug} className="confirmation-modal" closeOnBlur={false}>
        <div className="confirmation-modal__wrapper" data-varsayilana-don-penceresi>
          <div className="confirmation-modal__content">
            <h1>{etiket}</h1>
            <p>{aciklama}</p>
          </div>
          <div className="confirmation-modal__controls">
            <Button buttonStyle="secondary" size="large" id={`varsayilana-don-vazgec-${kod}`} onClick={() => closeModal(modalSlug)} disabled={calisiyor}>
              {m.vazgec}
            </Button>
            <Button size="large" id={`varsayilana-don-onayla-${kod}`} onClick={() => void onayla()} disabled={calisiyor}>
              {calisiyor ? m.calisiyor : m.onayla}
            </Button>
          </div>
        </div>
      </Modal>
    </section>
  )
}
