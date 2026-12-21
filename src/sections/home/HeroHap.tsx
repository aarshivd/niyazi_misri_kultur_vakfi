'use client'

import { useLocale, useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { acikIlkProgram } from '@/lib/kayit'
import { useSimdi } from './useSimdi'

// Ana gösterimdeki kayıt hapı (reference.css .hpill; yalnızca telefonda). Açık program saate bağlıdır (son başvuru anı geçince hap kalkar):
// ilk çizim sunucunun anıyla, bağlanınca tarayıcının şimdisiyle aynı saf fonksiyondan (`acikIlkProgram`) hesaplanır.
// İstemciye yalnızca bu dar alanlar gelir.
export type HeroHapProgrami = {
  key: 'kuran' | 'universite' | 'lise'
  tabLabel: string
  tabLabelLang: string
  status: string
  deadline: string | null
}

const AYRAC = String.fromCharCode(0xe000)

export function HeroHap({ programlar, an }: { programlar: HeroHapProgrami[]; an: string }) {
  const t = useTranslations('home.hero')
  const locale = useLocale()
  const simdi = useSimdi(an)
  const program = acikIlkProgram(programlar, simdi)
  if (!program) return null

  // Cümle mesajdan gelir; sekme adının yerine geçici bir ayraç konup parçalar ayrılır ki Türkçeye düşen ad kendi dil işaretiyle sarılabilsin.
  const [once = '', sonra = ''] = t('pill', { program: AYRAC }).split(AYRAC)
  const ad =
    program.tabLabelLang !== locale ? (
      <span lang={program.tabLabelLang}>{program.tabLabel}</span>
    ) : (
      program.tabLabel
    )

  return (
    <Link
      href={`/kayit-ve-iletisim?program=${program.key}#kayit`}
      className="relative mb-[22px] inline-flex h-[34px] max-w-full items-center gap-[9px] rounded-full border border-white/20 bg-[color-mix(in_srgb,var(--color-hero)_50%,transparent)] ps-3 pe-1.5 text-[13px] font-medium text-white backdrop-blur-[10px] before:absolute before:inset-x-0 before:-inset-y-1.5 before:content-[''] md:hidden"
    >
      <i
        aria-hidden="true"
        className="size-[7px] flex-none rounded-full bg-gold shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-gold)_25%,transparent)]"
      />
      <span className="min-w-0 truncate">
        {once}
        {ad}
        {sonra}
      </span>
      <b className="inline-flex h-6 flex-none items-center rounded-full bg-gold px-2.5 text-[12.5px] font-bold text-on-gold">
        {t('pillAction')}
      </b>
    </Link>
  )
}
