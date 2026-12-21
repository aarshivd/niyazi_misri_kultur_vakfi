"""Build all canvas artboards (and local previews) from the shell + page fragments.
Usage: python3 -I build.py <scratchpad> preview|canvas
Heights for page boards come from site/heights.json (written by measure step)."""
import json, os, re, sys

ROOT = sys.argv[1]
MODE = sys.argv[2] if len(sys.argv) > 2 else 'preview'
SRC = os.path.join(ROOT, 'site/src')
shell = open(os.path.join(SRC, 'Main.src.html'), encoding='utf-8').read()
pages_css = open(os.path.join(SRC, 'pages.css'), encoding='utf-8').read()
shell = shell.replace('/*@@PAGES_CSS@@*/', pages_css)
HEIGHTS = {}
hp = os.path.join(ROOT, 'site/heights.json')
if os.path.exists(hp):
    HEIGHTS = json.load(open(hp))

# ---------------- maps ----------------
geo = json.load(open(os.path.join(ROOT, 'geo/malatya.json'), encoding='utf-8'))
LBL_ADJ = {'kale': (0, 4), 'doganyol': (-6, 2), 'battalgazi': (4, -2), 'yesilyurt': (-10, 6), 'puturge': (2, 6),
           'arguvan': (6, 0), 'yazihan': (6, 4), 'hekimhan': (0, 6), 'kuluncak': (6, 0), 'arapgir': (0, 6)}
PINS = ['battalgazi', 'yesilyurt', 'darende', 'akcadag', 'dogansehir', 'hekimhan']
order = sorted(geo['districts'].items(), key=lambda kv: kv[0])


def map_svg(interactive=True, highlight=None, pins=PINS):
    paths, labels, pg = [], [], []
    for key, d in order:
        if interactive:
            paths.append(f'<path class="d {{{{dc.{key}}}}}" d="{d["d"]}" onClick="{{{{dp.{key}}}}}"></path>')
        else:
            paths.append(f'<path class="d{" hl" if key == highlight else ""}" d="{d["d"]}"></path>')
    for key, d in order:
        cx, cy = d['c']
        dx, dy = LBL_ADJ.get(key, (0, 0))
        has_pin = key in pins
        labels.append(f'<text class="lbl" x="{cx + dx:.0f}" y="{cy + dy + (12 if has_pin else 4):.0f}">{d["name"]}</text>')
        if has_pin:
            r1, r2 = (13, 6) if (not interactive and key == highlight) else (10, 4.6)
            pg.append(f'<g transform="translate({cx + dx:.0f} {cy + dy - 12:.0f})"><circle class="pr" r="{r1}"></circle><circle class="pc" r="{r2}"></circle></g>')
    return (f'<svg viewBox="0 0 {geo["w"]} {geo["h"]}" aria-hidden="true" focusable="false">'
            f'<g>{"".join(paths)}</g><g>{"".join(pg)}</g><g>{"".join(labels)}</g></svg>')


MAP_I = map_svg(True)
shell = shell.replace('@@MAP@@', MAP_I)
MAPMINI = map_svg(False, 'battalgazi', ['battalgazi'])

# ---------------- sections ----------------
def block(name):
    m = re.search(r'<!--@s:' + name + r'-->.*?<!--@e:' + name + r'-->', shell, flags=re.S)
    return m.group(0)


HOME_SECTIONS = ['hero', 'risale', 'kayit', 'dersler', 'hizmetler', 'medreseler', 'akis', 'vecize']
start = shell.index('<!--@s:masthead-->')
end = shell.index('<!--@e:tabbar-->') + len('<!--@e:tabbar-->')
prefix, suffix = shell[:start], shell[end:]
B = {n: block(n) for n in ['masthead', 'footer', 'tabbar'] + HOME_SECTIONS}
PAGES = {k: open(os.path.join(SRC, 'pages', k + '.html'), encoding='utf-8').read() for k in
         ['vakfimiz', 'risale', 'programlar', 'medreseler', 'duyurular', 'detay', 'iletisim', 'home-ar']}
AR_PAIRS = json.load(open(os.path.join(SRC, 'ar.json'), encoding='utf-8'))


def to_ar(html):
    for tr, ar in AR_PAIRS:
        html = html.replace(tr, ar)
    return html.replace('<svg class="ico"><use href="#i-arrow"></use></svg>', '<svg class="ico rtl-flip"><use href="#i-arrow"></use></svg>')

