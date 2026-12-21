'use client'

import { useEffect, useRef, type KeyboardEvent, type MouseEvent, type SyntheticEvent } from 'react'

// Yerel `<dialog>` + `showModal()` temeli: arka plan tarayıcıca etkisizleşir (inert), `Esc` `cancel` olayıyla gelir,
// arka plan tıklaması kutunun dışındaki koordinatla yakalanır. Üstüne: kaydırma kilidi, odağın açana dönmesi ve Tab'ı sarmalayan sıkı hapis.
// Menü, ders/medrese paneli ve arama penceresi bunu kullanır.

// Birden çok katman açıksa kilit en dıştaki kapanınca kalkar.
let kilitSayisi = 0

function kaydirmayiKilitle() {
  if (kilitSayisi++ === 0) {
    const kok = document.documentElement
    kok.style.overflow = 'hidden'
    // Kaydırma çubuğu kaybolunca sayfa yana kaymasın.
    kok.style.scrollbarGutter = 'stable'
  }
}

function kaydirmayiAc() {
  kilitSayisi = Math.max(0, kilitSayisi - 1)
  if (kilitSayisi === 0) {
    const kok = document.documentElement
    kok.style.removeProperty('overflow')
    kok.style.removeProperty('scrollbar-gutter')
  }
}

const ODAKLANABILIR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, iframe, [tabindex]:not([tabindex="-1"])'

function odaklanabilirler(kutu: HTMLElement): HTMLElement[] {
  return Array.from(kutu.querySelectorAll<HTMLElement>(ODAKLANABILIR)).filter(
    // `a[href]` seçicisi `tabindex="-1"` bağlantıları da getirir; Tab'a girmeyen öğe ilk/son sayılmaz (arama sonuç seçenekleri gibi).
    (oge) => !oge.hasAttribute('inert') && oge.tabIndex >= 0 && oge.getClientRects().length > 0,
  )
}

export type DialogSecenekleri = {
  acik: boolean
  /** Esc, arka plan veya × ile kapanma isteği; durumu çağıran tutar. */
  onKapat: () => void
  /** Kapanınca odak açan öğeye dönsün mü? Gezinmeyle kapanışta `false` (öntanımlı `true`); kapanış anında okunur. */
  odakGeriVer?: () => boolean
}

export function useDialog({ acik, onKapat, odakGeriVer }: DialogSecenekleri) {
  const ref = useRef<HTMLDialogElement>(null)
  const acan = useRef<HTMLElement | null>(null)
  // En güncel geri çağırmalar efekt bağımlılığına girmesin (açıkken yeniden `showModal` çağrılmaz).
  const odakGeriVerRef = useRef(odakGeriVer)
  useEffect(() => {
    odakGeriVerRef.current = odakGeriVer
  })

  useEffect(() => {
    const kutu = ref.current
    if (!acik || !kutu) return
    acan.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (!kutu.open) kutu.showModal()
    kaydirmayiKilitle()
    return () => {
      kaydirmayiAc()
      if (kutu.open) kutu.close()
      const don = odakGeriVerRef.current ? odakGeriVerRef.current() : true
      if (don) acan.current?.focus()
      acan.current = null
    }
  }, [acik])

  function iptal(olay: SyntheticEvent) {
    // Tarayıcının kendi kapatmasını durdur; durum bizde (kapanış `acik` ile olur).
    olay.preventDefault()
    onKapat()
  }

  function tiklandi(olay: MouseEvent<HTMLDialogElement>) {
    // `::backdrop` tıklaması hedef olarak `<dialog>`ı verir; kutunun içindeki tıklamalardan koordinatla ayrılır.
    if (olay.target !== olay.currentTarget) return
    const k = olay.currentTarget.getBoundingClientRect()
    const disinda = olay.clientX < k.left || olay.clientX > k.right || olay.clientY < k.top || olay.clientY > k.bottom
    if (disinda) onKapat()
  }

  function tusaBasildi(olay: KeyboardEvent<HTMLDialogElement>) {
    if (olay.key !== 'Tab') return
    const ogeler = odaklanabilirler(olay.currentTarget)
    const ilk = ogeler[0]
    const son = ogeler[ogeler.length - 1]
    if (!ilk || !son) {
      olay.preventDefault()
      return
    }
    const etkin = document.activeElement
    if (olay.shiftKey && (etkin === ilk || etkin === olay.currentTarget)) {
      olay.preventDefault()
      son.focus()
    } else if (!olay.shiftKey && etkin === son) {
      olay.preventDefault()
      ilk.focus()
    }
  }

  return {
    ref,
    /** `<dialog>`a yayılır. `role`/`aria-modal` yalnızca açıkken yazılır: kapalı katman `[role="dialog"]` seçicilerine takılmaz. */
    dialogProps: {
      ref,
      onCancel: iptal,
      onClick: tiklandi,
      onKeyDown: tusaBasildi,
      role: acik ? ('dialog' as const) : undefined,
      'aria-modal': acik ? (true as const) : undefined,
    },
  }
}
