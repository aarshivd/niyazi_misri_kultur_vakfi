import { RichText } from '@/components/icerik/RichText'
import { Bolum } from '../Bolum'
import type { BlokProps } from '../baglam'

// Uzun metin (reference.css .prose): açık zeminde en çok 700 px tek sütun. Metin yoksa bölüm çizilmez.
export function RichTextBlogu({ blok, ctx, ceviriNotu }: BlokProps<'richText'>) {
  if (!blok.content || blok.content.text.length === 0) return null
  return (
    <Bolum ton="acik" dil={ctx.dil} ceviriNotu={ceviriNotu}>
      <RichText metin={blok.content} dil={ctx.dil} className="[&>:first-child]:mt-0" />
    </Bolum>
  )
}
