# i18n/ · Arayüz metinleri

Bu dosyalar görev 03'te projede `src/messages/` klasörüne kopyalanır (next-intl); **bundan sonra doğruluk kaynağı `src/messages/`'tır**,
bu klasör güncellenmez. Yalnızca **arayüz metinleri** buradadır (menü, düğme, başlık, uyarı, boş durum). Duyuru, ders, medrese, eser gibi **içerik metinleri** Payload panelinde her dil için ayrı alanda tutulur.

| Dosya | Durum |
|---|---|
| `tr.json` | **Kaynak.** Tasarımdaki tüm arayüz metinleri birebir. Yeni anahtar önce buraya eklenir. |
| `ar.json` | Onaylı tasarımdaki Arapça metinler (Arapça ana sayfa ve menü örneği). Eksik anahtarları **taslak** olarak tamamlanır. **Anadili Arapça biri kontrol etmelidir.** |
| `en.json`, `ku.json`, `zza.json` | Boş. **Taslak** çeviri üretilir; vakfın anadil konuşuru kontrol eder. Kontrol edilmemiş dil yayına alınmaz (`docs/07-cok-dillilik-ve-rtl.md` → "Çeviri politikası"). |

Durum `src/messages/durum.json`'da tutulur: `{ "en": { "durum": "eksik|taslak|tamam", "kontrolBekleyen": ["anahtar.yolu"] } }`.

## Eksik çeviri davranışı

`src/i18n/request.ts` mesajları derin birleştirir: `messages = deepmerge(tr, <dil>)`. Böylece eksik anahtar hiçbir zaman ham anahtar
adı olarak görünmez; Türkçesi görünür. `pnpm ceviri:eksik` her dil için eksik anahtarları listeler. Yayından sonra yönetici bir metni
panelden değiştirebilir (Arayüz metinleri); değişiklikler bu dosyaları değiştirmez, birleştirmede araya girer
(`docs/12-yonetim-paneli.md` → "Arayüz metinleri").

## Yazım kuralları (ICU)

- Değişkenler süslü parantezle: `{name}`, `{program}`. Anahtar adları değiştirilmez, yalnızca değer çevrilir.
- Çoğul biçimler ICU sözdizimiyle: `{minutes, plural, one {…} other {# …}}` (Arapçada `zero/one/two/few/many/other`).
- Kesme işareti (`'`) yalnızca `{` veya `}` önünde özel anlam taşır; "Kur'an-ı Kerim" gibi kullanımlar güvenlidir.
  Bir değişkenin hemen önüne kesme işareti koymayın (`'{x}` yerine `’{x}` kullanın).
- Arapçada rakamlar Latin kalır (0–9); saat biçimi değişmez.
- Kurmancî ve Zazaca Latin harflidir; Türkçe yer adları (ilçe adları) değiştirilmeden bırakılabilir.

## Çeviri akışı

1. Editör içeriği Türkçe yayınlar (panelde dil: Türkçe).
2. Çevirmen panelde kendi dilini seçer, yerel alanları doldurur, "Çeviri durumu"nu `taslak` yapar.
3. Editör kontrol edip `tamam` yapar ve yayınlar. `tamam` olmayan dil o içerik için site haritasına ve `hreflang`'a girmez;
   sayfada "Bu içerik henüz çevrilmedi." notu çıkar.
4. Arayüz metinleri: `pnpm ceviri:eksik` eksik anahtarları listeler ; anadil konuşuru düzeltir,
   düzeltmeler `src/messages/<dil>.json`'a işlenir ve `durum.json`'da dil `tamam` yapılır.
