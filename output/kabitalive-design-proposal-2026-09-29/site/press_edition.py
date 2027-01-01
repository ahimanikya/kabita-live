"""Compose the edition spread from the canonical contents and quiet-reader data."""
import json
import re
from functools import lru_cache
from html import escape

from image_delivery import enhance
from cover_layout import catalogue, delivery, render_cover

LANGS = {'or': ('ଓଡ଼ିଆ', 'Odia'), 'hi': ('हिन्दी', 'Hindi'), 'en': ('English', 'English')}
RULE = '<div class="press-rule" aria-hidden="true"></div>'


@lru_cache(maxsize=1)
def _images(root):
    return json.loads((root/'data/image-delivery.json').read_text())


def _tabs(kind, languages, count=None):
    if len(languages) < 2:
        return ''
    label = 'Featured poems' if kind == 'feature' else 'Filter contents by original language'
    options = [('all', f'All {count}')] if count else []
    options += [(code, LANGS[code][0]) for code in languages]
    return (f'<div hidden class="pe-tabs" role="group" aria-label="{label}" data-pe-tabs="{kind}">'
            + ''.join(f'<button type="button" lang="{code if code != "all" else "en"}" '
                      f'data-code="{code}" aria-pressed="{str(i == 0).lower()}">{name}</button>'
                      for i, (code, name) in enumerate(options)) + '</div>')


def _feature(root, groups):
    panels = []
    for code, entries in groups.items():
        # Some earlier editions use text-only treatments. Never substitute unrelated art.
        p, row = next(((p, row) for p, row in entries if p['illustration'] and not p['availability']),
                      next(((p, row) for p, row in entries if not p['availability']), entries[0]))
        variant = p['variants'][code]
        title = escape(variant['title'])
        route = escape(p['route'])
        first_lines = [line for stanza in variant['stanzas'] for line in stanza][:3]
        excerpt = '<br>'.join(escape(line) for line in first_lines)
        art = p['illustration']
        image = ''
        if art:
            image = enhance(f'<img src="{escape(art["src"])}" alt="{escape(art["alt"])}" '
                            f'width="{art["width"]}" height="{art["height"]}" '
                            f'loading="{"lazy" if panels else "eager"}">', _images(root))
            image = f'<a class="pe-painting" href="{route}" aria-label="Read {title}">{image}</a>'
        identity = row.split('<div class="edition-poet-context">', 1)[1].split('<span class="edition-language', 1)[0]
        identity = identity.replace('edition-poet-portrait', 'pe-avatar').replace('byline row-author', 'pe-name')
        hidden = ' hidden' if panels else ''
        panels.append(f'<div class="pe-panel" data-pe-feature="{code}"{hidden}>{image}'
                      f'<div class="pe-original"><h2 lang="{code}"><a href="{route}">{title}</a></h2>'
                      f'<div class="pe-byline">{identity}</div><p lang="{code}">{excerpt}</p>'
                      f'<a class="pe-go" href="{route}">Read the poem <span aria-hidden="true">→</span></a></div></div>')
    return ('<section class="pe-gallery" aria-label="Featured originals">'
            '<div class="pe-choose"><span class="pe-kicker">Featured originals</span>'
            + _tabs('feature', groups) + '</div>' + ''.join(panels) + '</section>')


def _panorama(root, n):
    artwork = catalogue(root)[str(n)]['artwork']
    src = delivery(root).get(artwork, {}).get('src', artwork)
    # Crop only the background. The inset uses the complete approved cover,
    # including the original SVG typography on earlier issues.
    card = render_cover(root, n, 'Front cover', card=True)
    front = card[card.index('<svg'):card.index('</svg>')+6]
    return (f'<div class="pe-panorama"><img class="pe-landscape" src="{escape(src)}" '
            f'alt="" fetchpriority="high"><a class="pe-inset cover-b" href="#edition-cover" '
            f'aria-label="View the full cover of issue {n}">{front}</a></div>')


def apply_edition(root, doc, n, env):
    poems = json.loads((root/f'assets/reading-editions/issue-{n}.json').read_text())['poems']
    # Retain the original cover viewer, editorial, collection actions, articles,
    # credits and search attributes. Only the layout around them changes.
    start = doc.index('<section class="issue-intro edition-opening')
    end = doc.index('<section class="section edition-contents"', start)
    intro = doc[start:end]
    figure, info = intro.split('</figure><div>', 1)
    label, info = info.split('<h1>', 1)
    date, info = info.split('</h1>', 1)
    links, story = info.split('</nav>', 1)
    head = (f'<div class="pe-heading"><div><span class="pe-kicker">Issue {n} · {len(poems)} poems</span>'
            f'<h1>{date}</h1></div>' + links.replace('Read Poems', 'Contents ↓').replace('Read Editorial', 'Editorial ↓') + '</nav></div>')
    figure = figure.replace('<figure class="edition-cover">', '<figure class="edition-cover" id="edition-cover" tabindex="-1">', 1)
    cover = (figure + '</figure><div><span class="pe-kicker">On the cover</span>' + story)
    body_start = doc.index('<div class="poem-list edition-poem-list">', end)
    body_end = doc.index('</article></div>', body_start) + len('</article></div>')
    rows = re.findall(r'<article class="poem-row edition-poem-row".*?</article>', doc[body_start:body_end], re.S)
    if len(rows) != len(poems) or not rows:
        raise ValueError(f'Issue {n}: contents do not match publication records')
    by_language = {}
    for p, row in zip(poems, rows):
        code = p['source_language']
        if f'data-lang="{code}"' not in row or f'href="{escape(p["route"])}"' not in row:
            raise ValueError(f'Issue {n}: unexpected contents row for poem {p["id"]}')
        by_language.setdefault(code, []).append((p, row))
    groups = {code: by_language[code] for code in LANGS if code in by_language}
    layout = ' pe-spread' if [len(entries) for entries in groups.values()] == [5, 5, 10] else ''
    lists = ''.join(f'<div class="pe-column" data-pe-group="{code}"><h3 class="pe-kicker">'
                    f'{LANGS[code][1]} &nbsp; / &nbsp; {len(entries)}</h3>'
                    + ''.join(row for p, row in entries) + '</div>' for code, entries in groups.items())
    tools = doc[end:body_start].replace('<div class="edition-reading edition-icon-toolbar">',
                '<div class="pe-controls"><h2>Contents</h2><div class="edition-reading edition-icon-toolbar">')
    contents = (tools + _tabs('contents', groups, len(rows)) + '</div>'
                f'<div class="poem-list edition-poem-list pe-columns{layout}" style="--pe-cols:{len(groups)}">'
                + lists + cover + '</div>')
    return doc[:start] + _panorama(root, n) + head + RULE + _feature(root, groups) + RULE + contents + doc[body_end:]
