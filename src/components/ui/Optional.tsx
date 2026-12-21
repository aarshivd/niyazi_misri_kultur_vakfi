import type { ReactNode } from 'react'

/** Boş sayılanlar: null, undefined, boş / yalnızca boşluk metin, boş dizi, NaN. */
export function bosMu(deger: unknown): boolean {
  if (deger === null || deger === undefined) return true
  if (typeof deger === 'string') return deger.trim() === ''
  if (typeof deger === 'number') return Number.isNaN(deger)
  if (Array.isArray(deger)) return deger.length === 0
  return false
}

/**
 * Dayanıklı gösterim (docs/12): isteğe bağlı alan boşsa öğeyi hiç çizmez ("undefined" görünmez).
 * `<Optional value={medrese.phone}>{(tel) => <a href={`tel:${tel}`}>{tel}</a>}</Optional>`
 */
export function Optional<T>({
  value,
  children,
}: {
  value: T | null | undefined
  children: (deger: NonNullable<T>) => ReactNode
}) {
  if (bosMu(value)) return null
  return <>{children(value as NonNullable<T>)}</>
}
