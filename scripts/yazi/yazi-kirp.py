# Sitenin yazı tiplerini kırpar (görev 20, Lighthouse performansı): `src/app/(frontend)/yazi/*.woff2` bu betikle üretilir; `globals.css` → `@font-face` bunları kullanır.
# `next/font/google` KULLANILMAZ: Google'ın dosyaları büyüktü (ör. Inter latin-ext 85 KB yalnızca birkaç Türkçe harf için iniyordu) ve derleme internete bağlıydı.
# Tek seferlik GELİŞTİRME aracıdır, çalışma zamanı bağımlılığı değildir: `python -m pip install fonttools brotli` (kayıt projeye girmez). Hepsi OFL-1.1.
# Kaynaklar:
#   Inter, Amiri: geliştirme bağımlılıkları (`@fontsource-variable/inter`, `@fontsource/amiri`), node_modules'ta var.
#   Noto Sans Arabic, Playfair Display: projeye EKLENMEZ; bir kez indirilip açılır (npm pack @fontsource-variable/noto-sans-arabic; npm pack @fontsource-variable/playfair-display; tar -xzf *.tgz)
#   ve `<paket>/files` klasörleri `NOTO_KAYNAK` ve `PLAYFAIR_KAYNAK` ortam değişkenleriyle verilir (verilmeyen adım atlanır).
# Üretilenler (ağırlık = değişken eksen aralığı):
#   inter-latin / inter-latin-ext         latin aynen · Latin Extended-A (U+0100–017F; Google'ın latin-ext'i 85 KB) · 400–900
#   playfair[-italic]-latin / -latin-ext  latin aynen · Latin Extended-A · 400–700
#   noto-arabic                           Arapça parça aynen (harekeler, ayet işaretleri dahil) · 400–700 (Google: 166 KB → 90 KB)
#   noto-latin                            Basic Latin + Latin-1 · 400–900 (Arapça sayfada boşluk/rakam/noktalama/harf Inter'e düşmesin)
#   amiri-arabic-400|700                  aynen kopyalanır
#   amiri-latin-400|700                   yalnızca boşluk, rakam, noktalama (5 KB; Google: 20 KB). Latin harfler sıradaki yazı tipinden gelir.
# Başka Latin-ext harfleri (ör. Vietnamca) yedek yazı tipine düşer; `tests/unit/yazi-kapsami.test.ts` sitenin metinlerindeki her harfin kapsandığını doğrular.
# Kullanım (proje kökünden): python scripts/yazi/yazi-kirp.py
import os
import shutil
import sys

from fontTools import subset
from fontTools.varLib import instancer

HEDEF = os.path.join('src', 'app', '(frontend)', 'yazi')
EXT_A = 'U+0100-017F'
LATIN1 = 'U+0020-007E,U+00A0-00FF,U+2012-2015,U+2018-201E,U+2022,U+2026'
AMIRI_LATIN = 'U+0020-0040,U+00A0,U+00B7,U+2012-2015,U+2018-201E,U+2022,U+2026'


def uret(yol_giris: str, ad: str, unicodes: str | None, agirlik: tuple[int, int] | None) -> None:
    secenek = subset.Options()
    secenek.flavor = 'woff2'
    secenek.layout_features = ['*']
    secenek.notdef_outline = True
    secenek.name_IDs = ['*']
    font = subset.load_font(yol_giris, secenek)
    if unicodes:
        kirpici = subset.Subsetter(secenek)
        kirpici.populate(unicodes=subset.parse_unicodes(unicodes))
        kirpici.subset(font)
    if agirlik:
        instancer.instantiateVariableFont(font, {'wght': agirlik}, inplace=True)
    font.flavor = 'woff2'
    cikis = os.path.join(HEDEF, ad)
    font.save(cikis)
    print(f'{cikis}: {os.path.getsize(cikis)} bayt')


inter = os.path.join('node_modules', '@fontsource-variable', 'inter', 'files')
amiri = os.path.join('node_modules', '@fontsource', 'amiri', 'files')
if not os.path.isdir(inter) or not os.path.isdir(amiri):
    sys.exit('Önce `pnpm install` (@fontsource-variable/inter ve @fontsource/amiri geliştirme bağımlılıkları).')

uret(os.path.join(inter, 'inter-latin-wght-normal.woff2'), 'inter-latin.woff2', None, (400, 900))
uret(os.path.join(inter, 'inter-latin-ext-wght-normal.woff2'), 'inter-latin-ext.woff2', EXT_A, (400, 900))
for agirlik in ('400', '700'):
    shutil.copy(os.path.join(amiri, f'amiri-arabic-{agirlik}-normal.woff2'), os.path.join(HEDEF, f'amiri-arabic-{agirlik}.woff2'))
    uret(os.path.join(amiri, f'amiri-latin-{agirlik}-normal.woff2'), f'amiri-latin-{agirlik}.woff2', AMIRI_LATIN, None)

noto = os.environ.get('NOTO_KAYNAK')
if noto:
    uret(os.path.join(noto, 'noto-sans-arabic-arabic-wght-normal.woff2'), 'noto-arabic.woff2', None, (400, 700))
    uret(os.path.join(noto, 'noto-sans-arabic-latin-wght-normal.woff2'), 'noto-latin.woff2', LATIN1, (400, 900))
else:
    print('NOTO_KAYNAK verilmedi: Noto Sans Arabic adımı atlandı.')

playfair = os.environ.get('PLAYFAIR_KAYNAK')
if playfair:
    for stil, onek in (('normal', 'playfair'), ('italic', 'playfair-italic')):
        uret(os.path.join(playfair, f'playfair-display-latin-wght-{stil}.woff2'), f'{onek}-latin.woff2', None, (400, 700))
        uret(os.path.join(playfair, f'playfair-display-latin-ext-wght-{stil}.woff2'), f'{onek}-latin-ext.woff2', EXT_A, (400, 700))
else:
    print('PLAYFAIR_KAYNAK verilmedi: Playfair Display adımı atlandı.')
