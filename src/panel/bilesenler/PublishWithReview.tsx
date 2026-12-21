'use client'

// Yayın onayı (docs/12 → "Denetim kutusu, sayaçlar ve yayın onayı"): Payload'ın kendi `PublishButton`'ını SARAR; zamanlanmış yayın ve "yalnızca bu dilde yayınla"
// seçenekleri olduğu gibi çalışır. Payload düğmeye dışarıdan `disabled` vermediği ve tıklama işleyicileri iç kapanımlar olduğu için sarmalayıcı tıklamayı yakalama (capture)
// evresinde dinler (`#action-save`, `#publish-locale`, `#scheduled-publish-save`; çekmece ve açılır menü React ağacında düğmenin altındadır):
//  - Engel varsa (açık dilde veya başka bir dilde) pencere engelleri listeler; "Yine de yayınla" pasiftir. Düğme `aria-disabled` ile pasif görünür ama tıklanınca pencere açılır.
//  - Uyarı varsa ya da başka dillerde bekleyen taslak değişiklik varsa pencere onay ister.
//  - Hiçbiri yoksa doğrudan yayınlar: aynı düğmeye bir kez daha tıklanır (`atlat`), böylece Payload'ın kendi yayın akışı ve ayarlayıcıları çalışır.
// Sunucu aynı denetimi yayında yeniden yapar (pencere atlatılsa bile). Çevirmen yayınlayamaz: düğme çizilmez.
import { Button, Modal, PublishButton, toast, useConfig, useDocumentInfo, useModal } from '@payloadcms/ui'
import { useEffect, useId, useRef, useState } from 'react'
import type { Bulgu } from '@/lib/denetim/tipler'
import { etkiSatirlari, type EtkiSatiri } from '@/lib/etki-etiket'
import type { DilOzeti, YayinOzeti } from '@/payload/panel-uc-noktalari'
import { alanaGit } from '../alana-git'
import { PANEL_METINLERI } from '../metinler'
import { useDenetimGirdisi, useGecikmeliBulgular, useGuncel, yerelDenetle } from '../useDenetim'

type Kapsam = 'tum' | 'dil'
type Karar = {
  tur: 'engel' | 'onay'
  kapsam: Kapsam
  engeller: Bulgu[]
  digerDilEngelleri: DilOzeti[]
  uyarilar: Bulgu[]
  digerDilUyarilari: DilOzeti[]
  bekleyen: string[]
  etki: EtkiSatiri[]
  tetikleyen: HTMLElement
}

const DUGMELER = '#action-save, #publish-locale, #scheduled-publish-save'
const DIL_ADLARI: Record<string, string> = { tr: 'Türkçe', en: 'English', ar: 'العربية', ku: 'Kurdî', zza: 'Zazakî' }

// Zamanlama çekmecesinde "Yayınla" mı "Yayından kaldır" mı seçili? (İlk seçenek yayınla.) Yayından kaldırma zamanlaması denetlenmez.
function zamanlamaYayinMi(): boolean {
  const radyolar = Array.from(document.querySelectorAll<HTMLInputElement>('.schedule-publish__type input[type="radio"]'))
  const secili = radyolar.findIndex((r) => r.checked)
  return secili <= 0
}

