import { jsonLdMetni } from '@/lib/json-ld'

// Yapısal veri betiği (schema.org). Sitedeki TEK `application/ld+json` çizicisidir (`tests/unit/kaynak-taramasi.test.ts` denetler);
// veri `lib/json-ld.ts` yardımcılarından gelir, `<` kaçırılır. Veri yoksa hiçbir şey çizilmez.
export function JsonLd({ veri }: { veri: object | null }) {
  if (!veri) return null
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdMetni(veri) }} />
}
