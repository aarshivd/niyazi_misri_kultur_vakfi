// Site durumu ekranı (`/admin/site-durumu`; docs/12 → "Ekran"): sunucu bileşeni; kontrolleri Local API ile çalıştırır (60 sn bellek önbelleği; "Yenile" önbelleği atlar).
// Bölümler: özet, bulgular (alana göre gruplu; her satırda "Neden önemli", "Nasıl düzeltilir" ve "Düzelt" bağlantısı), yakında olacaklar, gece denetimi, zamanlanmış işler, son değişiklikler.
// Yönetici ve editöre açıktır; çevirmen yetki mesajı görür. Editörün yazamadığı kayıtlarda (Görünüm ve düzen, Arayüz metinleri, Diller ve yasal metinler) "Yöneticiye iletin" yazar.
import Link from 'next/link'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import type { AdminViewServerProps } from 'payload'
import { EYLEM_ETIKETLERI, type GunlukEylemi } from '@/lib/gunluk'
import { siteDurumu } from '@/lib/site-durumu/hesapla'
import type { Belge, SiteBulgusu, SiteSeviyesi, SiteVerisi } from '@/lib/site-durumu/tipler'
import { gunKismi, istanbulGunu, gunFarki } from '@/lib/tarih'
import { now } from '@/lib/now'
import { PANEL_METINLERI } from '../metinler'

const RENKLER: Record<SiteSeviyesi, string> = {
  error: 'var(--theme-error-500)',
  warning: 'var(--theme-warning-500)',
  info: 'var(--theme-elevation-500)',
}

const SIRA: SiteSeviyesi[] = ['error', 'warning', 'info']

const tarihSaat = (zaman: string | null | undefined): string =>
  zaman ? new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Istanbul' }).format(new Date(zaman)) : '—'