export function PublishWithReview(props: Record<string, unknown>) {
  const g = useDenetimGirdisi()
  const { lastUpdateTime } = useDocumentInfo()
  const { config } = useConfig()
  const { openModal, closeModal } = useModal()
  const m = PANEL_METINLERI.yayinOnayi
  const modalSlug = `yayin-onayi-${useId().replace(/[^\w-]/g, '')}`
  const kok = useRef<HTMLDivElement>(null)
  const atlat = useRef(false)
  const guncelGirdi = useGuncel(g)
  const [karar, setKarar] = useState<Karar | null>(null)
  const [hesaplaniyor, setHesaplaniyor] = useState(false)

  // Düğmenin pasif görünümü: açık dilde engel varsa. Tıklama yine de pencereyi açar (docs/12 çelişkisinin çözümü).
  const bulgular = useGecikmeliBulgular(g)
  const engelVar = (bulgular ?? []).some((b) => b.seviye === 'engel')
  useEffect(() => {
    const dugme = kok.current?.querySelector<HTMLElement>('#action-save')
    if (!dugme) return
    if (engelVar) {
      dugme.setAttribute('aria-disabled', 'true')
      dugme.style.opacity = '0.55'
      dugme.title = m.engelIpucu
    } else {
      dugme.removeAttribute('aria-disabled')
      dugme.style.opacity = ''
      dugme.removeAttribute('title')
    }
  })

  async function ilerle(tetikleyen: HTMLElement) {
    // Otomatik kayıt sürerken Payload düğmeyi kilitler; bitene kadar kısa süre beklenir.
    for (let i = 0; i < 20 && (tetikleyen as HTMLButtonElement).disabled; i++) await new Promise((r) => setTimeout(r, 200))
    if ((tetikleyen as HTMLButtonElement).disabled) {
      toast.info(m.otomatikKayit)
      return
    }
    atlat.current = true
    tetikleyen.click()
    // Tıklama bir sonraki turda işlenir; bayrak takılı kalmasın.
    setTimeout(() => {
      atlat.current = false
    }, 0)
  }

  async function kaldirmaZamanlamasiniDenetle(tetikleyen: HTMLElement, koleksiyon: string, kimlik: string) {
    const y = await fetch(`/api/panel/kullanim?koleksiyon=${koleksiyon}&id=${kimlik}`, { credentials: 'include' })
      .then((r) => (r.ok ? (r.json() as Promise<{ kullanimlar: unknown[] }>) : null))
      .catch(() => null)
    if (y && y.kullanimlar.length > 0) {
      toast.error(PANEL_METINLERI.yayindanKaldir.kullaniliyor(y.kullanimlar.length))
      return
    }
    await ilerle(tetikleyen)
  }

  async function degerlendir(tetikleyen: HTMLElement) {
    const girdi = guncelGirdi.current
    const kapsam: Kapsam = tetikleyen.id === 'publish-locale' ? 'dil' : 'tum'
    const zamanlama = tetikleyen.id === 'scheduled-publish-save'
    setHesaplaniyor(true)
    try {
      const yerel = await yerelDenetle(girdi)
      let ozet: YayinOzeti | null = null
      if (!girdi.cevirmen && girdi.kayit && !(girdi.koleksiyon && !girdi.id)) {
        const sorgu = girdi.koleksiyon ? `koleksiyon=${girdi.koleksiyon}&id=${girdi.id}` : `global=${girdi.tekil}`
        ozet = await fetch(`/api/panel/yayin-ozeti?${sorgu}`, { credentials: 'include' })
          .then((y) => (y.ok ? (y.json() as Promise<YayinOzeti>) : null))
          .catch(() => null)
      }
      const diger = kapsam === 'tum' || zamanlama ? (ozet?.diller ?? []).filter((d) => d.dil !== girdi.dil) : []
      const engeller = yerel.filter((b) => b.seviye === 'engel')
      const digerDilEngelleri = diger.filter((d) => d.engel > 0)
      const uyarilar = yerel.filter((b) => b.seviye === 'uyari')
      const digerDilUyarilari = diger.filter((d) => d.engel === 0 && d.uyari > 0)
      const bekleyen = kapsam === 'tum' && !zamanlama ? (ozet?.bekleyen ?? []).filter((d) => d !== girdi.dil) : []
      const etki = ozet ? etkiSatirlari({ yollar: ozet.etki.yollar, tum: ozet.etki.tum }, ozet.bununSayfasi) : []

      if (engeller.length > 0 || digerDilEngelleri.length > 0) {
        if (zamanlama) {
          // Zamanlama çekmecesi hata iletisini göstermez (başarı bildirir); bu yüzden ön denetim burada, Türkçe iletiyle.
          toast.error(m.zamanlamaEngel(engeller[0]?.mesaj ?? digerDilEngelleri[0]?.bulgular.find((b) => b.seviye === 'engel')?.mesaj ?? ''))
          return
        }
        setKarar({ tur: 'engel', kapsam, engeller, digerDilEngelleri, uyarilar, digerDilUyarilari, bekleyen, etki, tetikleyen })
        openModal(modalSlug)
        return
      }
      if (!zamanlama && (uyarilar.length > 0 || digerDilUyarilari.length > 0 || bekleyen.length > 0)) {
        setKarar({ tur: 'onay', kapsam, engeller, digerDilEngelleri, uyarilar, digerDilUyarilari, bekleyen, etki, tetikleyen })
        openModal(modalSlug)
        return
      }
      await ilerle(tetikleyen)
    } finally {
      setHesaplaniyor(false)
    }
  }

  function tikla(e: React.MouseEvent<HTMLDivElement>) {
    const hedef = (e.target as HTMLElement).closest<HTMLElement>(DUGMELER)
    // Zamanlama çekmecesi DOM'da kökün dışına taşınır (portal) ama React ağacında düğmenin altındadır: olay buraya yalnızca bu ağaçtan gelir, `contains` gerekmez.
    if (!hedef) return
    if (atlat.current) {
      atlat.current = false
      return
    }
    // Yayından kaldırma zamanlaması yayın denetimi değil, kullanım denetimi ister: kullanılan kayıt kaldırılamaz (sunucu reddeder ama çekmece hatayı göstermez).
    if (hedef.id === 'scheduled-publish-save' && !zamanlamaYayinMi()) {
      const kayit = guncelGirdi.current
      if (!kayit.kayit || !kayit.koleksiyon || !kayit.id) return
      e.preventDefault()
      e.stopPropagation()
      void kaldirmaZamanlamasiniDenetle(hedef, kayit.koleksiyon, String(kayit.id))
      return
    }
    e.preventDefault()
    e.stopPropagation()
    if (!hesaplaniyor) void degerlendir(hedef)
  }

  const surumAdresi = g.koleksiyon
    ? `${config.routes.admin}/collections/${g.koleksiyon}/${g.id}/versions`
    : `${config.routes.admin}/globals/${g.tekil}/versions`

  if (g.cevirmen) return null

  const kapat = () => {
    closeModal(modalSlug)
    setKarar(null)
  }
  const git = (yol?: string) => {
    kapat()
    if (yol) setTimeout(() => alanaGit(yol), 50)
  }

  const bekleyenAdlari = (karar?.bekleyen ?? []).map((d) => DIL_ADLARI[d] ?? d).join(', ')

  return (
    <div ref={kok} style={{ display: 'contents' }} onClickCapture={tikla} data-lastupdate={lastUpdateTime ?? undefined}>
      <PublishButton {...props} />
      <Modal slug={modalSlug} className="confirmation-modal" closeOnBlur={false}>
        {karar ? (
          <div className="confirmation-modal__wrapper" data-yayin-onayi data-tur={karar.tur}>
            <div className="confirmation-modal__content">
              <h1>{karar.tur === 'engel' ? m.baslikEngel : m.baslikOnay}</h1>
              {karar.tur === 'engel' ? <p>{m.engelAciklama}</p> : null}

              {karar.engeller.length > 0 || karar.digerDilEngelleri.length > 0 ? (
                <section data-engeller>
                  <h3>{m.engeller}</h3>
                  <ul>
                    {karar.engeller.map((b, i) => (
                      <li key={`e-${b.kod}-${i}`}>
                        {b.mesaj} {b.oneri ?? ''}{' '}
                        {b.alan ? (
                          <button type="button" onClick={() => git(b.alan)} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', textDecoration: 'underline', color: 'inherit' }}>
                            {PANEL_METINLERI.denetim.alanaGit}
                          </button>
                        ) : null}
                      </li>
                    ))}
                    {karar.digerDilEngelleri.flatMap((d) =>
                      d.bulgular
                        .filter((b) => b.seviye === 'engel')
                        .map((b, i) => (
                          <li key={`d-${d.dil}-${b.kod}-${i}`}>
                            {b.mesaj} {b.oneri ?? ''}
                          </li>
                        )),
                    )}
                  </ul>
                  {karar.engeller.length === 0 && karar.kapsam === 'tum' ? <p>{m.yalnizBuDilIpucu}</p> : null}
                </section>
              ) : null}

              {karar.uyarilar.length > 0 || karar.digerDilUyarilari.length > 0 ? (
                <section data-uyarilar>
                  <h3>{m.uyarilar}</h3>
                  <ul>
                    {karar.uyarilar.map((b, i) => (
                      <li key={`u-${b.kod}-${i}`}>
                        {b.mesaj} {b.oneri ?? ''}{' '}
                        {b.alan ? (
                          <button type="button" onClick={() => git(b.alan)} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', textDecoration: 'underline', color: 'inherit' }}>
                            {PANEL_METINLERI.denetim.alanaGit}
                          </button>
                        ) : null}
                      </li>
                    ))}
                    {karar.digerDilUyarilari.flatMap((d) =>
                      d.bulgular
                        .filter((b) => b.seviye === 'uyari')
                        .map((b, i) => (
                          <li key={`du-${d.dil}-${b.kod}-${i}`}>
                            {b.mesaj} {b.oneri ?? ''}
                          </li>
                        )),
                    )}
                  </ul>
                </section>
              ) : null}

              {karar.bekleyen.length > 0 ? (
                <p data-bekleyen>
                  {m.bekleyenSatiri(bekleyenAdlari)}{' '}
                  <a href={surumAdresi} target="_blank" rel="noreferrer">
                    {m.surumleriKarsilastir}
                  </a>
                </p>
              ) : null}

              {karar.etki.length > 0 ? (
                <section data-etki>
                  <h3>{m.etkiBaslik}</h3>
                  <p>{karar.etki.map((s) => s.etiket).join(' · ')}</p>
                </section>
              ) : null}
            </div>
            <div className="confirmation-modal__controls">
              <Button buttonStyle="secondary" size="large" id="yayin-duzeltmeye-don" onClick={kapat}>
                {m.duzeltmeyeDon}
              </Button>
              <Button
                size="large"
                id="yayin-yine-de"
                disabled={karar.tur === 'engel'}
                onClick={() => {
                  const tetikleyen = karar.tetikleyen
                  kapat()
                  void ilerle(tetikleyen)
                }}
              >
                {m.yineDeYayinla}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
