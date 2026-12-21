// Koyu marka zemini: uygulama simgesinin zemini, maskable boşlukları, manifest `background_color` / `theme_color` ve tarayıcı `themeColor`.
// CSS belirteci kullanılamayan bağlamlar (manifest, sharp ile üretilen PNG) için tek yerde durur; değer `theme.css` → `--color-night` (Zümrüt) ile
// aynıdır ve `tests/unit/kaynak-taramasi.test.ts` eşitliği denetler. Bileşenlerde bu sabit kullanılmaz; orada `bg-night` belirteci yazılır.
export const SIMGE_ZEMINI = '#0E1714'
