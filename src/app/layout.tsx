import type { ReactNode } from 'react'

// Kök düzen yalnızca children döner; <html> her rota grubunda kendi düzeninde çizilir (next-intl kalıbı).
export default function RootLayout({ children }: { children: ReactNode }) {
  return children
}
