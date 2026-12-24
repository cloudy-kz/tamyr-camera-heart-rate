"""Builds everything that search engines and AI crawlers read, from one set of data.

  pip install markdown
  python tools/build_pages.py                                                  # local build, no absolute links
  python tools/build_pages.py --url https://USER.github.io/tamyr/ --repo https://github.com/USER/tamyr

It refreshes the tables in docs/*.md from docs/data/*.json, renders those documents as static HTML
(alternatives/, benchmark/, accuracy/ and the same under ru/), fills index.html with readable text for
crawlers that do not run JavaScript, and writes sitemap.xml, robots.txt and llms.txt.
"""
import argparse, html, json, os, re, subprocess
import markdown
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
os.chdir(ROOT)
ap = argparse.ArgumentParser(); ap.add_argument('--url'); ap.add_argument('--repo')
A = ap.parse_args()
CONF = 'docs/data/site.json'
conf = json.load(open(CONF, encoding='utf8')) if os.path.exists(CONF) else {'url': '', 'repo': ''}
if A.url is not None: conf['url'] = A.url and A.url.rstrip('/') + '/'
if A.repo is not None: conf['repo'] = A.repo.rstrip('/')
json.dump(conf, open(CONF, 'w', encoding='utf8', newline='\n'), indent=1)
URL, REPO = conf['url'], conf['repo']
read = lambda p: open(p, encoding='utf8').read()
def write(p, s):
    os.makedirs(os.path.dirname(p) or '.', exist_ok=True)
    open(p, 'w', encoding='utf8', newline='\n').write(s)
S, M = json.load(open('docs/data/services.json', encoding='utf8')), json.load(open('docs/data/models.json', encoding='utf8'))
num = lambda x, l: str(x).replace('.', ',') if l == 'ru' else str(x)

# ---------- tables ----------
def services_table(l):
    h = {'en': ['Service', 'Price', 'Video is processed', 'What it measures', 'Published pulse accuracy', 'Regulator'], 'ru': ['Сервис', 'Цена', 'Где обрабатывается видео', 'Что измеряет', 'Опубликованная точность пульса', 'Регулятор']}[l]
    out = ['| ' + ' | '.join(h) + ' |', '|' + '---|' * len(h)]
    for s in S['services']:
        name = f"[{s['name']}]({s['url']})" if s['url'] else f"**{s['name']}**"
        out.append('| ' + ' | '.join([name] + [s[k][l] for k in ('price', 'where', 'metrics', 'accuracy', 'regulator')]) + ' |')
    return '\n'.join(out)
def services_list(l):
    w = {'en': ('Form', 'Price', 'Processing', 'Measures', 'Accuracy', 'Regulator', 'Note', 'Sources'), 'ru': ('Форма', 'Цена', 'Обработка', 'Измеряет', 'Точность', 'Регулятор', 'Примечание', 'Источники')}[l]
    out = []
    for s in S['services'][1:]:
        out += [f"### {s['name']}", '']
        out += [f"- **{a}:** {s[k][l]}" for a, k in zip(w, ('form', 'price', 'where', 'metrics', 'accuracy', 'regulator', 'notes')) if s[k][l]]
        out += [f"- **{w[7]}:** " + ', '.join(f'[{a}]({b})' for a, b in s['sources']), '']
    return '\n'.join(out).strip()
def finger_table(l):
    h = {'en': ['App', 'Price'], 'ru': ['Приложение', 'Цена']}[l]
    return '\n'.join(['| ' + ' | '.join(h) + ' |', '|---|---|'] + [f"| [{s['name']}]({s['url']}) | {s['price'][l]} |" for s in S['finger']])
def models_table(l):
    h = {'en': ['#', 'Model', 'Source', 'Window error', 'Within 5, %', 'Clip error', 'Compute', 'Licence of the weights'], 'ru': ['№', 'Модель', 'Источник', 'Ошибка окна', 'В пределах 5, %', 'Ошибка записи', 'Нагрузка', 'Лицензия весов']}[l]
    lic = {'see paper': 'см. статью', 'none needed': 'не нужна'} if l == 'ru' else {}
    out = ['| ' + ' | '.join(h) + ' |', '|' + '---|' * len(h)]
    for i, m in enumerate(M['models'], 1):
        name = m['name'] + ('' if m['recordings'] == 8 else (f" ({m['recordings']} of 8 recordings)" if l == 'en' else f" ({m['recordings']} из 8 записей)"))
        out.append(f"| {i} | {name} | {m['source']} | {num('%.2f' % m['mae'], l)} | {num(m['within5'], l)} | {num('%.2f' % m['clip_mae'], l)} | {num('<0.01' if not m['compute'] else '%.2f' % m['compute'], l)} | {lic.get(m['licence'], m['licence'])} |")
    return '\n'.join(out)
