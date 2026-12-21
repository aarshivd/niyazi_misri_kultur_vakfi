// İçerik kontrolleri (docs/12 → "Kontroller"): `yer-tutucu`, `ust-serit-suresi`, `medrese-konum`, `yaklasan-ders-yok`, `vecize-yok`, `ana-sayfa-sayilari`, `sabit-duyuru`,
// `bildirim-gitmedi`, `taslak-bekliyor`, `cop-kutusu`.
import { gunGecmisMi } from '../../denetim/kurallar/ortak'
import { oturumlar, type DersGirdisi } from '../../ders-takvimi'
import { gunEkle, istanbulGunu } from '../../tarih'
import { bulgu } from '../meta'
import type { Belge, Kontrol, SiteBulgusu } from '../tipler'
import { alanYolu, dizi, duzeltAdresi, kayitAdi, kayitAdresi, listeAdresi, metin, metinleriTopla, nesne, tekilAdresi, turkce } from '../yardimci'

// Köşeli parantezli yer tutucu: `[Telefon]`, `[Ad Soyad]`. Yalnızca rakam/noktalama içeren köşeli parantezler (`[1]`) yer tutucu sayılmaz.
const YER_TUTUCU = /\[(?=[^\]\n]*[A-Za-zÇĞİÖŞÜçğıöşü])[^[\]\n]{2,60}\]/
const ATLANAN_ANAHTARLAR: ReadonlySet<string> = new Set(['id', 'slug', 'previousSlugs', 'searchText', 'seedKey', '_status', 'createdAt', 'updatedAt', 'deletedAt', 'reviewStatus', 'translationStatus', 'publishedAt'])

const ICERIK_KOLEKSIYONLARI = [
  ['announcements', 'Duyuru', (v) => v.duyurular],
  ['lessons', 'Ders', (v) => v.dersler],
  ['calendar-notes', 'Takvim notu', (v) => v.takvimNotlari],
  ['pages', 'Sayfa', (v) => v.sayfalar],
  ['daily-quotes', 'Günün sözü', (v) => v.sozler],
  ['works', 'Eser tanıtımı', (v) => v.eserler],
  ['madrasas', 'Medrese', (v) => v.medreseler],
  ['registration-programs', 'Kayıt programı', (v) => v.programlar],
  ['contact-points', 'İletişim noktası', (v) => v.noktalar],
  ['board-members', 'Yönetim kurulu üyesi', (v) => v.kurul],
] as const satisfies readonly (readonly [string, string, (v: Parameters<Kontrol['calistir']>[0]) => Belge[]])[]

export const yerTutucu: Kontrol = {
  kimlik: 'yer-tutucu',
  calistir: (v) => {
    const sonuc: SiteBulgusu[] = []
    const incele = (kayit: string, tur: string, belge: Belge) => {
      const eslesenler = metinleriTopla(belge, ATLANAN_ANAHTARLAR).filter((m) => YER_TUTUCU.test(m.metin))
      if (eslesenler.length === 0) return
      const ilk = eslesenler[0]!
      const ornek = YER_TUTUCU.exec(ilk.metin)?.[0] ?? ''
      sonuc.push(
        bulgu('yer-tutucu', {
          mesaj: `${tur} "${kayitAdi(belge)}": ${eslesenler.length} alanda köşeli parantezli yer tutucu var (ör. ${ornek}).`,
          duzelt: duzeltAdresi(kayit, belge.id as string | number | undefined, alanYolu(ilk.yol)),
          ...(kayit === 'admin-settings' ? { yalnizYonetici: true } : {}),
        }),
      )
    }
    for (const [kayit, tur, sec] of ICERIK_KOLEKSIYONLARI) for (const b of sec(v)) incele(kayit, tur, b)
    const tekiller: [string, string, Belge | null][] = [
      ['site-settings', 'Site ayarları', v.siteAyarlari],
      ['admin-settings', 'Diller ve yasal metinler', v.yasal],
      ['about-page', 'Vakfımız sayfası', v.vakfimiz],
      ['risale-page', 'Risale-i Nur sayfası', v.risale],
    ]
    for (const [kayit, ad, belge] of tekiller) if (belge) incele(kayit, ad, { ...belge, title: ad })
    return sonuc
  },
}

export const ustSeritSuresi: Kontrol = {
  kimlik: 'ust-serit-suresi',
  calistir: (v) => {
    const serit = nesne(v.siteAyarlari?.topStrip)
    if (serit.active === true && gunGecmisMi(serit.endDate, v.simdi)) {
      return [bulgu('ust-serit-suresi', { mesaj: 'Üst şeridin bitiş tarihi geçti; şerit sitede gizlendi.', duzelt: tekilAdresi('site-settings', 'topStrip.endDate') })]
    }
    return []
  },
}

export const medreseKonum: Kontrol = {
  kimlik: 'medrese-konum',
  calistir: (v) =>
    v.medreseler
      .filter((m) => v.konumGirilmis[String(m.id)] !== true)
      .map((m) => bulgu('medrese-konum', { mesaj: `"${kayitAdi(m)}" medresesinin konumu girilmemiş.`, duzelt: kayitAdresi('madrasas', m.id as string | number, 'location.lat') })),
}

type SaklananIstisna = { date?: unknown; status?: unknown; newDate?: unknown; newTime?: unknown }

