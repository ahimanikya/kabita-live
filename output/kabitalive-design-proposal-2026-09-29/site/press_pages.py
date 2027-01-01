"""Public magazine layouts. Preserve the shared reader, footer and publication data."""
from html import escape as e
import json
import re
from image_delivery import enhance
from press_edition import apply_edition
from press_poem import apply_poem

RULE = '<div class="press-rule" aria-hidden="true"></div>'
ORNAMENT = '<svg viewBox="-62 -14 124 28" width="96" height="24" aria-hidden="true"><path d="M7 1Q22 8 40-2Q49-7 55 0M17 3Q18-9 27-6Q31-2 25-1" stroke="currentColor" fill="none"/><path fill="currentColor" d="M11 2Q9-8 16-11Q18-4 11 2M31 2Q32-10 43-10Q42-3 31 2M20 4Q26 3 32 12Q20 12 20 4M39-1Q49-3 49 7Q41 6 39-1"/><circle fill="currentColor" cx="56" cy="0" r="1.6"/><g fill="currentColor"><path transform="rotate(0)" d="M0 -2Q-5 -7 0 -12Q5 -7 0 -2"/><path transform="rotate(45)" d="M0 -2Q-5 -7 0 -12Q5 -7 0 -2"/><path transform="rotate(90)" d="M0 -2Q-5 -7 0 -12Q5 -7 0 -2"/><path transform="rotate(135)" d="M0 -2Q-5 -7 0 -12Q5 -7 0 -2"/><path transform="rotate(180)" d="M0 -2Q-5 -7 0 -12Q5 -7 0 -2"/><path transform="rotate(225)" d="M0 -2Q-5 -7 0 -12Q5 -7 0 -2"/><path transform="rotate(270)" d="M0 -2Q-5 -7 0 -12Q5 -7 0 -2"/><path transform="rotate(315)" d="M0 -2Q-5 -7 0 -12Q5 -7 0 -2"/><circle r="1.5"/></g><g transform="scale(-1 1)"><path d="M7 1Q22 8 40-2Q49-7 55 0M17 3Q18-9 27-6Q31-2 25-1" stroke="currentColor" fill="none"/><path fill="currentColor" d="M11 2Q9-8 16-11Q18-4 11 2M31 2Q32-10 43-10Q42-3 31 2M20 4Q26 3 32 12Q20 12 20 4M39-1Q49-3 49 7Q41 6 39-1"/><circle fill="currentColor" cx="56" cy="0" r="1.6"/></g></svg>'
LANGUAGES = {'or':'Odia','hi':'Hindi','en':'English'}


def home_card(p, images):
    lang = p['source_language']
    title = e(p['variants'][lang]['title'])
    art = p['illustration']
    image = ''
    if art:
        image = enhance(f'<img class="ph-art" src="{e(art["src"])}" alt="{e(art["alt"])}" loading="lazy">', images)
    portrait = (f'<img width="42" height="42" loading="lazy" src="{e(p["portrait"])}" alt="">'
                if p['portrait'] else f'<i aria-hidden="true">{e(p["initials"])}</i>' if p.get('initials') else '')
    return (f'<a class="ph-card" href="{e(p["route"])}">{image}'
            f'<span class="ph-label">{LANGUAGES[lang]}</span><h3 lang="{lang}">{title}</h3>'
            f'<span class="ph-author">{portrait}<b dir="auto">{e(p["author"])}</b></span></a>')


def home(root, doc, edition):
    n = edition['number']
    issue = json.loads((root/f'assets/reading-editions/issue-{n}.json').read_text())
    images = json.loads((root/'data/image-delivery.json').read_text())
    from cover_layout import render_cover
    cover = render_cover(root, n, edition['alt'], card=True)
    front = cover[cover.index('<svg'):cover.index('</svg>')+6]
    poems = issue['poems']
    cards = []
    pool = []
    for lang in LANGUAGES:
        group = [p for p in poems if p['source_language']==lang and not p['availability']]
        if group:
            cards.append(home_card(group[0], images))
            pool.extend(f'<template data-ph="{lang}">{home_card(p,images)}</template>' for p in group[1:])
    date = e(edition['date'])
    month = e(str(edition['month']))
    # A named month is available even in older catalogues with numeric month fields.
    if month.isdigit():
        month = date.split()[0]
    count = len(cards)
    heading = ('Three voices from ' if count==3 else 'Poems from ') + month
    block = (f'<div class="ph-spread"><a class="ph-banner ink-current-edition" data-cover-edition="{n}" '
             f'href="issue-{n}.html" aria-label="Open the {date} issue">{front}</a>'
             f'<section class="ph-intro"><div><span class="ph-label">On the cover · {date}</span>'
             f'<h1 id="ink-home-title">{e(edition["title"])}</h1></div><div><p>{e(edition["story"])}</p>'
             f'<a class="ph-read" href="issue-{n}.html">Explore the {len(poems)} poems <span aria-hidden="true">→</span></a>'
             f'</div></section></div>'
             f'<dialog class="ph-zoom" aria-label="{date} front cover"><button type="button" '
             f'aria-label="Close cover">×</button></dialog>{RULE}<section id="featured-poems" class="ph-selection" data-number="{n}">'
             f'<h2>{heading}</h2><div class="ph-trio">{"".join(cards)}</div>{"".join(pool)}</section>{RULE}')
    start = doc.index('<section class="ink-opening"')
    stop = doc.index('<section class="section">', start)
    doc = doc[:start] + block + doc[stop:]
    doc = doc.replace('>Recent editions</span>', '>Earlier issues</span>')
    doc = re.sub(r'<script [^>]*src="assets/home-featured.js[^"]*"></script>', '', doc)
    date_label = f'<div class="ph-date">{date}<strong>Issue {n}</strong></div>'
    doc = doc.replace('<button type="button" class="menu ',date_label+'<button type="button" class="menu ',1)
    return doc


def apply_press(root, edition, routes, env):
    families = {'index.html':'home'}
    families.update({f'issue-{i["number"]}.html':'edition' for i in env['publication_issues']})
    families.update(dict.fromkeys(routes,'poem'))
    for name, kind in families.items():
        path = root/name
        doc = path.read_text()
        if 'kl-press ' in doc:
            continue
        doc = doc.replace('<body class="','<body class="kl-press kl-'+kind+' ',1)
        if kind=='home':
            doc = home(root,doc,edition)
        elif kind=='edition':
            doc = apply_edition(root,doc,int(name[6:-5]),env)
        else:
            doc = apply_poem(root,doc,env)
        doc, changed = re.subn(r'<div class="header-separator".*?</div>',RULE,doc,count=1,flags=re.S)
        if changed!=1:
            raise ValueError('Missing masthead: '+name)
        doc = doc.replace(RULE, RULE.replace('</div>', ORNAMENT+'</div>'))
        styles = '<link rel="stylesheet" href="assets/press.css?v=1">'
        if kind!='home':
            version = 2 if kind == 'edition' else 1
            styles += f'<link rel="stylesheet" href="assets/press-{kind}.css?v={version}">'
        styles += f'<script defer src="assets/press-{kind}.js?v=1"></script>'
        if kind=='home':
            styles = styles.replace('press-home.js?v=1','press-home.js?v=2')
            styles += '<link rel="stylesheet" href="assets/press-home.css?v=2">'
        path.write_text(doc.replace('</head>',styles+'</head>',1))
    print(f'Magazine pages: {len(families)}')
