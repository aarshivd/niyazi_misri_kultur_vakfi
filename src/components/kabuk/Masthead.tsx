import { getTranslations } from 'next-intl/server'
import { LanguageMenu } from '@/components/LanguageMenu'
import { Button } from '@/components/ui/Button'
import { anaSayfaDuzeni } from '@/lib/ana-sayfa-duzeni'
import type { Dil } from '@/lib/diller'
import type { PublicAyarlar, PublicGorunum, PublicVakitGunu } from '@/lib/public-dto'
import { MenuDugmesi } from './MenuDugmesi'
import { Marka } from './Marka'
import { NavLinks } from './NavLinks'
import { PrayerChip } from './PrayerStrip'
import { SearchDugmesi } from './SearchDugmesi'
import { TopStrip } from './TopStrip'
import { KAYIT_ADRESI } from './ogeler'

type Props = {
  gorunum: PublicGorunum
  ayarlar: PublicAyarlar
  diller: readonly Dil[]
  vakitler: readonly PublicVakitGunu[]
}

// reference.css .masthead = .tb + .hdr. Masaüstünde sayfa başlığının üstünde saydam ve mutlak konumlu; telefonda yapışkan 60 px buzlu cam.
export async function Masthead({ gorunum, ayarlar, diller, vakitler }: Props) {
  const t = await getTranslations('header')
  const logoUrl = `${gorunum.logo.url}?v=${gorunum.logo.version}`
  const vecizeAcik = anaSayfaDuzeni(gorunum.homeSections).vakitBagli
  return (
    <div className="sticky top-0 z-30 bg-[rgb(var(--masthead-rgb)/.78)] backdrop-blur-[16px] backdrop-saturate-[1.4] md:absolute md:inset-x-0 md:bg-transparent md:backdrop-blur-none md:backdrop-saturate-100">
      <TopStrip topStrip={ayarlar.topStrip} vakitler={vakitler} />
      {/* reference.css .hdr: telefonda içerik 60 px + .masthead'in 1 px alt kenarlığı (toplam 61 px; tasarım görüntülerinde ölçüldü) */}
      <header data-kabuk="ust-cubuk" className="border-b border-white/8 md:border-b-0">
        <div className="wrap flex min-h-[60px] items-center gap-2.5 md:min-h-[104px] md:gap-[30px]">
          <Marka logoUrl={logoUrl} yaziGoster={gorunum.showBrandText} yer="ust" />
          <NavLinks />
          <div className="ms-auto flex items-center gap-3.5 lg:ms-0">
            <PrayerChip gunler={vakitler} bolumVar={vecizeAcik} />
            <LanguageMenu diller={diller} />
            <SearchDugmesi />
            <Button href={KAYIT_ADRESI} size="sm" className="max-md:hidden">
              {t('register')}
            </Button>
            <MenuDugmesi />
          </div>
        </div>
      </header>
    </div>
  )
}
