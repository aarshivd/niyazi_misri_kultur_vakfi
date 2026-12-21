import { hasLocale } from 'next-intl'
import { getRequestConfig } from 'next-intl/server'
import { getOverrides } from '@/lib/arayuz-metinleri'
import { ONTANIMLI_DIL, type Dil } from '@/lib/diller'
import { mesajYedegi, mesajlariBirlestir, type MesajAgaci } from '@/lib/mesajlar'
import { SAAT_DILIMI } from '@/lib/intl'
import { taslakKipi } from '@/lib/taslak'
import { routing } from './routing'

async function dilDosyasi(dil: Dil): Promise<MesajAgaci> {
  return (await import(`../messages/${dil}.json`)).default as MesajAgaci
}

// Mesajlar trÖntanımlı ← trDeğişiklik ← LÖntanımlı ← LDeğişiklik sırasıyla birleşir (docs/07, docs/12).
export default getRequestConfig(async ({ requestLocale }) => {
  const istenen = await requestLocale
  const locale: Dil = hasLocale(routing.locales, istenen) ? istenen : routing.defaultLocale

  // Taslak kipinde (panel oturumu + draftMode) arayüz metni değişikliklerinin taslakları okunur; önizleme taslak metni gösterir (docs/12).
  const diller = locale === ONTANIMLI_DIL ? [ONTANIMLI_DIL] : [ONTANIMLI_DIL, locale]
  const [trVarsayilan, dilVarsayilan, degisiklikler] = await Promise.all([
    dilDosyasi(ONTANIMLI_DIL),
    locale === ONTANIMLI_DIL ? undefined : dilDosyasi(locale),
    getOverrides(diller, { taslak: await taslakKipi() }),
  ])

  const messages = mesajlariBirlestir({
    trVarsayilan,
    trDegisiklik: degisiklikler[ONTANIMLI_DIL],
    dilVarsayilan,
    dilDegisiklik: locale === ONTANIMLI_DIL ? undefined : degisiklikler[locale],
  })
  // Yedek KODDAKİ öntanımlı metindir (o dilin metni, yoksa Türkçesi): panelden girilen bozuk bir değişiklik asla yedek olarak gösterilmez (docs/12 → "Dayanıklı gösterim" 8).
  const kodMesajlari = mesajlariBirlestir({ trVarsayilan, dilVarsayilan })

  return {
    locale,
    messages,
    timeZone: SAAT_DILIMI,
    // Ham anahtar adı hiçbir dilde görünmez: bulunamayan veya biçimlenemeyen mesajda koddaki öntanımlı metin (dilin kendisi, yoksa Türkçe), o da yoksa boş.
    getMessageFallback: ({ namespace, key }) => mesajYedegi(kodMesajlari, namespace ? `${namespace}.${key}` : key),
    onError: (hata) => {
      if (process.env.NODE_ENV === 'development') console.error(hata)
    },
  }
})
