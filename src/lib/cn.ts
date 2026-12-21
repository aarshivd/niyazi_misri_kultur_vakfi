// Sınıf adlarını birleştirir; boş / false değerleri atar.
export function cn(...parcalar: Array<string | false | null | undefined>): string {
  return parcalar.filter(Boolean).join(' ')
}
