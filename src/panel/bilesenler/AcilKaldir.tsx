'use client'

// Acil kaldır (docs/12 → "Görsel kuralları"; yalnızca yönetici): medya ekranının kenar çubuğunda. Onay penceresi görseli kullanan bütün kayıtları (yayındaki, bekleyen taslak,
// çöp kutusu) listeler; onaydan sonra `POST /api/panel/acil-kaldir` çalışır ve sonuç (kalan dosya, Cloudflare, durumu yenilenemeyen kayıt) açıkça söylenir.
import { Button, Modal, toast, useAuth, useConfig, useDocumentInfo, useModal } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useId, useState } from 'react'
import type { AcilKaldirSonucu } from '@/payload/acil-kaldir'
import type { KullanimYaniti } from '@/payload/panel-uc-noktalari'
import { PANEL_METINLERI } from '../metinler'

export function AcilKaldir() {
  const { id, initialData } = useDocumentInfo()
  const { user } = useAuth()
  const { config } = useConfig()
  const { openModal, closeModal } = useModal()
  const router = useRouter()
  const modalSlug = `acil-kaldir-${useId().replace(/[^\w-]/g, '')}`
  const [kullanimlar, setKullanimlar] = useState<KullanimYaniti['kullanimlar'] | null>(null)
  const [calisiyor, setCalisiyor] = useState(false)
  // Kullanım listesi alınamadıysa işlem onaylatılmaz (geri alınamaz işlem, kullananları görmeden yapılmaz).
  const [listeHatasi, setListeHatasi] = useState(false)
  const m = PANEL_METINLERI.acilKaldir

  if ((user as { role?: string } | null)?.role !== 'admin' || !id) return null
  const paket = (initialData as { packageDefault?: boolean } | undefined)?.packageDefault === true
  if (paket) return null

  async function ac() {
    setKullanimlar(null)
    setListeHatasi(false)
    openModal(modalSlug)
    const y = await fetch(`/api/panel/kullanim?koleksiyon=media&id=${id}&tum=1`, { credentials: 'include' }).catch(() => null)
    const govde = y?.ok ? ((await y.json().catch(() => null)) as KullanimYaniti | null) : null
    if (!govde) {
      setListeHatasi(true)
      setKullanimlar([])
      return
    }
    setKullanimlar(govde.kullanimlar)
  }

  async function onayla() {
    setCalisiyor(true)
    try {
      const y = await fetch('/api/panel/acil-kaldir', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      const govde = (await y.json().catch(() => null)) as (Partial<AcilKaldirSonucu> & { hata?: string }) | null
      if (!y.ok || !govde) {
        toast.error(govde?.hata ?? m.basarisiz)
        return
      }
      // Uyarılar yönlendirmeden sonra da okunabilsin diye uzun süre kalır.
      const uzun = { duration: 20_000 }
      if (govde.sayfalarYenilendi === false) toast.error(m.yenilemeHatasi, uzun)
      else toast.success(m.tamam, uzun)
      if (govde.cloudflare === 'yapilandirilmadi') toast.info(m.cloudflareElle, uzun)
      if (govde.cloudflare === 'hata') toast.error(m.cloudflareHata, uzun)
      if (govde.kalanDosyalar && govde.kalanDosyalar.length > 0) toast.error(m.dosyaKaldi(govde.kalanDosyalar.join(', ')), uzun)
      if (govde.durumYenilenemeyen && govde.durumYenilenemeyen.length > 0) toast.error(m.durumKaldi(govde.durumYenilenemeyen.join(', ')), uzun)
      closeModal(modalSlug)
      router.push(`${config.routes.admin}/collections/media`)
    } catch {
      toast.error(m.basarisiz)
    } finally {
      setCalisiyor(false)
    }
  }

  return (
    <section data-acil-kaldir aria-label={m.etiket} style={{ marginBlockEnd: '1.5rem' }}>
      <Button buttonStyle="secondary" size="medium" id="acil-kaldir-ac" onClick={() => void ac()}>
        {m.etiket}
      </Button>
      <Modal slug={modalSlug} className="confirmation-modal" closeOnBlur={false}>
        <div className="confirmation-modal__wrapper" data-acil-kaldir-penceresi>
          <div className="confirmation-modal__content">
            <h1>{m.baslik}</h1>
            <p>{m.aciklama}</p>
            {kullanimlar === null ? (
              <p>{PANEL_METINLERI.kullanim.yukleniyor}</p>
            ) : listeHatasi ? (
              <p data-acil-liste-hatasi role="alert">
                {m.listeHatasi}
              </p>
            ) : kullanimlar.length === 0 ? (
              <p data-acil-kullanan-yok>{m.kullananYok}</p>
            ) : (
              <section data-acil-kullananlar>
                <h3>{m.kullananlar(kullanimlar.length)}</h3>
                <ul>
                  {kullanimlar.map((k) => (
                    <li key={k.adres}>
                      {k.tur_etiketi}: {k.baslik}
                      {k.alan ? ` · ${k.alan}` : ''}
                      {k.durum ? ` (${m.durumlar[k.durum]})` : ''}
                    </li>
                  ))}
                </ul>
                {kullanimlar.some((k) => k.durum === 'taslak') ? <p>{m.taslakNotu}</p> : null}
              </section>
            )}
          </div>
          <div className="confirmation-modal__controls">
            <Button buttonStyle="secondary" size="large" id="acil-kaldir-vazgec" onClick={() => closeModal(modalSlug)} disabled={calisiyor}>
              {m.vazgec}
            </Button>
            <Button size="large" id="acil-kaldir-onayla" onClick={() => void onayla()} disabled={calisiyor || kullanimlar === null || listeHatasi}>
              {calisiyor ? m.calisiyor : m.onayla}
            </Button>
          </div>
        </div>
      </Modal>
    </section>
  )
}
