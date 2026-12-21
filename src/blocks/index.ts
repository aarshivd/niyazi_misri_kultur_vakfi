// Sayfalar blokları (docs/06 → `pages`; docs/12 → "Yeni sayfalar ve bloklar"). Bileşenler görev 14'te blok klasörlerine eklenir.
import type { Block } from 'payload'
import { AnnouncementList } from './announcementList/config'
import { CallToAction } from './callToAction/config'
import { Cards } from './cards/config'
import { ContactBox } from './contactBox/config'
import { Faq } from './faq/config'
import { ImageText } from './imageText/config'
import { LessonList } from './lessonList/config'
import { PageHero } from './pageHero/config'
import { QuoteBlock } from './quote/config'
import { RichTextBlock } from './richText/config'
import { Steps } from './steps/config'

export const SAYFA_BLOKLARI: Block[] = [
  PageHero,
  RichTextBlock,
  ImageText,
  Cards,
  Steps,
  Faq,
  CallToAction,
  QuoteBlock,
  ContactBox,
  LessonList,
  AnnouncementList,
]