/** Ham ders kaydını takvim hesabının girdisine çevirir (`lib/ders-takvimi.ts`). */
export function dersGirdisi(d: Belge): DersGirdisi {
  return {
    title: { text: turkce(d.title) ?? '' },
    type: String(d.type ?? ''),
    period: String(d.period ?? ''),
    day: metin(d.day) ?? null,
    time: metin(d.time) ?? null,
    date: metin(d.date) ?? null,
    startDate: metin(d.startDate) ?? null,
    endDate: metin(d.endDate) ?? null,
    exceptions: dizi(d.exceptions)
      .map((x) => nesne(x) as SaklananIstisna)
      .filter((x) => typeof x.date === 'string' && (x.status === 'cancelled' || x.status === 'moved'))
      .map((x) => ({
        date: String(x.date),
        status: x.status as 'cancelled' | 'moved',
        newDate: typeof x.newDate === 'string' ? x.newDate : null,
        newTime: typeof x.newTime === 'string' ? x.newTime : null,
        note: null,
      })),
  }
}

export const yaklasanDersYok: Kontrol = {
  kimlik: 'yaklasan-ders-yok',
  calistir: (v, simdi) => {
    const bugun = istanbulGunu(simdi)
    const girdiler = v.dersler.filter((d) => d.active !== false).map(dersGirdisi)
    const yaklasan = oturumlar(girdiler, bugun, gunEkle(bugun, 7)).filter((o) => o.baslangic.getTime() >= simdi.getTime())
    return yaklasan.length > 0 ? [] : [bulgu('yaklasan-ders-yok', { mesaj: 'Önümüzdeki 7 günde etkin bir ders oturumu yok.', duzelt: listeAdresi('lessons') })]
  },
}

export const vecizeYok: Kontrol = {
  kimlik: 'vecize-yok',
  calistir: (v) =>
    v.sozler.some((s) => s.showInHero === true)
      ? []
      : [bulgu('vecize-yok', { mesaj: 'Ana gösterimde gösterilecek (işaretli) yayında bir söz yok.', duzelt: listeAdresi('daily-quotes') })],
}

export const anaSayfaSayilari: Kontrol = {
  kimlik: 'ana-sayfa-sayilari',
  calistir: (v) => {
    const sonuc: SiteBulgusu[] = []
    // Ana sayfa yalnızca "Ana sayfada göster" işaretli hizmetleri çizer (en çok 5).
    const hizmet = dizi(v.vakfimiz?.services).filter((h) => nesne(h).showOnHome === true).length
    if (v.vakfimiz && hizmet < 5) {
      sonuc.push(bulgu('ana-sayfa-sayilari', { mesaj: `Ana sayfada 5 hizmet gösterilir; "ana sayfada göster" işaretli ${hizmet} hizmet var.`, duzelt: tekilAdresi('about-page', 'services') }))
    }
    const eser = v.eserler.filter((e) => e.kind === 'eser' && e.showOnHome === true).length
    if (eser < 5) {
      sonuc.push(bulgu('ana-sayfa-sayilari', { mesaj: `Ana sayfada 5 eser cildi gösterilir; "ana sayfada göster" işaretli ${eser} eser var.`, duzelt: listeAdresi('works') }))
    }
    return sonuc
  },
}

export const sabitDuyuru: Kontrol = {
  kimlik: 'sabit-duyuru',
  calistir: (v) => {
    const sabit = v.duyurular.filter((d) => d.pinned === true)
    return sabit.length > 1
      ? [bulgu('sabit-duyuru', { mesaj: `${sabit.length} duyuru sabitlenmiş (${sabit.map(kayitAdi).join(', ')}); yalnızca en yenisi öne çıkar.`, duzelt: listeAdresi('announcements') })]
      : []
  },
}

const SAAT_MS = 60 * 60 * 1000

export const bildirimGitmedi: Kontrol = {
  kimlik: 'bildirim-gitmedi',
  calistir: (v, simdi) =>
    v.duyurular
      .filter((d) => {
        if (d.sendNotification !== true || d.notificationSentAt) return false
        // Yayın anı için son kayıt zamanı (`publishedAt` editörün girdiği görünen tarihtir; geçmişe veya geleceğe ayarlanabilir).
        const zaman = metin(d.updatedAt)
        return !!zaman && simdi.getTime() - new Date(zaman).getTime() > SAAT_MS
      })
      .map((d) => bulgu('bildirim-gitmedi', { mesaj: `"${kayitAdi(d)}" duyurusunun bildirimi gönderilmedi.`, duzelt: kayitAdresi('announcements', d.id as string | number, 'sendNotification') })),
}

export const taslakBekliyor: Kontrol = {
  kimlik: 'taslak-bekliyor',
  calistir: (v) =>
    v.bekleyenTaslaklar.map((t) =>
      bulgu('taslak-bekliyor', {
        mesaj: `"${t.baslik}" kaydında 7 günden eski, yayınlanmamış taslak değişiklik var.`,
        duzelt: duzeltAdresi((t.global ?? t.koleksiyon) as string, t.id),
        ...(t.global === 'appearance' || t.global === 'admin-settings' ? { yalnizYonetici: true } : {}),
      }),
    ),
}

export const copKutusu: Kontrol = {
  kimlik: 'cop-kutusu',
  calistir: (v) => v.copSayilari.filter((c) => c.adet > 0).map((c) => bulgu('cop-kutusu', { mesaj: `${c.etiket} çöp kutusunda ${c.adet} kayıt var.`, duzelt: `/admin/collections/${c.koleksiyon}/trash` })),
}

export const ICERIK_KONTROLLERI: Kontrol[] = [yerTutucu, ustSeritSuresi, medreseKonum, yaklasanDersYok, vecizeYok, anaSayfaSayilari, sabitDuyuru, bildirimGitmedi, taslakBekliyor, copKutusu]
