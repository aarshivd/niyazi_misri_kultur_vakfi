import { tekilIcerikErisimi } from '@/access/icerik'
import { dizi, metin, uzunMetin } from '@/fields/ortak'
import { simgeAlani } from './AboutPage'
import { tekilKayit } from './tekil-kayit'

// docs/06 → `risale-page` · Risale-i Nur tanıtım sayfası. Risale-i Nur metni yayımlanmaz; yalnızca tanıtım ve kaynaklı kısa alıntı
// (telif 31.12.2030'a kadar; docs/05). Bölüm başlıkları ve eyebrow'lar arayüz metnidir.
export const RisalePage = tekilKayit({
  slug: 'risale-page',
  etiket: 'Risale-i Nur sayfası',
  grup: 'Vakıf',
  erisim: tekilIcerikErisimi,
  etkiHedefi: 'risale-page',
  alanlar: [
    uzunMetin('risale-page.heroLead', { name: 'heroLead', label: 'Başlık altı giriş', localized: true }),
    { name: 'whatIs', label: 'Risale-i Nur nedir?', type: 'richText', localized: true, admin: { description: 'Risale-i Nur\'u ilk kez tanıyanlar için kısa tanıtım; telifli eser metni yazılmaz.' } },
    dizi('risale-page.facts', {
      name: 'facts',
      label: 'Bilgi kutusu',
      fields: [
        simgeAlani({ zorunlu: false, aciklama: 'Boşsa sıraya göre öntanımlı simge (kişi, takvim, kitap, kandil) kullanılır.' }),
        metin('risale-page.facts.label', { name: 'label', label: 'Etiket', required: true, localized: true }),
        metin('risale-page.facts.value', { name: 'value', label: 'Değer', required: true, localized: true }),
      ],
    }),
    uzunMetin('risale-page.topicsLead', { name: 'topicsLead', label: 'İçerik bölümü girişi', localized: true }),
    dizi('risale-page.topics', {
      name: 'topics',
      label: 'İçerik konuları',
      fields: [
        simgeAlani(),
        metin('risale-page.topics.title', { name: 'title', label: 'Başlık', required: true, localized: true }),
        uzunMetin('risale-page.topics.text', { name: 'text', label: 'Metin', required: true, localized: true }),
      ],
    }),
    { name: 'bio', label: 'Bediüzzaman Said Nursî', type: 'richText', localized: true, admin: { description: 'Bediüzzaman Said Nursî\'nin kısa hayat tanıtımı.' } },
    dizi('risale-page.lifeEvents', {
      name: 'lifeEvents',
      label: 'Hayat çizelgesi',
      fields: [
        metin('risale-page.lifeEvents.year', { name: 'year', label: 'Yıl', required: true }),
        metin('risale-page.lifeEvents.text', { name: 'text', label: 'Olay', required: true, localized: true }),
      ],
    }),
    uzunMetin('risale-page.historyLead', { name: 'historyLead', label: 'Tarihçe girişi', localized: true }),
    dizi('risale-page.history', {
      name: 'history',
      label: 'Nasıl yazıldı ve yayıldı (tarihçe)',
      fields: [
        simgeAlani({ zorunlu: false, aciklama: 'Boşsa konum simgesi kullanılır.' }),
        metin('risale-page.history.years', { name: 'years', label: 'Yıllar', required: true }),
        metin('risale-page.history.place', { name: 'place', label: 'Yer', localized: true }),
        metin('risale-page.history.title', { name: 'title', label: 'Başlık', required: true, localized: true }),
        uzunMetin('risale-page.history.text', { name: 'text', label: 'Metin', required: true, localized: true }),
      ],
    }),
    uzunMetin('risale-page.sourcesNote', { name: 'sourcesNote', label: 'Kaynak notu', localized: true }),
    uzunMetin('risale-page.startersTip', { name: 'startersTip', label: 'Başlangıç önerisi', localized: true }),
    dizi('risale-page.joinSteps', {
      name: 'joinSteps',
      label: 'Bir derse katılın adımları',
      fields: [
        metin('risale-page.joinSteps.title', { name: 'title', label: 'Başlık', required: true, localized: true }),
        uzunMetin('risale-page.joinSteps.text', { name: 'text', label: 'Metin', required: true, localized: true }),
      ],
    }),
  ],
})