LINKS = {
    'd': {'HOME': 'Main', 'VAKIF': 'Vakfimiz', 'RISALE': 'Risale-i-Nur', 'PROG': 'Programlar', 'MED': 'Medreseler', 'DUYURU': 'Duyurular', 'DETAY': 'Duyuru-Detay', 'KAYIT': 'Iletisim', 'ILETISIM': 'Iletisim'},
    'p': {'HOME': 'Telefon-Tam', 'VAKIF': 'T-Vakfimiz', 'RISALE': 'T-Risale-i-Nur', 'PROG': 'T-Programlar', 'MED': 'T-Medreseler', 'DUYURU': 'T-Duyurular', 'DETAY': 'T-Duyuru-Detay', 'KAYIT': 'T-Iletisim', 'ILETISIM': 'T-Iletisim'},
}
NAVKEYS = ['HOME', 'VAKIF', 'RISALE', 'PROG', 'MED', 'DUYURU', 'KAYIT', 'ILETISIM']

# file, title, w, h ('auto' = measured), content, nav, tab, init, family, page(canvas)
D, P = 'd', 'p'
BOARDS = [
    ('Main', 'Ana sayfa', 1440, 'auto', 'home', 'HOME', 'home', {}, D),
    ('Vakfimiz', 'Vakfımız', 1440, 'auto', 'vakfimiz', 'VAKIF', '', {}, D),
    ('Risale-i-Nur', 'Risale-i Nur', 1440, 'auto', 'risale', 'RISALE', '', {}, D),
    ('Programlar', 'Programlar', 1440, 'auto', 'programlar', 'PROG', 'prog', {}, D),
    ('Programlar-Detay', 'Programlar · ders ayrıntısı', 1440, 900, 'programlar', 'PROG', 'prog', {'lesson': 'l2'}, D),
    ('Medreseler', 'Medreseler', 1440, 'auto', 'medreseler', 'MED', 'med', {}, D),
    ('Medreseler-Panel', 'Medreseler · medrese ayrıntısı (yan panel)', 1440, 900, 'medreseler', 'MED', 'med', {'medrese': 'merkez'}, D),
    ('Duyurular', 'Duyurular', 1440, 'auto', 'duyurular', 'DUYURU', '', {}, D),
    ('Duyuru-Detay', 'Duyuru ayrıntısı', 1440, 'auto', 'detay', 'DUYURU', '', {}, D),
    ('Iletisim', 'Kayıt ve İletişim', 1440, 'auto', 'iletisim', 'ILETISIM', 'kayit', {}, D),
    ('Telefon-Tam', 'Telefon · ana sayfa 1/2', 390, 'auto', 'home:a', 'HOME', 'home', {}, P),
    ('Telefon-Tam-2', 'Telefon · ana sayfa 2/2', 390, 'auto', 'home:b', 'HOME', 'home', {}, P),
    ('Telefon-Ana', 'Telefon · ana ekran', 390, 844, 'home', 'HOME', 'home', {}, P),
    ('Telefon-Menu', 'Telefon · alttan açılan menü', 390, 844, 'home', 'HOME', 'home', {'menu': True}, P),
    ('Telefon-Vakit', 'Telefon · ayet, hadis ve vakitler', 390, 844, 'home:vecize', 'HOME', 'home', {}, P),
    ('Telefon-AR', 'Telefon · Arapça ana sayfa', 390, 'auto', 'home-ar', 'HOME', 'home', {'lang': 'ar'}, P),
    ('Telefon-AR-Menu', 'Telefon · Arapça menü', 390, 844, 'home-ar', 'HOME', 'home', {'lang': 'ar', 'menu': True}, P),
    ('T-Vakfimiz', 'Telefon · Vakfımız', 390, 'auto', 'vakfimiz', 'VAKIF', '', {}, P),
    ('T-Risale-i-Nur', 'Telefon · Risale-i Nur', 390, 'auto', 'risale', 'RISALE', '', {}, P),
    ('T-Programlar', 'Telefon · Programlar', 390, 'auto', 'programlar', 'PROG', 'prog', {}, P),
    ('T-Ders-Detay', 'Telefon · ders ayrıntısı', 390, 844, 'programlar', 'PROG', 'prog', {'lesson': 'l5'}, P),
    ('T-Medreseler', 'Telefon · Medreseler', 390, 'auto', 'medreseler', 'MED', 'med', {}, P),
    ('T-Medrese-Panel', 'Telefon · medrese ayrıntısı (alttan açılan)', 390, 844, 'medreseler', 'MED', 'med', {'medrese': 'merkez'}, P),
    ('T-Duyurular', 'Telefon · Duyurular', 390, 'auto', 'duyurular', 'DUYURU', '', {}, P),
    ('T-Duyuru-Detay', 'Telefon · duyuru ayrıntısı', 390, 'auto', 'detay', 'DUYURU', '', {}, P),
    ('T-Iletisim', 'Telefon · Kayıt ve İletişim', 390, 'auto', 'iletisim', 'ILETISIM', 'kayit', {'kprog': 'universite'}, P),
]

names = sorted(set(re.findall(r'@@([a-z0-9-]+)@@', shell + ''.join(PAGES.values()))))
if MODE == 'preview':
    amap = {n: f'../../../img/web/{n}.webp' for n in names}
else:
    amap = json.load(open(os.path.join(ROOT, 'img/assets.json'), encoding='utf-8'))
