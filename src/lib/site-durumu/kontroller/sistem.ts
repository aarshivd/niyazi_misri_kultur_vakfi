// Sistem ve iş kontrolleri (docs/12 → "Kontroller"): `zamanli-yayin`, `zamanli-yayin-hatasi`, `namaz-vakti`, `namaz-kaynagi`, `is-gecikti`, `gece-denetimi`.
import { IS_GECIKME_MS } from '../../sistem-durumu'
import { bulgu } from '../meta'
import type { Kontrol, SiteBulgusu } from '../tipler'
import { duzeltAdresi, kayitAdresi } from '../yardimci'

const tarihMetni = (zaman: string | null): string =>
  zaman ? new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Istanbul' }).format(new Date(zaman)) : 'zamanı belirsiz'

export const zamanliYayin: Kontrol = {
  kimlik: 'zamanli-yayin',
  calistir: (v) =>
    v.zamanliIsler.map((is) =>
      bulgu('zamanli-yayin', {
        mesaj: `"${is.ad}" ${is.tur === 'publish' ? 'yayını' : 'yayından kaldırılması'} ${tarihMetni(is.zaman)} için zamanlandı.`,
        duzelt: duzeltAdresi((is.global ?? is.koleksiyon ?? '') as string, is.kayitKimligi),
      }),
    ),
}

export const zamanliYayinHatasi: Kontrol = {
  kimlik: 'zamanli-yayin-hatasi',
  calistir: (v) =>
    v.isHatalari
      .filter((h) => h.taskSlug === 'schedulePublish')
      .map((h) =>
        bulgu('zamanli-yayin-hatasi', {
          mesaj: `"${h.ad}" için zamanlanmış ${h.tur === 'unpublish' ? 'yayından kaldırma' : 'yayın'} (${tarihMetni(h.zaman)}) yapılamadı${h.hata ? `: ${h.hata}` : '.'}`,
          duzelt: duzeltAdresi((h.global ?? h.koleksiyon ?? '') as string, h.kayitKimligi),
        }),
      ),
}

export const namazVakti: Kontrol = {
  kimlik: 'namaz-vakti',
  calistir: (v) =>
    v.vakitler.eksikYerler.length > 0
      ? [
          bulgu('namaz-vakti', {
            mesaj: `${v.vakitler.eksikYerler.length} yerin yarınki namaz vakti yok: ${v.vakitler.eksikYerler.join(', ')}.${v.vakitler.ornekVeri ? ' (Geliştirme ortamında yalnızca örnek Merkez vakitleri yüklüdür.)' : ''}`,
            ...(v.vakitler.ornekVeri ? { seviye: 'warning' as const } : {}),
          }),
        ]
      : [],
}

export const namazKaynagi: Kontrol = {
  kimlik: 'namaz-kaynagi',
  calistir: (v) => (v.vakitler.yedekKaynak ? [bulgu('namaz-kaynagi', { mesaj: 'Bugünkü namaz vakitleri yedek kaynaktan (Aladhan) alındı; site "hesaplanmış vakitler" yazıyor.' })] : []),
}

const ISLER: { anahtar: 'nightlyRefresh' | 'prayerTimes' | 'siteCheck'; ad: string }[] = [
  { anahtar: 'nightlyRefresh', ad: 'Gece yenilemesi' },
  { anahtar: 'prayerTimes', ad: 'Namaz vakitleri görevi' },
  { anahtar: 'siteCheck', ad: 'Gece site denetimi' },
]

export const isGecikti: Kontrol = {
  kimlik: 'is-gecikti',
  calistir: (v, simdi) => {
    const sonuc: SiteBulgusu[] = []
    const ilk = v.sistem.firstSeenAt ? new Date(v.sistem.firstSeenAt).getTime() : null
    // Yeni kurulum: uygulama 26 saatten kısa süredir açıksa hiç çalışmamış iş yalnızca bilgidir (e-posta yağmaz, ekran korkutmaz).
    const yeniKurulum = ilk === null || simdi.getTime() - ilk < IS_GECIKME_MS
    for (const { anahtar, ad } of ISLER) {
      const is = v.sistem.jobs[anahtar]
      if (!is.lastSuccessAt) {
        sonuc.push(bulgu('is-gecikti', { mesaj: `${ad} henüz hiç çalışmadı.`, seviye: yeniKurulum ? 'info' : 'error' }))
      } else if (simdi.getTime() - new Date(is.lastSuccessAt).getTime() > IS_GECIKME_MS) {
        sonuc.push(bulgu('is-gecikti', { mesaj: `${ad} son kez ${tarihMetni(is.lastSuccessAt)} tarihinde başarıyla çalıştı; 26 saatten eski.` }))
      }
    }
    return sonuc
  },
}

export const geceDenetimi: Kontrol = {
  kimlik: 'gece-denetimi',
  calistir: (v) => {
    const d = v.sonDenetim
    if (!d) return []
    return d.bulgular
      // Yalnızca tarama bulguları (`tarama-` önekli): veri kontrolleri bu ekranda zaten canlı hesaplanır, iki kez gösterilmez.
      // `tarama-yer-tutucu` veri kontrolündeki `yer-tutucu` ile aynı kaynağı gösterir; iki kez listelenmez.
      .filter((b) => b.check.startsWith('tarama') && b.check !== 'tarama-yer-tutucu' && (b.level === 'error' || b.level === 'warning'))
      .slice(0, 50)
      .map((b) =>
        bulgu('gece-denetimi', {
          mesaj: b.message,
          seviye: b.level === 'error' ? 'error' : 'warning',
          ...(b.adminUrl ? { duzelt: b.adminUrl } : { duzelt: kayitAdresi('site-checks', d.id) }),
          ...(b.fix ? { cozum: b.fix } : {}),
          ...(b.url ? { adres: b.url } : {}),
        }),
      )
  },
}

export const SISTEM_KONTROLLERI: Kontrol[] = [zamanliYayin, zamanliYayinHatasi, namazVakti, namazKaynagi, isGecikti, geceDenetimi]
