'use client'

// Yayından kaldır (docs/12 → "Kullanılan kayıt korunur"): Payload'ın kendi `UnpublishButton`'ını SARAR.
//  - Kayıt başka yayındaki kayıtlarca kullanılıyorsa seçenek pasiftir ve nedeni yazılır (sunucu da reddeder).
//  - Kullanılmıyorsa tıklama yakalanır; pencere kaydın hangi sayfalardan kalkacağını söyler, onaydan sonra Payload'ın kendi onayı açılır (aynı düğmeye bir kez daha tıklanır).
import { Button, Modal, PopupList, UnpublishButton, useAuth, useDocumentInfo, useModal } from '@payloadcms/ui'
import { useEffect, useId, useRef, useState } from 'react'
import { etkiSatirlari } from '@/lib/etki-etiket'
import type { KullanimYaniti, YayinOzeti } from '@/payload/panel-uc-noktalari'
import { PANEL_METINLERI } from '../metinler'

export function UnpublishWithReview(props: Record<string, unknown>) {
  const { collectionSlug, id, hasPublishedDoc, lastUpdateTime } = useDocumentInfo()
  const { user } = useAuth()
  const { openModal, closeModal } = useModal()
  const modalSlug = `yayindan-kaldir-${useId().replace(/[^\w-]/g, '')}`
  const m = PANEL_METINLERI.yayindanKaldir
  const kok = useRef<HTMLDivElement>(null)
  const atlat = useRef(false)
  const cevirmen = (user as { role?: string } | null)?.role === 'translator'
  const [kullanim, setKullanim] = useState<KullanimYaniti | null>(null)
  const [ozet, setOzet] = useState<YayinOzeti | null>(null)

  useEffect(() => {
    if (cevirmen || !collectionSlug || !id || !hasPublishedDoc) return
    let iptal = false
    void Promise.all([
      fetch(`/api/panel/kullanim?koleksiyon=${collectionSlug}&id=${id}`, { credentials: 'include' }).then((y) => (y.ok ? (y.json() as Promise<KullanimYaniti>) : null)),
      fetch(`/api/panel/yayin-ozeti?koleksiyon=${collectionSlug}&id=${id}&yalnizEtki=1`, { credentials: 'include' }).then((y) => (y.ok ? (y.json() as Promise<YayinOzeti>) : null)),
    ])
      .then(([k, o]) => {
        if (iptal) return
        setKullanim(k)
        setOzet(o)
      })
      .catch(() => undefined)
    return () => {
      iptal = true
    }
  }, [cevirmen, collectionSlug, id, hasPublishedDoc, lastUpdateTime])

  if (cevirmen || !hasPublishedDoc) return <UnpublishButton {...props} />

  if (kullanim && kullanim.gorunur && kullanim.kullanimlar.length > 0) {
    return (
      <div data-yayindan-kaldirilamaz style={{ display: 'contents' }}>
        <PopupList.Button id="action-unpublish" disabled>
          {m.etiket}
        </PopupList.Button>
        <div style={{ padding: '0.25rem 1rem 0.5rem', fontSize: '0.85rem', opacity: 0.8, maxInlineSize: '22rem' }}>{m.kullaniliyor(kullanim.kullanimlar.length)}</div>
      </div>
    )
  }

  const sayfalar = ozet ? etkiSatirlari({ yollar: ozet.etki.yollar, tum: ozet.etki.tum }, ozet.bununSayfasi).map((s) => s.etiket) : []

  function tikla(e: React.MouseEvent<HTMLDivElement>) {
    const hedef = (e.target as HTMLElement).closest<HTMLElement>('#action-unpublish')
    if (!hedef || !kok.current?.contains(hedef)) return
    if (atlat.current) {
      atlat.current = false
      return
    }
    e.preventDefault()
    e.stopPropagation()
    openModal(modalSlug)
  }

  return (
    <div ref={kok} style={{ display: 'contents' }} onClickCapture={tikla}>
      <UnpublishButton {...props} />
      <Modal slug={modalSlug} className="confirmation-modal" closeOnBlur={false}>
        <div className="confirmation-modal__wrapper" data-yayindan-kaldir-penceresi>
          <div className="confirmation-modal__content">
            <h1>{m.baslik}</h1>
            <p>{sayfalar.length > 0 ? m.sayfalardanKalkacak(sayfalar.join(' · ')) : m.genel}</p>
          </div>
          <div className="confirmation-modal__controls">
            <Button buttonStyle="secondary" size="large" onClick={() => closeModal(modalSlug)}>
              {m.vazgec}
            </Button>
            <Button
              size="large"
              id="yayindan-kaldir-devam"
              onClick={() => {
                closeModal(modalSlug)
                // Payload'ın kendi onay penceresi açılır.
                atlat.current = true
                kok.current?.querySelector<HTMLElement>('#action-unpublish')?.click()
                setTimeout(() => {
                  atlat.current = false
                }, 0)
              }}
            >
              {m.devam}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