missing = [n for n in names if n not in amap]
if missing:
    sys.exit('missing assets: ' + ', '.join(missing))


def body_for(content):
    if content == 'home':
        return B['masthead'] + '\n' + '\n'.join(B[s] for s in HOME_SECTIONS) + '\n' + B['footer'] + '\n' + B['tabbar']
    if content in ('home:a', 'home:b'):
        part = HOME_SECTIONS[:4] if content == 'home:a' else HOME_SECTIONS[4:]
        tail = '' if content == 'home:a' else B['footer'] + '\n'
        return B['masthead'] + '\n' + '\n'.join(B[s] for s in part) + '\n' + tail + B['tabbar']
    if content == 'home:vecize':
        return B['masthead'] + '\n' + B['vecize'] + '\n' + B['footer'] + '\n' + B['tabbar']
    if content == 'home-ar':
        return to_ar(B['masthead']) + '\n' + PAGES['home-ar'] + '\n' + to_ar(B['footer']) + '\n' + to_ar(B['tabbar'])
    return B['masthead'] + '\n' + PAGES[content] + '\n' + B['footer'] + '\n' + B['tabbar']


def render(f, title, w, h, content, nav, tab, init, fam):
    html = prefix + body_for(content) + suffix
    html = html.replace('@@MAPMINI@@', MAPMINI).replace('@@MAP@@', MAP_I)
    for k, v in LINKS[fam].items():
        html = html.replace(f'@@L_{k}@@', v + '.dc.html')
    if content in ('home', 'home:b', 'home:vecize', 'home-ar'):
        vakit = '#vakitler'
    else:
        vakit = 'Telefon-Vakit.dc.html' if fam == 'p' else LINKS[fam]['HOME'] + '.dc.html'
    html = html.replace('@@L_VAKIT@@', vakit)
    for k in NAVKEYS:
        html = html.replace(f'@@NAV_{k}@@', 'on' if k == nav else '').replace(f'@@CUR_{k}@@', 'page' if k == nav else 'false')
    html = html.replace('@@TITLE@@', 'Niyazi Mısri Kültür Vakfı · ' + title).replace('@@W@@', str(w)).replace('@@H@@', str(h))
    html = html.replace('@@TAB@@', tab).replace('@@INIT@@', json.dumps(init, ensure_ascii=False))
    ar = init.get('lang') == 'ar'
    html = html.replace('@@LANG@@', 'ar' if ar else 'tr').replace('@@DIR@@', 'rtl' if ar else 'ltr')
    for n in names:
        html = html.replace(f'@@{n}@@', amap[n])
    left = re.findall(r'@@[A-Za-z0-9_-]+@@', html)
    assert not left, (f, left[:6])
    html = re.sub(r'\n?<!--@[se]:[a-z]+-->\n?', '\n', html)
    html = html.replace('class=" ', 'class="').replace(' class=""', '')
    return html


FONTS = ['fontsource-variable-inter-5.2.5/index.css', 'fontsource-playfair-display-5.2.5/500.css',
         'fontsource-playfair-display-5.2.5/600.css', 'fontsource-playfair-display-5.2.5/700.css',
         'fontsource-playfair-display-5.2.5/400-italic.css', 'fontsource-playfair-display-5.2.5/500-italic.css',
         'fontsource-amiri-5.2.5/400.css', 'fontsource-amiri-5.2.5/700.css',
         'fontsource-noto-sans-arabic/400.css', 'fontsource-noto-sans-arabic/500.css',
         'fontsource-noto-sans-arabic/600.css', 'fontsource-noto-sans-arabic/700.css']
only = sys.argv[3].split(',') if len(sys.argv) > 3 else None
out = []
for (f, title, w, h, content, nav, tab, init, fam) in BOARDS:
    if only and f not in only:
        continue
    hh = HEIGHTS.get(f, 3000) if h == 'auto' else h
    html = render(f, title, w, hh, content, nav, tab, init, fam)
    if MODE == 'preview':
        d = os.path.join(ROOT, 'site/preview', f)
        os.makedirs(d, exist_ok=True)
        fl = ''.join(f'<link rel="stylesheet" href="../../../fonts/npm/{x}">' for x in FONTS)
        html = html.replace('<script src="./support.js"></script>', '<script src="../support.js"></script>' + fl, 1)
        html = html.replace("--sans:'Inter',", "--sans:'Inter Variable','Inter',")
        open(os.path.join(d, 'Main.dc.html'), 'w', encoding='utf-8').write(html)
    else:
        open(os.path.join(ROOT, 'tema/project', f + '.dc.html'), 'w', encoding='utf-8').write(html)
    out.append((f, w, hh, len(html) // 1024))
print(MODE, 'written', len(out))
json.dump([[f, w, h] for f, w, h, _ in out], open(os.path.join(ROOT, 'site/boards.json'), 'w'))
for o in out:
    print(' ', o)
