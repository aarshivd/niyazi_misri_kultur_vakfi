// Ana sayfa bölüm 3 · Kayıtlar ve duyurular (#kayit, açık zemin + sis): sol kayıt kartı, sağ son duyurular (docs/04-sayfalar/01 → 3).
import { getTranslations } from 'next-intl/server'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { cn } from '@/lib/cn'
import { guvenliBolum } from '@/lib/guvenli-bolum'
import { duyurular as duyurulariOku, programlar as programlariOku } from '@/lib/queries'
import { varsayilanGorselYolu } from '@/lib/varsayilanlar'
import { BOLUM_SINIFI, ILK_BOLUM_SINIFI, type HomeCtx } from './baglam'
import { KayitKarti } from './KayitKarti'
import { programKartiVerisi } from './kayit-yardimcilari'
import { SonDuyurular } from './SonDuyurular'

// reference.css .h-gunbatimi .feat-ph / .h-mavisaat .feat-ph: programın görseli yoksa ana gösterim tonuna göre tasarım görseli
const VARSAYILAN_KART_GORSELI = {
  gunbatimi: { dosya: 'hero-mavi.webp', konum: '62% 38%' },
  mavisaat: { dosya: 'hero-malatya.webp', konum: '66% 40%' },
} as const

export async function HomeRegistration(ctx: HomeCtx) {
  const secenek = { dil: ctx.dil, taslak: ctx.taslak }
  const [programlar, duyurular] = await Promise.all([
    guvenliBolum('kayit-programlari', () => programlariOku(secenek)),
    guvenliBolum('son-duyurular', () => duyurulariOku(secenek, { limit: 4 })),
  ])
  const programVarMi = (programlar?.length ?? 0) > 0
  const duyuruVarMi = (duyurular?.length ?? 0) > 0
  // Ne kayıt programı ne duyuru varsa (ya da okunamadıysa) bölüm hiç çizilmez.
  if (!programVarMi && !duyuruVarMi) return null

  const t = await getTranslations('home.registration')
  const tWa = await getTranslations('whatsapp')
  const tBolge = await getTranslations('regions')

  const kartlar = (programlar ?? []).map((p) =>
    programKartiVerisi(
      p,
      ctx.ayarlar.contact,
      // Hazır mesaj: bölge olarak varsayılan iletişim noktasının bölgesi (Merkez)
      tWa('register', { program: p.tabLabel.text, bolge: tBolge('merkezShort') }),
    ),
  )
  const varsayilan = VARSAYILAN_KART_GORSELI[ctx.gorunum.heroTone]

  return (
    <section
      id="kayit"
      aria-labelledby="kayit-baslik"
      className={cn(BOLUM_SINIFI, 'scroll-mt-24 bg-mist text-ink', ctx.ilk ? ILK_BOLUM_SINIFI : '')}
    >
      {/* .mist-bg: sis fotoğrafı + açık örtü (reference.css .mist-bg, .mist-bg::after) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[url(/textures/sis.webp)] bg-cover bg-center bg-no-repeat after:absolute after:inset-0 after:bg-[linear-gradient(180deg,rgba(234,240,245,.35),rgba(226,234,240,.62))] after:content-['']"
      />
      <div className="wrap">
        <SectionHeader
          tone="light"
          eyebrow={t('eyebrow')}
          title={t('title')}
          intro={t('lead')}
          titleId="kayit-baslik"
        />
        <div
          className={cn(
            'relative grid grid-cols-1 items-stretch gap-7',
            programVarMi && duyuruVarMi && 'lg:grid-cols-[minmax(0,1.72fr)_minmax(0,1fr)]',
          )}
        >
          {programVarMi && (
            <KayitKarti
              programlar={kartlar}
              anISO={ctx.an.toISOString()}
              varsayilanGorsel={{ url: varsayilanGorselYolu(varsayilan.dosya), konum: varsayilan.konum }}
            />
          )}
          {duyuruVarMi || !programVarMi ? <SonDuyurular duyurular={duyurular ?? []} dil={ctx.dil} /> : null}
        </div>
      </div>
    </section>
  )
}