const gunMetni = (gun: string): string => new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${gunKismi(gun)}T12:00:00Z`))

export function ozetMetni(ozet: Record<SiteSeviyesi, number>): string {
  const m = PANEL_METINLERI.siteDurumu
  return [ozet.error ? m.ozetHata(ozet.error) : '', ozet.warning ? m.ozetUyari(ozet.warning) : '', ozet.info ? m.ozetBilgi(ozet.info) : ''].filter(Boolean).join(' · ')
}

function Rozet({ seviye }: { seviye: SiteSeviyesi }) {
  return (
    <span data-seviye={seviye} style={{ color: '#fff', background: RENKLER[seviye], padding: '0.1rem 0.5rem', borderRadius: '999px', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
      {PANEL_METINLERI.siteDurumu.seviyeler[seviye]}
    </span>
  )
}

export function BulguSatiri({ bulgu, rol }: { bulgu: SiteBulgusu; rol: string }) {
  const m = PANEL_METINLERI.siteDurumu
  const yoneticiyeIlet = bulgu.yalnizYonetici === true && rol !== 'admin'
  return (
    <li
      data-bulgu
      data-kimlik={bulgu.kimlik}
      data-seviye={bulgu.seviye}
      style={{ listStyle: 'none', padding: '0.75rem 0', borderBlockStart: '1px solid var(--theme-elevation-100)', display: 'grid', gap: '0.25rem' }}
    >
      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'baseline', flexWrap: 'wrap' }}>
        <Rozet seviye={bulgu.seviye} />
        <span data-bulgu-mesaj style={{ fontWeight: 600 }}>
          {bulgu.mesaj}
        </span>
      </div>
      <div style={{ color: 'var(--theme-elevation-700)' }}>
        <strong>{m.nedenEtiket}</strong> {bulgu.neden}
      </div>
      <div style={{ color: 'var(--theme-elevation-700)' }}>
        <strong>{m.cozumEtiket}</strong> {bulgu.cozum}
      </div>
      <div>
        {bulgu.duzelt && !yoneticiyeIlet ? (
          <Link data-duzelt href={bulgu.duzelt} className="btn btn--style-secondary btn--size-small" style={{ display: 'inline-block' }}>
            {m.duzelt}
          </Link>
        ) : yoneticiyeIlet ? (
          <span data-yoneticiye-ilet title={m.yoneticiyeIletAciklama} style={{ fontStyle: 'italic' }}>
            {m.yoneticiyeIlet}
          </span>
        ) : null}
      </div>
    </li>
  )
}

/** "Yakında olacaklar": zamanlanmış yayınlar, yaklaşan son kayıt tarihleri ve üst şeridin bitişi (14 gün içinde). */
export function yakindaOlacaklar(v: SiteVerisi, simdi: Date): string[] {
  const m = PANEL_METINLERI.siteDurumu
  const bugun = istanbulGunu(simdi)
  const satirlar: string[] = []
  for (const is of v.zamanliIsler) {
    satirlar.push(`"${is.ad}" ${is.tur === 'publish' ? 'yayını' : 'yayından kaldırılması'}: ${tarihSaat(is.zaman)}`)
  }
  for (const p of v.programlar) {
    const son = typeof p.deadline === 'string' ? gunKismi(p.deadline) : null
    if (p.status === 'open' && son && gunFarki(bugun, son) >= 0 && gunFarki(bugun, son) <= 14) {
      const ad = typeof (p.title as Belge | undefined)?.tr === 'string' ? ((p.title as Belge).tr as string) : String(p.key ?? '')
      satirlar.push(m.sonBasvuru(ad, gunMetni(son)))
    }
  }
  const serit = (v.siteAyarlari?.topStrip ?? {}) as Belge
  const bitis = typeof serit.endDate === 'string' ? gunKismi(serit.endDate) : null
  if (serit.active === true && bitis && gunFarki(bugun, bitis) >= 0 && gunFarki(bugun, bitis) <= 14) satirlar.push(m.seritBitisi(gunMetni(bitis)))
  return satirlar
}

export async function SiteDurumu({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req } = initPageResult
  const m = PANEL_METINLERI.siteDurumu
  const rol = (req.user as { role?: string } | null)?.role ?? ''
  const sarmal = (icerik: React.ReactNode) => (
    <DefaultTemplate
      i18n={req.i18n}
      locale={initPageResult.locale}
      params={params}
      payload={req.payload}
      permissions={initPageResult.permissions}
      searchParams={searchParams}
      user={req.user ?? undefined}
      visibleEntities={initPageResult.visibleEntities}
    >
      <Gutter>{icerik}</Gutter>
    </DefaultTemplate>
  )

  if (rol !== 'admin' && rol !== 'editor') {
    return sarmal(
      <>
        <h1>{m.baslik}</h1>
        <p data-site-durumu-yetki-yok>{m.yetkiYok}</p>
      </>,
    )
  }

  const simdi = now()
  const taze = typeof searchParams?.yenile === 'string' && searchParams.yenile !== ''
  let sonuc
  try {
    sonuc = await siteDurumu(req.payload, simdi, taze)
  } catch (hata) {
    console.error('[site-durumu] hesaplanamadı', hata instanceof Error ? hata.message : '')
    return sarmal(
      <>
        <h1>{m.baslik}</h1>
        <p role="alert">{m.hesaplanamadi}</p>
      </>,
    )
  }
  const { bulgular, ozet, veri } = sonuc
  const gruplar = new Map<string, SiteBulgusu[]>()
  for (const b of bulgular.filter((x) => x.kimlik !== 'zamanli-yayin')) gruplar.set(b.alan, [...(gruplar.get(b.alan) ?? []), b])
  const siraliGruplar = [...gruplar.entries()].sort(([, a], [, b]) => Math.min(...a.map((x) => SIRA.indexOf(x.seviye))) - Math.min(...b.map((x) => SIRA.indexOf(x.seviye))))
  const yakinda = yakindaOlacaklar(veri, simdi)
  const geceDenetimi = veri.sonDenetim
  const isAnahtarlari = ['nightlyRefresh', 'prayerTimes', 'notifications', 'siteCheck'] as const

  return sarmal(
    <div data-site-durumu>
      <h1>{m.baslik}</h1>
      <p style={{ color: 'var(--theme-elevation-600)' }}>{m.giris}</p>

      <section data-site-ozeti aria-label="Özet" style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap', margin: '1rem 0' }}>
        <strong data-ozet-hata style={{ color: RENKLER.error }}>
          {m.ozetHata(ozet.error)}
        </strong>
        <strong data-ozet-uyari style={{ color: RENKLER.warning }}>
          {m.ozetUyari(ozet.warning)}
        </strong>
        <strong data-ozet-bilgi style={{ color: RENKLER.info }}>
          {m.ozetBilgi(ozet.info)}
        </strong>
        <Link data-yenile href={`/admin/site-durumu?yenile=${simdi.getTime()}`} className="btn btn--style-secondary btn--size-small">
          {m.yenile}
        </Link>
        <small style={{ color: 'var(--theme-elevation-500)' }}>{m.hesaplandi(tarihSaat(sonuc.hesaplandi))}</small>
      </section>

      <section data-bulgular>
        {siraliGruplar.length === 0 ? <p data-sorun-yok>{m.sorunYok}</p> : null}
        {siraliGruplar.map(([alan, liste]) => (
          <div key={alan} data-bulgu-grubu={alan} style={{ marginBlockEnd: '1.5rem' }}>
            <h2>{alan}</h2>
            <ul style={{ padding: 0, margin: 0 }}>
              {liste.map((b, i) => (
                <BulguSatiri key={`${b.kimlik}-${i}`} bulgu={b} rol={rol} />
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section data-yakinda style={{ marginBlockEnd: '1.5rem' }}>
        <h2>{m.yakindaBaslik}</h2>
        {yakinda.length === 0 ? <p>{m.yakindaYok}</p> : <ul>{yakinda.map((s) => <li key={s}>{s}</li>)}</ul>}
      </section>

      <section data-gece-denetimi style={{ marginBlockEnd: '1.5rem' }}>
        <h2>{m.geceBaslik}</h2>
        {geceDenetimi ? (
          <p>
            {m.geceSonuc(tarihSaat(geceDenetimi.bitis ?? geceDenetimi.baslangic), m.geceSonuclari[geceDenetimi.sonuc])}{' '}
            <Link href={`/admin/collections/site-checks/${geceDenetimi.id}`}>{m.geceAyrinti}</Link>
          </p>
        ) : (
          <p>{m.geceYok}</p>
        )}
      </section>

      <section data-isler style={{ marginBlockEnd: '1.5rem' }}>
        <h2>{m.islerBaslik}</h2>
        <ul>
          {isAnahtarlari.map((k) => {
            const is = veri.sistem.jobs[k]
            return (
              <li key={k} data-is={k}>
                {m.isler[k]}: {is.lastSuccessAt ? m.isBasarili(tarihSaat(is.lastSuccessAt)) : m.isYok}
                {is.ok === false ? ` · ${m.isBasarisiz}` : ''}
              </li>
            )
          })}
        </ul>
      </section>

      <section data-degisiklikler>
        <h2>{m.degisikliklerBaslik}</h2>
        {veri.sonDegisiklikler.length === 0 ? (
          <p>{m.degisiklikYok}</p>
        ) : (
          <ul>
            {veri.sonDegisiklikler.map((g, i) => (
              <li key={String(g.id ?? i)}>
                {tarihSaat(String(g.createdAt ?? ''))} · {EYLEM_ETIKETLERI[g.action as GunlukEylemi] ?? String(g.action)} · {String(g.entity)} · {String(g.docTitle ?? '')} · {String(g.userName ?? '')}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>,
  )
}
