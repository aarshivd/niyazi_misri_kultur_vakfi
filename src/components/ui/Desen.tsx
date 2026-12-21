import { useId } from 'react'

// reference.css .pat — koyu bölüm zemininde altın sekiz kollu yıldız örüntüsü, .07 opaklık. Üst öğe `relative` olmalı.
export function Desen({ acik = false }: { /** Sayfa başlığı (`.phero.patx .pat`): .08 opaklık. */ acik?: boolean }) {
  const kimlik = useId()
  return (
    <svg aria-hidden="true" className={`pointer-events-none absolute inset-0 size-full text-gold ${acik ? 'opacity-[.08]' : 'opacity-[.07]'}`}>
      <defs>
        <pattern id={kimlik} width="96" height="96" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="1">
            <path d="M48 10 59.3 21.3H75.3V37.3L86.6 48.6 75.3 59.9V75.9H59.3L48 87.2 36.7 75.9H20.7V59.9L9.4 48.6 20.7 37.3V21.3H36.7Z" />
            <circle cx="48" cy="48.6" r="9" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${kimlik})`} />
    </svg>
  )
}
