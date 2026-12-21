import { YONLU_SIMGELER, type IconAdi } from './icon-adlari'

type IconProps = {
  name: IconAdi
  /** Ölçüyü ezmek için (ör. düğmede `size-[19px]`). */
  className?: string
  /** Dolgulu simge (reference.css `.ico.fill`, ör. oynat). */
  fill?: boolean
}

// Süs simgesidir: erişilebilir ad, onu saran düğme/bağlantıdaki aria-label veya metindedir.
export function Icon({ name, className, fill }: IconProps) {
  const siniflar = [
    'ico',
    fill ? '[fill:currentColor] [stroke:none]' : '',
    YONLU_SIMGELER.includes(name) ? 'rtl:-scale-x-100' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <svg className={siniflar} aria-hidden="true" focusable="false">
      <use href={`/icons.svg#i-${name}`} />
    </svg>
  )
}