TABLES = {'services': services_table, 'service-list': services_list, 'finger': finger_table, 'models': models_table}

# ---------- documents ----------
PAGES = [  # source, address, language, title for search results, description
    ('docs/ALTERNATIVES.md', 'alternatives/', 'en', 'Binah.ai, Shen.AI and NuraLogix alternatives: prices and accuracy (2026)', 'Camera heart-rate (rPPG) services compared: price per scan, where video is processed, published accuracy and FDA status, plus free open-source options.'),
    ('docs/ALTERNATIVES.ru.md', 'ru/alternatives/', 'ru', 'Аналоги Binah.ai, Shen.AI, NuraLogix и Saqtau AI: цены и точность (2026)', 'Сервисы замера пульса по камере: цена за замер, где обрабатывается видео, опубликованная точность, допуск FDA и бесплатные открытые варианты.'),
    ('docs/RESEARCH.md', 'benchmark/', 'en', 'rPPG model benchmark: 45 open models and methods on the same videos', 'ME-rPPG, FactorizePhys, PhysNet, PhysFormer, EfficientPhys, TS-CAN, POS, CHROM and more: error, speed and licence of each, with scripts to reproduce.'),
    ('docs/RESEARCH.ru.md', 'ru/benchmark/', 'ru', 'Сравнение 45 моделей rPPG (пульс по видео) на одних записях', 'ME-rPPG, FactorizePhys, PhysNet, PhysFormer, EfficientPhys, TS-CAN, POS, CHROM: ошибка, скорость и лицензия каждой модели, скрипты для повтора.'),
    ('docs/ACCURACY.md', 'accuracy/', 'en', 'How accurate is camera heart rate? Tamyr tested on 20 people', 'Tamyr was off by 1.4 bpm on average in 10-second scans against a finger sensor. Method, limits and raw results.'),
    ('docs/ACCURACY.ru.md', 'ru/accuracy/', 'ru', 'Насколько точен пульс по камере: проверка Tamyr на 20 людях', 'Замер за 10 секунд ошибался в среднем на 1,4 уд/мин относительно датчика на пальце. Методика, ограничения и исходные результаты.'),
    ('docs/EMBED.md', 'embed/', 'en', 'Free heart rate widget for websites and clinic tablets', 'Add a camera pulse check to any site with one iframe, or run it on a shared tablet. Free, no account, no scan limit, video stays on the device.'),
    ('docs/EMBED.ru.md', 'ru/embed/', 'ru', 'Бесплатный виджет замера пульса для сайта и планшета в клинике', 'Замер пульса по камере на любом сайте одним iframe или на общем планшете. Бесплатно, без регистрации и лимита замеров, видео остаётся на устройстве.'),
]
for src, *_ , in PAGES:
    if not os.path.exists(src): continue
    l = 'ru' if src.endswith('.ru.md') else 'en'
    write(src, re.sub(r'<!-- table:([\w-]+) -->[\s\S]*?<!-- /table -->', lambda m: f"<!-- table:{m[1]} -->\n{TABLES[m[1]](l)}\n<!-- /table -->", read(src)))

SRC = {p[0]: p[1] for p in PAGES}
date = S['checked']
ld = lambda d: '<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False).replace('</', '<\\/') + '</script>'
def link(href, src, up):
    """Rewrites links between Markdown files so they work on the rendered pages."""
    if re.match(r'https?:|#|mailto:', href): return href
    path, _, frag = href.partition('#'); target = os.path.normpath(os.path.join(os.path.dirname(src), path)).replace('\\', '/')
    out = up + SRC[target] if target in SRC else f'{REPO}/blob/main/{target}' if REPO and not target.endswith('.json') else up + target
    return out + ('#' + frag if frag else '')
