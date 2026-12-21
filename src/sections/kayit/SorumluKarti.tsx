// Kayıt ve İletişim · "Size en yakın sorumlu" kartı (reference.css .ccard, .cc-hd, .cc-meta, .wab, .cc-acts).
// Sorumlunun numarası yoksa (yayın onayı yok ya da boş) genel hat kullanılır. Numara geçerli değilse (yer tutucu) eylem bağlantısız ama görünür;
// numara tamamen boşsa eylem çizilmez (docs/04-sayfalar/00 → "Bağlantı biçimleri").
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Optional } from '@/components/ui/Optional'
import type { Dil } from '@/lib/diller'
import { numaraGirildiMi, telBaglantisi, telefonGoster } from '@/lib/telefon'
import { whatsappBaglantisi } from '@/lib/whatsapp'
import { dilOzellikleri } from '@/sections/home/kayit-yardimcilari'
import type { DilliMetin } from './kayit-verisi'

export type SorumluKartiVerisi = {
  /** Ad ("[Ad Soyad]"); boşsa başlık görev adıdır. */
  baslik: DilliMetin | { text: string; lang: null }
  /** Görev adı (ad varsa başlığın altında). */
  gorev: DilliMetin | null
  program: DilliMetin
  bolge: DilliMetin | null
  saatler: DilliMetin | null
  telefon: string
  whatsapp: string
  mesaj: string
}

type Etiketler = { hazirMesaj: string; whatsapp: string; ara: string }

function lang(metin: { lang: string | null } | null | undefined, sayfaDili: Dil) {
  return metin && metin.lang ? dilOzellikleri({ lang: metin.lang }, sayfaDili) : {}
}

export function SorumluKarti({
  veri,
  dil,
  etiket,
}: {
  veri: SorumluKartiVerisi
  dil: Dil
  etiket: Etiketler
}) {
  const waHref = whatsappBaglantisi(veri.whatsapp, veri.mesaj)
  const telHref = telBaglantisi(veri.telefon)
  const telefonMetni = telefonGoster(veri.telefon) ?? veri.telefon.trim()

  return (
    <article className="glass grid gap-4 p-[18px] text-ink md:px-[26px] md:py-6">
      <div className="flex flex-wrap items-center gap-3.5">
        <span className="grid size-[52px] flex-none place-items-center rounded-full bg-ink text-gold">
          <Icon name="user" className="size-6" />
        </span>
        <div className="min-w-0">
          <b
            {...lang(veri.baslik, dil)}
            className="block font-serif text-[21px] leading-[1.2] font-semibold wrap-anywhere"
          >
            {veri.baslik.text}
          </b>
          <Optional value={veri.gorev}>
            {(g) => (
              <span
                {...lang(g, dil)}
                className="mt-0.5 block text-[14.5px] text-ink-2 wrap-anywhere"
              >
                {g.text}
              </span>
            )}
          </Optional>
        </div>
        {/* .cc-prog: telefonda üçüncü sıraya iner, başa hizalanır */}
        <span
          {...lang(veri.program, dil)}
          className="inline-flex min-h-7 items-center self-start rounded-full bg-[#F3E6CF] px-3 py-1 text-center text-[12.5px] font-bold text-[#654713] max-md:order-3 md:ms-auto"
        >
          {veri.program.text}
        </span>
      </div>

      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[15px] text-ink-2">
        <Optional value={veri.bolge}>
          {(b) => (
            <li className="flex min-w-0 items-center gap-2">
              <Icon name="pin" className="size-[17px] text-gold-ink" />
              <span {...lang(b, dil)} className="wrap-anywhere">
                {b.text}
              </span>
            </li>
          )}
        </Optional>
        <Optional value={veri.saatler}>
          {(s) => (
            <li className="flex min-w-0 items-center gap-2">
              <Icon name="clock" className="size-[17px] text-gold-ink" />
              <span {...lang(s, dil)} className="wrap-anywhere">
                {s.text}
              </span>
            </li>
          )}
        </Optional>
        <Optional value={telefonMetni}>
          {(t) => (
            <li className="flex min-w-0 items-center gap-2">
              <Icon name="phone" className="size-[17px] text-gold-ink" />
              <bdi dir="ltr" className="wrap-anywhere">
                {t}
              </bdi>
            </li>
          )}
        </Optional>
      </ul>

      {/* .wab: hazır mesaj; sol alt köşe küçük (RTL'de sağ). Etiket rengi reference.css .wab-l #2E7D5B'nin biraz koyusu: #E6F2EA zeminde 4,3:1 idi, WCAG AA 4,5:1 ister (axe color-contrast). */}
      <div className="rounded-[16px] rounded-es-[4px] border border-[#CFE5D7] bg-[#E6F2EA] px-4 py-3.5 text-[#1E3B2C]">
        <span className="flex items-center gap-1.5 text-xs font-bold tracking-[.1em] text-[#2A7453] uppercase">
          <Icon name="wa" className="size-[15px]" />
          {etiket.hazirMesaj}
        </span>
        <p className="mt-1.5 text-[15.5px] leading-[1.5] wrap-anywhere">{veri.mesaj}</p>
      </div>

      {(numaraGirildiMi(veri.whatsapp) || numaraGirildiMi(veri.telefon)) && (
        <div className="flex flex-wrap gap-2.5">
          {numaraGirildiMi(veri.whatsapp) && (
            <Button
              {...(waHref
                ? { href: waHref, target: '_blank', rel: 'noopener noreferrer' }
                : { type: 'button' as const, 'aria-disabled': true, tabIndex: -1 })}
              variant="ink"
              icon="wa"
              className="h-[52px]! max-md:flex-[1_1_100%]"
            >
              {etiket.whatsapp}
            </Button>
          )}
          {numaraGirildiMi(veri.telefon) && (
            <Button
              {...(telHref
                ? { href: telHref }
                : { type: 'button' as const, 'aria-disabled': true, tabIndex: -1 })}
              variant="line"
              icon="phone"
              className="h-[52px]! max-md:flex-[1_1_100%]"
            >
              {etiket.ara}
            </Button>
          )}
        </div>
      )}
    </article>
  )
}
