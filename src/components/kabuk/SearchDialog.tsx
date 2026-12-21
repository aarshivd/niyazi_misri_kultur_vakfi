'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useId, useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import { CategoryLabel } from '@/components/ui/CategoryLabel'
import { Dialog } from '@/components/ui/Dialog'
import { Icon } from '@/components/ui/Icon'
import { IconButton } from '@/components/ui/IconButton'
import type { Dil } from '@/lib/dil-kodlari'
import { Link } from '@/i18n/navigation'
import { ARAMA_EN_FAZLA, aramaMetni, aramaYeterliMi } from '@/lib/normalize'
import { dilOzellikleri } from '@/sections/home/kayit-yardimcilari'

// Arama penceresi (docs/04-sayfalar/00 → "Arama penceresi"). Tasarımda ayrı ekranı yok: alan Medreseler sayfasındaki arama kutusu
// (`.msearch`), satırlar "Son Duyurular" listesi (`.nlist`) düzeninde, koyu cam zeminde. 2 karakterden sonra 250 ms gecikmeyle `/api/ara`.
// Erişilebilirlik: combobox + listbox; odak girdide kalır, ↑↓ `aria-activedescendant`ı değiştirir, Enter etkin bağlantıya gider.

const GECIKME_MS = 250

type AramaTuru = 'duyuru' | 'ders' | 'medrese' | 'eser' | 'sayfa'
type YerelMetin = { text: string; lang: string }
type Sonuc = { tur: AramaTuru; baslik: YerelMetin; alt: YerelMetin | null; href: string }

// Sonuç türü → `search.groups.*` anahtarı (yazılı anahtar: çeviri türleri bozuk anahtarı yakalasın).
const GRUP_ANAHTARI = {
  duyuru: 'search.groups.announcements',
  ders: 'search.groups.lessons',
  medrese: 'search.groups.madrasas',
  eser: 'search.groups.works',
  sayfa: 'search.groups.pages',
} as const satisfies Record<AramaTuru, string>
const TURLER = Object.keys(GRUP_ANAHTARI) as AramaTuru[]

const yerelMetinMi = (d: unknown): d is YerelMetin =>
  typeof d === 'object' &&
  d !== null &&
  typeof (d as YerelMetin).text === 'string' &&
  typeof (d as YerelMetin).lang === 'string'

// Sunucu yanıtı DTO'dan geçer; yine de bozuk bir satır pencereyi düşürmesin.
function sonuclariAyikla(govde: unknown): Sonuc[] {
  const liste = (govde as { sonuclar?: unknown } | null)?.sonuclar
  if (!Array.isArray(liste)) return []
  return liste.filter(
    (s): s is Sonuc =>
      typeof s === 'object' &&
      s !== null &&
      TURLER.includes((s as Sonuc).tur) &&
      yerelMetinMi((s as Sonuc).baslik) &&
      ((s as Sonuc).alt === null || yerelMetinMi((s as Sonuc).alt)) &&
      typeof (s as Sonuc).href === 'string' &&
      (s as Sonuc).href.startsWith('/'),
  )
}

type Durum = 'bekliyor' | 'yukleniyor' | 'tamam' | 'hata'

type KapatSecenegi = { odakGeriVer?: boolean }

type Props = {
  acik: boolean
  onKapat: (secenek?: KapatSecenegi) => void
  odakGeriVer?: () => boolean
  girdiRef: RefObject<HTMLInputElement | null>
}

export function SearchDialog({ acik, onKapat, odakGeriVer, girdiRef }: Props) {
  const t = useTranslations()
  const baslikKimligi = useId()

  // Girdi, `showModal()`dan SONRA odaklanır: alt bileşenin efekti Dialog'unkinden önce çalışır, bu efekt sonra.
  useEffect(() => {
    if (acik) girdiRef.current?.focus()
  }, [acik, girdiRef])

  return (
    <Dialog
      acik={acik}
      onKapat={() => onKapat()}
      odakGeriVer={odakGeriVer}
      aria-labelledby={baslikKimligi}
      className="inset-x-0 top-[12vh] mx-auto max-h-[min(76vh,720px)] w-[min(640px,calc(100%-40px))] overflow-hidden rounded-[26px] border border-white/12 bg-sheet p-6 text-white shadow-[0_24px_60px_rgba(0,0,0,.5)] [--dialog-baslangic:translateY(-16px)]"
    >
      {/* Dialog kapalıyken içerik hiç kurulmaz: sorgu ve sonuçlar her açılışta sıfırdan başlar. `flex` <dialog>'a değil buraya konur. */}
      {acik && (
        <div className="flex max-h-[calc(min(76vh,720px)-3rem)] flex-col">
          <div className="mb-3.5 flex items-center justify-between">
            <h2 id={baslikKimligi} className="font-serif text-2xl font-semibold leading-[1.2]">
              {t('search.title')}
            </h2>
            <IconButton icon="close" label={t('actions.close')} onClick={() => onKapat()} />
          </div>
          <AramaIcerigi onKapat={onKapat} girdiRef={girdiRef} />
        </div>
      )}
    </Dialog>
  )
}

