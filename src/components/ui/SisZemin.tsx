import { cn } from '@/lib/cn'

// reference.css .mist-bg — açık bölüm zemininde sis fotoğrafı ve üstünde açık örtü. Üst öğe `relative` olmalı; içerik (`.wrap`) bunun üstünde akar.
export function SisZemin({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "absolute inset-0 bg-[url('/textures/sis.webp')] bg-cover bg-center bg-no-repeat",
        "after:absolute after:inset-0 after:bg-[linear-gradient(180deg,rgba(234,240,245,.35),rgba(226,234,240,.62))] after:content-['']",
        className,
      )}
    />
  )
}
