// Lexical zengin metindeki bağlantıları toplar (docs/12 → "Biçim ve tutarlılık": zengin metin bağlantıları da iç adres denetiminden
// geçer). Saf modül; Lexical paketine bağımlı değildir (JSON ağacını dolaşır).
export type MetinBaglantisi =
  | { tur: 'ozel'; url: string }
  | { tur: 'ic'; koleksiyon: string; kimlik: string | number }

type Dugum = {
  type?: string
  children?: Dugum[]
  fields?: { linkType?: string; url?: string; doc?: { relationTo?: string; value?: unknown } }
}

export function baglantilariTopla(lexical: unknown): MetinBaglantisi[] {
  const sonuc: MetinBaglantisi[] = []
  const koku = (lexical as { root?: Dugum } | null | undefined)?.root
  if (!koku) return sonuc
  const dolas = (d: Dugum) => {
    if (d.type === 'link' || d.type === 'autolink') {
      const f = d.fields ?? {}
      if (f.linkType === 'internal') {
        const deger = f.doc?.value
        const kimlik = typeof deger === 'object' && deger !== null ? (deger as { id?: string | number }).id : (deger as string | number | undefined)
        if (f.doc?.relationTo && kimlik !== undefined) sonuc.push({ tur: 'ic', koleksiyon: f.doc.relationTo, kimlik })
      } else if (typeof f.url === 'string' && f.url !== '') {
        sonuc.push({ tur: 'ozel', url: f.url })
      }
    }
    d.children?.forEach(dolas)
  }
  dolas(koku)
  return sonuc
}

// Zengin metnin düz metni: paragraflar satır sonuyla ayrılır; bağlantı adresleri de eklenir (metne yapıştırılmış bir harita bağlantısı da içerik
// kuralı denetiminden geçsin). Saf modül.
export function lexicalMetni(lexical: unknown): string {
  const koku = (lexical as { root?: Dugum & { text?: string } } | null | undefined)?.root
  if (!koku) return ''
  const parcalar: string[] = []
  const dolas = (d: Dugum & { text?: string }) => {
    if (typeof d.text === 'string') parcalar.push(d.text)
    if (typeof d.fields?.url === 'string') parcalar.push(d.fields.url)
    const cocuklar = d.children ?? []
    cocuklar.forEach((c) => dolas(c))
    // Blok düzeyindeki düğümlerden (paragraf, başlık, liste öğesi) sonra satır sonu.
    if (d.type === 'paragraph' || d.type === 'heading' || d.type === 'listitem' || d.type === 'quote') parcalar.push('\n')
  }
  dolas(koku)
  return parcalar.join('').trim()
}