function AramaIcerigi({
  onKapat,
  girdiRef,
}: {
  onKapat: Props['onKapat']
  girdiRef: Props['girdiRef']
}) {
  const t = useTranslations()
  const dil = useLocale() as Dil
  const listeKimligi = useId()
  const [girdi, setGirdi] = useState('')
  const [durum, setDurum] = useState<Durum>('bekliyor')
  const [sonuclar, setSonuclar] = useState<Sonuc[]>([])
  const [aktif, setAktif] = useState(-1)
  const [deneme, setDeneme] = useState(0)
  const listeRef = useRef<HTMLDivElement>(null)

  const sorgu = aramaMetni(girdi)
  const yeterli = aramaYeterliMi(sorgu)
  // Gösterilen sonuçlar hangi sorgunun? Yeni sorgu yazılınca (250 ms + istek boyunca) eski liste görünür kalır ama klavye ve duyuru onu kullanmaz.
  const [sonucSorgusu, setSonucSorgusu] = useState<string | null>(null)
  const guncel = sonucSorgusu === sorgu

  useEffect(() => {
    if (!yeterli) return
    const kontrol = new AbortController()
    const zamanlayici = window.setTimeout(async () => {
      setDurum('yukleniyor')
      try {
        const yanit = await fetch(`/api/ara?q=${encodeURIComponent(girdi.trim())}&dil=${dil}`, {
          signal: kontrol.signal,
        })
        if (!yanit.ok) throw new Error('arama-hatasi')
        const govde: unknown = await yanit.json()
        // Daha yeni bir sorgu başladıysa bu yanıt eskidir.
        if (kontrol.signal.aborted) return
        setSonuclar(sonuclariAyikla(govde))
        setSonucSorgusu(sorgu)
        setAktif(-1)
        setDurum('tamam')
      } catch {
        if (kontrol.signal.aborted) return
        setDurum('hata')
      }
    }, GECIKME_MS)
    return () => {
      window.clearTimeout(zamanlayici)
      kontrol.abort()
    }
    // `girdi` yerine normalleşmiş sorgu: boşluk/büyük harf farkı yeniden istek atmaz.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sorgu, yeterli, dil, deneme])

  // Kısa sorguda önceki sonuçlar gösterilmez (durum değil, çizim kararı).
  const gorunen = yeterli && durum !== 'bekliyor' && durum !== 'hata' ? sonuclar : []
  const listeVar = gorunen.length > 0
  const secenekKimligi = (i: number) => `${listeKimligi}-${i}`

  function tusaBasildi(olay: KeyboardEvent<HTMLInputElement>) {
    // IME ile yazarken tuşlar adayları seçer; pencereye karışmaz.
    if (olay.nativeEvent.isComposing) return
    if (olay.key === 'Escape') {
      // `type="search"` Esc'te yalnızca metni silerdi; pencere kapanmalı.
      olay.preventDefault()
      onKapat()
      return
    }
    // Bayat listede (yeni yanıt gelmeden) gezinme ve Enter yok: yeni sorgu için eski sonuca gidilmesin.
    if (!listeVar || !guncel) return
    if (olay.key === 'ArrowDown' || olay.key === 'ArrowUp') {
      olay.preventDefault()
      const adet = gorunen.length
      const sonraki =
        olay.key === 'ArrowDown' ? (aktif + 1) % adet : aktif <= 0 ? adet - 1 : aktif - 1
      setAktif(sonraki)
      document.getElementById(secenekKimligi(sonraki))?.scrollIntoView({ block: 'nearest' })
    } else if (olay.key === 'Enter' && aktif >= 0) {
      olay.preventDefault()
      document.getElementById(secenekKimligi(aktif))?.click()
    }
  }

  // Okuyucuya yalnızca sonuç sayısı veya durum duyurulur ("aranıyor" duyurulmaz: yazarken sürekli değişirdi).
  const duyuru =
    yeterli && durum === 'tamam' && guncel
      ? gorunen.length > 0
        ? t('search.resultCount', { count: gorunen.length })
        : t('search.noResults')
      : yeterli && durum === 'hata'
        ? t('search.error')
        : ''

  let sira = -1
  return (
    <>
      <label className="flex h-12 flex-none items-center gap-2.5 rounded-full border border-white/18 bg-white/6 px-[18px] md:h-[52px] transition-colors duration-200 focus-within:border-gold motion-reduce:transition-none">
        <Icon name="search" className="size-[19px] flex-none text-gold" />
        <input
          ref={girdiRef}
          type="search"
          role="combobox"
          value={girdi}
          maxLength={ARAMA_EN_FAZLA}
          onChange={(e) => {
            setGirdi(e.target.value)
            setAktif(-1)
          }}
          onKeyDown={tusaBasildi}
          placeholder={t('search.placeholder')}
          aria-label={t('search.title')}
          aria-expanded={listeVar}
          aria-controls={listeVar ? listeKimligi : undefined}
          aria-activedescendant={
            listeVar && guncel && aktif >= 0 ? secenekKimligi(aktif) : undefined
          }
          aria-autocomplete="list"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="search"
          className="h-full min-w-0 flex-1 appearance-none border-0 bg-transparent text-base text-white outline-none placeholder:text-white/60"
        />
      </label>

      <div role="status" aria-live="polite" className="sr-only">
        {duyuru}
      </div>

      <div
        ref={listeRef}
        className="-mx-1 mt-3 min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-1"
        aria-busy={durum === 'yukleniyor'}
      >
        {listeVar && (
          <div role="listbox" id={listeKimligi} aria-label={t('search.title')}>
            {TURLER.map((tur) => {
              const grup = gorunen.filter((s) => s.tur === tur)
              if (grup.length === 0) return null
              const grupKimligi = `${listeKimligi}-g-${tur}`
              return (
                <div
                  key={tur}
                  role="group"
                  aria-labelledby={grupKimligi}
                  className="mt-3 first:mt-0"
                >
                  <div
                    id={grupKimligi}
                    className="pb-1 text-[12.5px] font-bold tracking-[.14em] text-white/60 uppercase"
                  >
                    {t(GRUP_ANAHTARI[tur])}
                  </div>
                  <div>
                    {grup.map((s) => {
                      const i = ++sira
                      return (
                        <Link
                          key={`${s.tur}-${s.href}-${i}`}
                          id={secenekKimligi(i)}
                          href={s.href}
                          prefetch={false}
                          role="option"
                          aria-selected={i === aktif}
                          tabIndex={-1}
                          onClick={() => onKapat({ odakGeriVer: false })}
                          onMouseMove={() => aktif !== i && setAktif(i)}
                          className="-mx-1 flex flex-col items-start gap-1 rounded-2xl border-t border-white/10 px-1 py-4 transition-colors duration-200 first:border-t-0 aria-selected:bg-white/5 aria-selected:outline-2 aria-selected:-outline-offset-2 aria-selected:outline-gold hover:bg-white/5 motion-reduce:transition-none"
                        >
                          <span aria-hidden="true">
                            <CategoryLabel variant="dtag">
                              {t(`search.types.${s.tur}`)}
                            </CategoryLabel>
                          </span>
                          <span
                            {...dilOzellikleri(s.baslik, dil)}
                            className="line-clamp-2 w-full font-sans text-[16.5px] leading-[1.4] font-semibold text-white wrap-anywhere"
                          >
                            {s.baslik.text}
                          </span>
                          {s.alt && (
                            <span
                              {...dilOzellikleri(s.alt, dil)}
                              className="line-clamp-2 w-full text-[14.5px] leading-[1.5] text-white/72 wrap-anywhere"
                            >
                              {s.alt.text}
                            </span>
                          )}
                        </Link>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        )}
        {yeterli && durum === 'yukleniyor' && !listeVar && (
          <p className="px-1 pt-2 text-[15px] text-white/72">{t('search.loading')}</p>
        )}
        {yeterli && durum === 'tamam' && guncel && !listeVar && (
          <p className="px-1 pt-2 text-[15px] text-white/72">{t('search.noResults')}</p>
        )}
        {yeterli && durum === 'hata' && (
          <div className="flex flex-col items-start gap-3 px-1 pt-2">
            <p className="text-[15px] text-white/72">{t('search.error')}</p>
            <button
              type="button"
              onClick={() => setDeneme((n) => n + 1)}
              className="inline-flex h-12 items-center rounded-full border border-gold/55 bg-gold/12 px-[22px] md:h-[52px] text-[15px] font-semibold text-white transition-colors duration-200 hover:bg-gold/20 motion-reduce:transition-none"
            >
              {t('actions.retry')}
            </button>
          </div>
        )}
      </div>
    </>
  )
}
