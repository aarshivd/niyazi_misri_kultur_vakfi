import type { Field } from 'payload'
import { yoneticiYazarErisimi } from '@/access/icerik'
import { gorselAlani, icAdresAlani } from '@/fields/alanlar'
import { dizi, metin } from '@/fields/ortak'
import { bolumleriNormallestir, yuvaKonumuKancasi } from '@/hooks/gorunum'
import { BOLUMLER, BOLUM_ADLARI } from '@/lib/ana-sayfa-bolumleri'
import { aciklama, sayiSiniri, type GorselKullanimi } from '@/lib/icerik-sinirlari'
import { tekilKayit } from './tekil-kayit'

const KONUM_SECENEKLERI = [
  { label: 'Tasarımdaki konum', value: 'tasarim' },
  { label: 'Görselin odak noktası', value: 'odak' },
]

// Postgres tanımlayıcı sınırı (63 karakter): iç içe sürüm tablosunda seçim adı taşardı; yuva başına kısa, benzersiz ad verilir.
function konumAlani(enumName?: string): Field {
  return {
    name: 'position',
    label: 'Görsel konumu',
    type: 'select',
    ...(enumName ? { enumName } : {}),
    defaultValue: 'tasarim',
    options: KONUM_SECENEKLERI,
    admin: {
      description:
        'Tasarımdaki konum onaylı kırpmadır. Başka bir görsel seçilince konum görselin odak noktasına ayarlanır; odak noktasını Medya\'dan değiştirebilirsiniz.',
    },
  }
}

function yuva(ad: string, etiket: string, kullanim: GorselKullanimi, kisa: string): Field {
  return {
    name: ad,
    label: etiket,
    type: 'group',
    fields: [gorselAlani(kullanim, { name: 'image', label: 'Görsel', required: true }), konumAlani(`enum_yuva_${kisa}_konum`)],
  }
}

function altBilgiSutunu(ad: 'about' | 'programs', etiket: string): Field {
  return {
    ...dizi(ad === 'about' ? 'appearance.footerLinks.about' : 'appearance.footerLinks.programs', {
      name: ad,
      label: etiket,
      fields: [
        metin('appearance.footerLinks.label', {
          name: 'label',
          label: 'Bağlantı yazısı (isteğe bağlı)',
          localized: true,
          admin: {
            description: 'Boşsa yazı adresten otomatik gelir ve beş dilde çevrilmiş olur. Yazarsanız yalnızca o dilde geçerlidir. Önerilen 22, en fazla 28 karakter.',
            components: { Description: '/panel/bilesenler/FooterLabelHint#FooterLabelHint' },
          },
        }),
        icAdresAlani({ name: 'href', label: 'Adres', required: true }),
      ],
    }),
  }
}

