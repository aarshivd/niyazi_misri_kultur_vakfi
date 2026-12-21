// Sayfalar blokları: blok türü → bileşen. `blocks/index.ts` Payload yapılandırmasının parçasıdır ve site bileşenlerini çekmemelidir; bu dosya yalnızca site
// tarafındadır. Yeni blok türü eklenirse `lib/sayfa-bloklari.ts` ton tablosu, DTO şeması ve burası birlikte güncellenir (birim testi tabloyu denetler).
import type { PublicSayfa, PublicSayfaBlogu } from '@/lib/public-dto'
import { blokTonu } from '@/lib/sayfa-bloklari'
import { AnnouncementListBlogu } from './announcementList/Component'
import { CallToActionBlogu } from './callToAction/Component'
import { CardsBlogu } from './cards/Component'
import { ContactBoxBlogu } from './contactBox/Component'
import { FaqBlogu } from './faq/Component'
import { ImageTextBlogu } from './imageText/Component'
import { LessonListBlogu } from './lessonList/Component'
import { PageHeroBlogu } from './pageHero/Component'
import { QuoteBlogu } from './quote/Component'
import { RichTextBlogu } from './richText/Component'
import { StepsBlogu } from './steps/Component'
import type { SayfaBlokCtx } from './baglam'

type Ortak = { ctx: SayfaBlokCtx; sira: number; sonrakiTon: ReturnType<typeof blokTonu> | null; ceviriNotu: boolean }

function Blok({ blok, ...o }: { blok: PublicSayfaBlogu } & Ortak) {
  switch (blok.blockType) {
    case 'pageHero':
      return <PageHeroBlogu blok={blok} {...o} />
    case 'richText':
      return <RichTextBlogu blok={blok} {...o} />
    case 'imageText':
      return <ImageTextBlogu blok={blok} {...o} />
    case 'cards':
      return <CardsBlogu blok={blok} {...o} />
    case 'steps':
      return <StepsBlogu blok={blok} {...o} />
    case 'faq':
      return <FaqBlogu blok={blok} {...o} />
    case 'callToAction':
      return <CallToActionBlogu blok={blok} {...o} />
    case 'quote':
      return <QuoteBlogu blok={blok} {...o} />
    case 'contactBox':
      return <ContactBoxBlogu blok={blok} {...o} />
    case 'lessonList':
      return <LessonListBlogu blok={blok} {...o} />
    case 'announcementList':
      return <AnnouncementListBlogu blok={blok} {...o} />
  }
}

// Yayında ilk blok her zaman sayfa başlığıdır (yayın engeli). Yalnızca taslak önizlemesinde olmayabilir: o zaman sayfanın adıyla desenli başlık çizilir.
const YEDEK_BASLIK: Extract<PublicSayfaBlogu, { blockType: 'pageHero' }> = {
  blockType: 'pageHero',
  eyebrow: null,
  title: null,
  lead: null,
  background: 'pattern',
  image: null,
  buttons: [],
}

export function SayfaBloklari({ sayfa, ctx }: { sayfa: PublicSayfa; ctx: SayfaBlokCtx }) {
  // Sayfa başlığı yalnızca en üstte durur: sonraki başlık blokları (yayında zaten engel) ikinci `h1` üretmesin diye atılır.
  const ilkBaslikVar = sayfa.layout[0]?.blockType === 'pageHero'
  const bloklar = [
    ...(ilkBaslikVar ? [] : [YEDEK_BASLIK]),
    ...sayfa.layout.filter((b, sira) => b.blockType !== 'pageHero' || (ilkBaslikVar && sira === 0)),
  ]
  // Çeviri notu, başlıktan sonraki ilk bloğun başında görünür.
  const notluSira = bloklar.findIndex((b) => b.blockType !== 'pageHero')

  return (
    <>
      {bloklar.map((blok, sira) => {
        const sonraki = bloklar[sira + 1]
        return (
          <Blok
            key={sira}
            blok={blok}
            ctx={ctx}
            sira={sira}
            sonrakiTon={sonraki ? blokTonu(sonraki.blockType) : null}
            ceviriNotu={sayfa.ceviriNotu && sira === notluSira}
          />
        )
      })}
    </>
  )
}
