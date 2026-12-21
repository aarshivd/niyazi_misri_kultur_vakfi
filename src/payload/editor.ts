// Zengin metin editörü (docs/06 → plugin/Lexical): başlık (h2–h3), liste, kalın, italik, bağlantı. Bağlantı alanında elle yazılan adres
// `https://` ile başlayan dış adres veya `adresler.ts` kurallarına uyan iç adres olmalıdır; iç bağlantı kayda bağlı kurulur.
import {
  BoldFeature,
  HeadingFeature,
  ItalicFeature,
  LinkFeature,
  OrderedListFeature,
  ParagraphFeature,
  UnorderedListFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'
import { adresDenetle } from '@/lib/adresler'

export const duzenleyici = lexicalEditor({
  features: () => [
    ParagraphFeature(),
    HeadingFeature({ enabledHeadingSizes: ['h2', 'h3'] }),
    BoldFeature(),
    ItalicFeature(),
    UnorderedListFeature(),
    OrderedListFeature(),
    LinkFeature({
      enabledCollections: ['pages', 'announcements'],
      // Varsayılan `url` alanının doğrulaması Türkçe karakter ve dil önekli iç adresleri tanımaz; kendi kurallarımızı uygularız.
      fields: ({ defaultFields }) =>
        defaultFields.map((alan) =>
          'name' in alan && alan.name === 'url'
            ? ({
                ...alan,
                validate: (deger: unknown) => {
                  if (typeof deger !== 'string' || deger === '') return true
                  const engel = adresDenetle(deger, { disAdres: true }).find((b) => b.seviye === 'engel')
                  return engel ? `${engel.mesaj}${engel.oneri ? ` ${engel.oneri}` : ''}` : true
                },
              } as typeof alan)
            : alan,
        ),
    }),
  ],
})