// docs/06 → `appearance` · Görünüm ve düzen (yalnızca yönetici yazar; editör okur; çevirmen göremez)
export const Appearance = tekilKayit({
  slug: 'appearance',
  etiket: 'Görünüm ve düzen',
  grup: 'Site',
  erisim: yoneticiYazarErisimi,
  etkiHedefi: 'appearance',
  beforeValidate: [bolumleriNormallestir],
  beforeChange: [yuvaKonumuKancasi],
  alanlar: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Marka',
          fields: [
            gorselAlani('logo', { name: 'logo', label: 'Logo', required: true, description: 'SVG (en iyisi) veya PNG; üst çubukta, menüde ve alt bilgide görünür. PNG ise uzun kenar en az 512 piksel.' }),
            {
              name: 'showBrandText',
              label: 'Logonun yanında marka yazısını göster',
              type: 'checkbox',
              defaultValue: true,
              admin: { description: 'Logo zaten yazı içeriyorsa kapatın. Marka yazısının metni Arayüz metinleri\'nden değişir (brand.line1, brand.line2).' },
            },
            gorselAlani('uygulamaSimgesi', { name: 'appIcon', label: 'Uygulama simgesi', description: 'Ana ekran ve tarayıcı sekmesi simgesi: kare PNG, en az 512 × 512. Boşsa paketle gelen simge kullanılır.' }),
            gorselAlani('paylasimGorseli', { name: 'shareImage', label: 'Paylaşım görseli', description: 'WhatsApp ve sosyal medyada bağlantı kartında görünür: 1200 × 630. Boşsa paketle gelen görsel kullanılır.' }),
            // Marka yazısı bir arayüz metnidir; düğme ilgili Arayüz metinleri kaydını açar (yalnızca yönetici). Önizleme formdaki seçili görsellerle çizilir.
            { name: 'markaYazisiBaglantisi', type: 'ui', admin: { components: { Field: '/panel/bilesenler/BrandTextLink#BrandTextLink' } } },
            { name: 'markaOnizlemesi', type: 'ui', admin: { components: { Field: '/panel/bilesenler/BrandPreview#BrandPreview' } } },
          ],
        },
        {
          label: 'Tema',
          fields: [
            {
              name: 'theme',
              label: 'Renk teması',
              type: 'select',
              required: true,
              defaultValue: 'zumrut',
              options: [
                { label: 'Zümrüt (onaylı, öntanımlı)', value: 'zumrut' },
                { label: 'Lacivert', value: 'lacivert' },
                { label: 'Kömür', value: 'komur' },
              ],
              admin: {
                description: 'Yalnızca koyu zemin tonları değişir; altın vurgu, açık bölümler ve yazı renkleri aynı kalır.',
                components: { Field: '/panel/bilesenler/ThemePicker#ThemePicker' },
              },
            },
            {
              name: 'heroTone',
              label: 'Ana gösterim tonu',
              type: 'select',
              required: true,
              defaultValue: 'gunbatimi',
              options: [
                { label: 'Gün batımı (onaylı, öntanımlı)', value: 'gunbatimi' },
                { label: 'Mavi saat', value: 'mavisaat' },
              ],
              admin: {
                description: 'Söz kartının camını değiştirir. Mavi saat, mavi saatte çekilmiş bir fotoğrafla en iyi görünür.',
                components: { Field: '/panel/bilesenler/ThemePicker#ThemePicker' },
              },
            },
          ],
        },
        {
          label: 'Ana gösterim',
          fields: [
            {
              name: 'hero',
              label: 'Ana gösterim',
              type: 'group',
              fields: [
                gorselAlani('anaGosterim', { name: 'image', label: 'Görsel', required: true }),
                konumAlani(),
                {
                  name: 'overlay',
                  label: 'Örtü koyuluğu',
                  type: 'number',
                  defaultValue: sayiSiniri('appearance.hero.overlay').onerilen,
                  min: sayiSiniri('appearance.hero.overlay').enAz,
                  max: sayiSiniri('appearance.hero.overlay').enFazla,
                  admin: {
                    step: sayiSiniri('appearance.hero.overlay').adim,
                    description: aciklama('appearance.hero.overlay'),
                    components: { Field: '/panel/bilesenler/OverlaySlider#OverlaySlider' },
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'Sayfa görselleri',
          fields: [
            {
              name: 'pageImages',
              label: 'Sayfa görselleri',
              type: 'group',
              fields: [
                yuva('aboutHero', 'Vakfımız sayfa başlığı', 'sayfaBasligi', 'hakkinda'),
                yuva('programsHero', 'Programlar sayfa başlığı', 'sayfaBasligi', 'programlar'),
                yuva('madrasasHero', 'Medreseler sayfa başlığı', 'sayfaBasligi', 'medreseler'),
                yuva('registrationHero', 'Kayıt ve İletişim sayfa başlığı', 'sayfaBasligi', 'kayit'),
                yuva('risaleImage', 'Risale-i Nur görseli', 'bolumZemini', 'risale'),
                yuva('homeLessonsImage', 'Ana sayfa ders bölümü zemini', 'bolumZemini', 'dersler'),
                yuva('filmImage', 'Tanıtım filmi kartı', 'bolumZemini', 'film'),
                yuva('bandImage', 'Geniş bant ve çağrı kutusu zemini', 'bolumZemini', 'bant'),
                yuva('registrationCtaImage', 'Kayıt ve İletişim · medrese çağrı kutusu', 'bolumZemini', 'kayitcta'),
              ],
            },
          ],
        },
        {
          label: 'Ana sayfa bölümleri',
          fields: [
            { name: 'siraSifirla', type: 'ui', admin: { components: { Field: '/panel/bilesenler/ResetToDefault#ResetToDefault' }, custom: { hedef: 'appearance.homeSections' } } },
            {
              name: 'homeSections',
              label: 'Ana sayfa bölümleri',
              type: 'array',
              minRows: BOLUMLER.length,
              maxRows: BOLUMLER.length,
              admin: {
                description:
                  'Ana gösterimden sonraki yedi bölümün sırası ve görünürlüğü. Satırları sürükleyerek sıralayın. Kayıtlar ve duyurular, Haftalık program ve Medreselerimiz kapatılamaz; ilk görünür bölüm koyu zeminli olmalıdır.',
                isSortable: true,
                components: { RowLabel: '/panel/bilesenler/SectionRowLabel#SectionRowLabel' },
              },
              fields: [
                {
                  name: 'section',
                  label: 'Bölüm',
                  type: 'select',
                  required: true,
                  options: BOLUMLER.map((b) => ({ label: BOLUM_ADLARI[b], value: b })),
                  admin: { description: 'Ana sayfadaki bölüm; sıra bu listedeki sıradır.', readOnly: true },
                },
                { name: 'visible', label: 'Görünür', type: 'checkbox', defaultValue: true, admin: { description: 'İşaretlenmezse bölüm ana sayfada gösterilmez.' } },
              ],
            },
          ],
        },
        {
          label: 'Alt bilgi',
          fields: [
            {
              name: 'footerLinks',
              label: 'Alt bilgi bağlantıları',
              type: 'group',
              admin: { description: 'İletişim sütunu ve sosyal bağlantılar Site ayarları\'ndan, yasal bağlantılar Diller ve yasal metinler\'den gelir.' },
              fields: [altBilgiSutunu('about', 'Vakfımız sütunu'), altBilgiSutunu('programs', 'Programlar sütunu')],
            },
          ],
        },
      ],
    },
    // "Varsayılana dön" (yalnızca yönetici): kenar çubuğunda; Görünüm ve düzen'i taslak olarak paket varsayılanına döndürür.
    { name: 'varsayilanaDon', type: 'ui', admin: { position: 'sidebar', components: { Field: '/panel/bilesenler/ResetToDefault#ResetToDefault' } } },
  ],
})
