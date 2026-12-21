// Sayfalar uçtan uca testinin fikstürü: 11 bloğun hepsini taşıyan sayfa (REST gövdesi). `sayfalar-sira.spec.ts` kurar ve siler;
// görsel incelemede aynı fikstür betikle kurulabilir.
export const DILLER = ['tr', 'en', 'ar', 'ku', 'zza'] as const
export type Dil = (typeof DILLER)[number]

export const BASLIKLAR: Record<Dil, string> = {
  tr: 'E2E Bloklar Sayfası',
  en: 'E2E Blocks Page',
  ar: 'صفحة الاختبار',
  ku: 'Rûpela Ceribandinê',
  zza: 'Pelê Testî',
}
// Arapça çevirisi "taslak" (kontrol bekliyor): not görünmeli; öteki diller "tamam".
export const DURUMLAR: Record<Dil, 'tamam' | 'taslak'> = { tr: 'tamam', en: 'tamam', ar: 'taslak', ku: 'tamam', zza: 'tamam' }

const metinDugumu = (metin: string) => ({ type: 'text', text: metin, version: 1, format: 0, detail: 0, mode: 'normal', style: '' })
const dugum = (tur: string, ek: Record<string, unknown>) => ({ type: tur, version: 1, direction: 'ltr', format: '', indent: 0, ...ek })
export const lexical = (...bloklar: Record<string, unknown>[]) => ({ root: dugum('root', { children: bloklar }) })
export const paragraf = (metin: string) => dugum('paragraph', { children: [metinDugumu(metin)], textFormat: 0 })
export const baslik = (metin: string) => dugum('heading', { tag: 'h2', children: [metinDugumu(metin)] })

export type Gorsel = Record<string, number | string>

export function duzen(gorseller: Gorsel) {
  return [
    {
      blockType: 'pageHero',
      eyebrow: 'E2E',
      title: 'E2E Sayfa Başlığı',
      lead: 'Bu sayfa uçtan uca testle kuruldu.',
      background: 'photo',
      image: gorseller.hero,
      buttons: [
        { label: 'Programlar', href: '/programlar' },
        { label: 'Kayıt ve iletişim', href: '/kayit-ve-iletisim' },
      ],
    },
    { blockType: 'richText', content: lexical(baslik('E2E metin başlığı'), paragraf('Sade bir paragraf metni.')) },
    { blockType: 'quote', text: 'E2E söz metni.', source: 'E2E kaynak · Bir eser' },
    {
      blockType: 'cards',
      title: 'E2E kartlar',
      lead: 'Kartların giriş metni.',
      items: [
        { image: gorseller.kart1, title: 'E2E kart bir', text: 'Birinci kartın metni.', href: '/programlar' },
        { image: gorseller.kart2, title: 'E2E kart iki', text: 'İkinci kartın metni.' },
        { image: gorseller.kart3, title: 'E2E kart üç', text: 'Üçüncü kartın metni.' },
      ],
    },
    { blockType: 'lessonList', title: 'E2E dersler', limit: 3 },
    {
      blockType: 'steps',
      title: 'E2E adımlar',
      items: [
        { title: 'E2E adım bir', text: 'Birinci adım.' },
        { title: 'E2E adım iki', text: 'İkinci adım.' },
        { title: 'E2E adım üç', text: 'Üçüncü adım.' },
      ],
    },
    { blockType: 'contactBox', title: 'E2E iletişim' },
    {
      blockType: 'imageText',
      title: 'E2E görsel ve metin',
      content: lexical(paragraf('Görselin yanındaki metin.')),
      image: gorseller.yan,
      imageSide: 'start',
    },
    {
      blockType: 'faq',
      title: 'E2E sorular',
      items: [
        { question: 'E2E soru bir?', answer: 'E2E cevap bir.' },
        { question: 'E2E soru iki?', answer: 'E2E cevap iki.' },
      ],
    },
    { blockType: 'announcementList', title: 'E2E duyurular', limit: 3 },
    { blockType: 'callToAction', title: 'E2E çağrı bandı', text: 'Çağrı bandının metni.', action: 'whatsapp', buttonLabel: 'E2E yazın' },
  ]
}

