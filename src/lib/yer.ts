// Yer etiketi (docs/04-sayfalar/00-ortak-bilesenler.md → "Ortak hesaplar"): dersin `placeText` alanı doluysa o metin ("Malatya geneli");
// değilse medrese adı + " · " + ilçe adı. Medrese adı ilçe adını zaten içeriyorsa yalnızca ad yazılır; medresesi boş ders → yalnızca `placeText`.
import { aramaMetni } from './normalize'

type YerelMetin = { text: string }

export type YerGirdisi = {
  placeText: YerelMetin | null
  madrasa: { name: YerelMetin; districtName: string } | null
}

export function placeLabel(ders: YerGirdisi): string | null {
  const metin = ders.placeText?.text.trim()
  if (metin) return metin
  const medrese = ders.madrasa
  if (!medrese) return null
  const ad = medrese.name.text.trim()
  if (!ad) return null
  const ilce = medrese.districtName.trim()
  if (!ilce || aramaMetni(ad).includes(aramaMetni(ilce))) return ad
  return `${ad} · ${ilce}`
}