def head(title, desc, l, path, up, extra=''):
    other = next((p[1] for p in PAGES if p[2] != l and p[1].replace('ru/', '') == path.replace('ru/', '')), None)
    canon = f'<link rel="canonical" href="{URL}{path}">\n<meta property="og:url" content="{URL}{path}">\n<meta property="og:image" content="{URL}assets/social.png">\n' if URL else ''
    if URL and other is not None:
        en, ru = (path, other) if l == 'en' else (other, path)
        canon += f'<link rel="alternate" hreflang="en" href="{URL}{en}">\n<link rel="alternate" hreflang="ru" href="{URL}{ru}">\n<link rel="alternate" hreflang="x-default" href="{URL}{en}">\n'
    t, d = html.escape(title), html.escape(desc)
    return f'''<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{t}</title>
<meta name="description" content="{d}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Tamyr">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta name="twitter:card" content="summary_large_image">
{canon}{extra}'''
built = []
sprite = re.search(r'<svg class="sprite"[\s\S]*?</svg>', read('index.html'))[0]
for src, path, l, title, desc in PAGES:
    if not os.path.exists(src): print('no source yet:', src); continue
    up = '../' * path.count('/')
    md = markdown.Markdown(extensions=['tables', 'fenced_code', 'toc'], extension_configs={'toc': {'toc_depth': '2-2'}})
    text = md.convert(re.sub(r'<!--[\s\S]*?-->', '', read(src)))
    text = re.sub(r'href="([^"]+)"', lambda m: f'href="{html.escape(link(html.unescape(m[1]), src, up), quote=True)}"', text)
    text = text.replace('<table>', '<div class="doc__table"><table>').replace('</table>', '</table></div>')
    faq = [(q, re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', a)).strip()) for q, a in re.findall(r'<h3[^>]*>([^<]*\?)</h3>\s*([\s\S]*?)(?=<h[23]|$)', text)]
    data = [{'@context': 'https://schema.org', '@type': 'TechArticle', 'headline': title, 'description': desc, 'inLanguage': l, 'dateModified': date, 'isAccessibleForFree': True, 'author': {'@type': 'Organization', 'name': 'Tamyr'}, **({'url': URL + path} if URL else {})}]
    if faq: data.append({'@context': 'https://schema.org', '@type': 'FAQPage', 'inLanguage': l, 'mainEntity': [{'@type': 'Question', 'name': html.unescape(q), 'acceptedAnswer': {'@type': 'Answer', 'text': html.unescape(a)}} for q, a in faq]})
    if path == 'benchmark/':
        data.append({'@context': 'https://schema.org', '@type': 'Dataset', 'name': 'rPPG model benchmark on MCD-rPPG', 'description': desc, 'license': 'https://opensource.org/license/mit', 'isAccessibleForFree': True, 'dateModified': date, 'creator': {'@type': 'Organization', 'name': 'Tamyr'},
                     'variableMeasured': ['mean absolute error, bpm', 'share within 5 bpm', 'CPU seconds per second of video'], **({'url': URL + path, 'distribution': [{'@type': 'DataDownload', 'encodingFormat': 'application/json', 'contentUrl': URL + 'docs/data/models.json'}]} if URL else {})})
    nav = [(p[1], {'alternatives': ('Services', 'Сервисы'), 'benchmark': ('Models', 'Модели'), 'accuracy': ('Accuracy', 'Точность'), 'embed': ('Embed', 'Сайтам')}[p[1].replace('ru/', '').strip('/')][l == 'ru']) for p in PAGES if p[2] == l and os.path.exists(p[0])]
    swap = next(p for p in PAGES if p[2] != l and p[1].replace('ru/', '') == path.replace('ru/', ''))
    icon = lambda n: f'<svg class="ic" aria-hidden="true"><use href="#i-{n}"/></svg>'
    icons = {'alternatives': 'chart', 'benchmark': 'code', 'accuracy': 'shield', 'embed': 'globe'}
    tabs = [(up + '#measure', 'activity', 'Measure' if l == 'en' else 'Замер', '')] + [(up + a, icons[a.replace('ru/', '').strip('/')], b, ' aria-current="page"' if a == path else '') for a, b in nav]
    items = ''.join(f'<a class="nav__i" href="{a}"{cur}>{icon(i)}<span>{b}</span></a>' for a, i, b, cur in tabs)
    label = 'Pages' if l == 'en' else 'Страницы'
    write(path + 'index.html', f'''<!doctype html>
<html lang="{l}">
<head>
{head(title, desc, l, path, up)}<link rel="icon" href="{up}assets/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="{up}styles.css">
<script>document.documentElement.dataset.theme=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'</script>
{''.join(ld(d) for d in data)}
</head>
<body class="app">
{sprite}
<header class="top"><a class="brand" href="{up}"><img class="brand__mark" src="{up}assets/icon.svg" alt="" width="28" height="28">Tamyr</a><nav class="nav" aria-label="{label}">{items}</nav><div class="top__end"><a class="chip" hreflang="{swap[2]}" href="{up}{swap[1]}" aria-label="{l.upper()}. {'Открыть на русском' if l == 'en' else 'Read in English'}">{icon('globe')}<span>{l.upper()}</span></a></div></header>
<main class="doc">
{text}
<p><a class="btn btn--sm doc__cta" href="{up}#measure">{'Measure your pulse' if l == 'en' else 'Измерить пульс'}</a></p>
</main>
<nav class="dock" aria-label="{label}">{items}</nav>
</body>
</html>
''')
    built.append(path)

# ---------- the app page: readable without JavaScript ----------
js = "import('./src/i18n.js').then(({T})=>process.stdout.write(JSON.stringify(T.en)))"
T = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, encoding='utf8', check=True).stdout)
h = read('index.html')
h = re.sub(r'(<(\w+)\b[^>]*\bdata-t="(\w+)"[^>]*>)[^<]*(</\2>)', lambda m: m[1] + html.escape(T[m[3]], quote=False) + m[4], h)
h = re.sub(r'(<(\w+)\b[^>]*\bdata-num="([\d.]+)"[^>]*>)[^<]*(</\2>)', lambda m: m[1] + m[3] + m[4], h)
title, desc = 'Tamyr: free heart rate monitor by camera, open source', 'Measure your pulse with a phone or laptop camera, free. Open-source rPPG that runs in the browser and offline; video never leaves the device. An alternative to Binah.ai, Shen.AI and NuraLogix.'
app = {'@context': 'https://schema.org', '@type': 'WebApplication', 'name': 'Tamyr', 'description': desc, 'applicationCategory': 'HealthApplication', 'operatingSystem': 'Any modern browser', 'browserRequirements': 'Requires JavaScript and a camera', 'isAccessibleForFree': True, 'inLanguage': ['en', 'ru', 'kk'], 'license': 'https://opensource.org/license/mit',
       'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'USD'}, 'featureList': ['Heart rate from a face video', 'Works offline', 'On-device processing', 'History and PDF, CSV, JSON export', 'Free sharing with a doctor or family by link, no server', 'Embeds in any website with one iframe', 'Kiosk mode for a shared tablet', 'Daily reminders through the calendar'], **({'url': URL, 'image': URL + 'assets/social.png'} if URL else {}), **({'sameAs': [REPO]} if REPO else {})}
seo = head(title, desc, 'en', '', '').replace('<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n', '').replace('content="article"', 'content="website"') + ld(app) + '\n'
h = re.sub(r'<!-- seo -->[\s\S]*?<!-- /seo -->', lambda m: f'<!-- seo -->\n{seo}<!-- /seo -->', h)
h = re.sub(r'(id="repo" href=")[^"]*', lambda m: m[1] + (REPO or 'https://github.com/'), h)
write('index.html', h)

# ---------- for crawlers ----------
if URL:
    urls = [''] + built
    write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{URL}{u}</loc><lastmod>{date}</lastmod></url>\n' for u in urls) + '</urlset>\n')
write('robots.txt', 'User-agent: *\nAllow: /\n' + (f'Sitemap: {URL}sitemap.xml\n' if URL else ''))
best = M['models'][0]
write('llms.txt', f'''# Tamyr

> Free, open-source (MIT) web app that measures heart rate from a face video (rPPG) in the browser. It works offline, needs no account, and video never leaves the device. It measures pulse, counts blinks per minute, and is not a medical device.

Tested on 20 people it was not tuned on: mean error 1.4 bpm in 10-second scans (extended up to 20 s when the signal is weak) against a finger sensor; 54 of 60 scans gave a number and 53 of those were within 5 bpm. The test videos came from one webcam.

## Pages

''' + '\n'.join(f'- [{t}]({URL}{p}): {d}' for s, p, l, t, d in PAGES if p in built) + f'''

## Data

- [Services]({URL}docs/data/services.json): prices, processing location, published accuracy and regulator status of {len(S['services']) - 1} paid services, checked {S['checked']}
- [Models]({URL}docs/data/models.json): error, speed and licence of {len(M['models'])} rPPG models and methods; the lowest error was {best['name']} at {best['mae']} bpm
''')
print('built', built, '| address:', URL or 'not set')
