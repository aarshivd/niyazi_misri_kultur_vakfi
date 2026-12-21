// Bağlantı ve düzen kontrolleri (docs/12 → "Kontroller"): `kirik-baglanti`, `eski-adres`, `sayfa-baglantisiz`, `bitisik-bolum`.
// Adres ve zengin metin bağlantıları kural motorundan (`lib/denetim/motor.ts`) gelir (yükleyici her yayındaki kaydı motordan geçirir); burada yalnızca bulgu kodları eşlenir.
import { bolumKurallari } from '../../ana-sayfa-bolumleri'
import { bulgu } from '../meta'
import type { Kontrol, SiteBulgusu } from '../tipler'
import { dizi, duzeltAdresi, metin, metinleriTopla, tekilAdresi, turkce, yalnizYoneticiMi } from '../yardimci'

const KIRIK_KODLAR: ReadonlySet<string> = new Set(['adres-hedef-yok', 'adres-gizli-bolum', 'adres-bosluk', 'adres-bicim', 'adres-karakter', 'adres-dis', 'baglanti-yayinda-degil'])

export const kirikBaglanti: Kontrol = {
  kimlik: 'kirik-baglanti',
  calistir: (v) =>
    v.motorBulgulari
      .filter((b) => KIRIK_KODLAR.has(b.kod))
      .map((b) =>
        bulgu('kirik-baglanti', {
          mesaj: `"${b.baslik}": ${b.mesaj}`,
          duzelt: duzeltAdresi(b.koleksiyon, b.id, b.alan),
          ...(yalnizYoneticiMi(b.koleksiyon) ? { yalnizYonetici: true } : {}),
        }),
      ),
}

export const eskiAdres: Kontrol = {
  kimlik: 'eski-adres',
  calistir: (v) =>
    v.motorBulgulari
      .filter((b) => b.kod === 'adres-eski')
      .map((b) =>
        bulgu('eski-adres', {
          mesaj: `"${b.baslik}": ${b.mesaj}`,
          duzelt: duzeltAdresi(b.koleksiyon, b.id, b.alan),
          ...(yalnizYoneticiMi(b.koleksiyon) ? { yalnizYonetici: true } : {}),
        }),
      ),
}

const ATLANAN: ReadonlySet<string> = new Set(['id', 'slug', 'previousSlugs', 'searchText', 'seedKey', '_status', 'createdAt', 'updatedAt', 'deletedAt', 'reviewStatus', 'translationStatus'])

const kacis = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const sayfaBaglantisiz: Kontrol = {
  kimlik: 'sayfa-baglantisiz',
  calistir: (v) => {
    const sonuc: SiteBulgusu[] = []
    // Bütün yayındaki içeriğin düz metni (adresler metin alanı olarak ya da zengin metin bağlantısı olarak geçer) + alt bilgi bağlantıları.
    const belgeler = [v.duyurular, v.dersler, v.takvimNotlari, v.sayfalar, v.sozler, v.eserler, v.medreseler, v.programlar, v.noktalar, v.kurul].flat()
    const tekiller = [v.siteAyarlari, v.vakfimiz, v.risale, v.gorunum].filter((x): x is NonNullable<typeof x> => x !== null)
    for (const s of v.sayfalar) {
      const slug = metin(s.slug)
      if (!slug) continue
      const desen = new RegExp(`(?:^|[^A-Za-z0-9_/-])/${kacis(slug)}(?![A-Za-z0-9_-])`)
      const baska = belgeler.filter((b) => b !== s)
      const bagli = [...baska, ...tekiller].some((b) => metinleriTopla(b, ATLANAN).some((m) => desen.test(m.metin)))
      if (!bagli) {
        sonuc.push(
          bulgu('sayfa-baglantisiz', {
            mesaj: `"${turkce(s.title) ?? slug}" sayfasına (/${slug}) siteden bağlantı yok.`,
            duzelt: tekilAdresi('appearance', 'footerLinks'),
            yalnizYonetici: true,
          }),
        )
      }
    }
    return sonuc
  },
}

export const bitisikBolum: Kontrol = {
  kimlik: 'bitisik-bolum',
  calistir: (v) => {
    if (!v.gorunum) return []
    return bolumKurallari(dizi(v.gorunum.homeSections).length > 0 ? v.gorunum.homeSections : undefined)
      .filter((b) => b.kod === 'ayni-ton')
      .map((b) => bulgu('bitisik-bolum', { mesaj: b.mesaj, duzelt: tekilAdresi('appearance', 'homeSections'), yalnizYonetici: true }))
  },
}

export const BAGLANTI_KONTROLLERI: Kontrol[] = [kirikBaglanti, eskiAdres, sayfaBaglantisiz, bitisikBolum]
