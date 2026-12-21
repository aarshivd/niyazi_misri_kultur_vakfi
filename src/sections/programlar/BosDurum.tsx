// reference.css `.empty`: kesik çizgili boş durum kutusu (koyu zeminde).
import type { ReactNode } from 'react'

export function BosDurum({ children }: { children: ReactNode }) {
  return (
    <p className="col-span-full rounded-3xl border border-dashed border-white/24 p-11 text-center text-white/80 wrap-anywhere">
      {children}
    </p>
  )
}
