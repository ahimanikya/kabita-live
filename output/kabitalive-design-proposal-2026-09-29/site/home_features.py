"""Recent homepage originals; source excerpts stay in publication records."""
from html import escape, unescape
import json
import unicodedata


# Approved Issue 51 bylines without linked profiles, keyed by poem ID.
_JANUARY_MARKS={881: 'ଅ', 882: 'ସୌ', 884: 'M', 885: 'R', 886: 'S', 887: 'N', 889: 'M', 894: 'S', 895: 'R'}
_JANUARY_PORTRAITS={883:'ପ୍ରତିମା ପଣ୍ଡା (ଲିପିପ୍ରଭା)',888:'Pragya Gour'}


def january_avatar(p, *, reader=False):
    if p.get('edition')!=51 or p.get('writer_id'):
        return ''
    ident=p['id']
    if ident in _JANUARY_PORTRAITS and p.get('author','').strip()==_JANUARY_PORTRAITS[ident]:
        cls=' class="poem-poet-portrait"' if reader else ''
        return f'<img{cls} src="assets/january51/{ident}.webp" width="56" height="56" decoding="async" alt="">'
    if ident not in _JANUARY_MARKS:
        return ''
    color=('sea','ochre','rose')[(ident-881)%3]
    lang='or' if ident<883 else 'en'
    return f'<span aria-hidden="true" class="jan-mark jan-{color}" lang="{lang}">{_JANUARY_MARKS[ident]}</span>'


def byline_initial(name):
    """Keep vowel signs and virama-linked consonants with the first letter."""
    initial=''
    linked=False
    for char in unicodedata.normalize('NFC', name):
        if not initial:
            if char.isalpha():
                upper=char.upper()
                initial=upper if len(upper)==1 else char
        elif unicodedata.category(char).startswith('M'):
            initial+=char
            linked=linked or unicodedata.combining(char)==9  # Virama
        elif linked and char=='\u200d':
            initial+=char
        elif linked and char.isalpha():
            initial+=char
            linked=False
        else:
            break
    return initial


def byline_avatar(p, name, *, reader=False):
    if (p.get('edition') or 0)<52:
        return january_avatar(p, reader=reader)
    initial=byline_initial(name)
    if not initial:
        return ''
    script=unicodedata.name(initial[0], '').split(' ')[0]
    lang={'ORIYA':'or','DEVANAGARI':'hi'}.get(script,'en')
    color=('sea','ochre','rose')[ord(initial[0])%3]
    return f'<span aria-hidden="true" class="jan-mark jan-{color}" lang="{lang}">{escape(initial)}</span>'


def render_home_features(root, issue, source_poems, profile_routes, sample_routes, format_excerpt, *, editions=()):
    portraits=json.loads((root/'data/writer-portraits.json').read_text())
    from writer_names import load_writer_profiles
    names={p['id']:p['name'] for p in load_writer_profiles(root)}
    approved=json.loads((root/'data/home-featured.json').read_text())
    labels={'or':'ଓଡ଼ିଆ','hi':'हिन्दी','en':'English'}
    groups={lang:[] for lang in labels}
    candidates=[]
    counts={lang:0 for lang in labels}
    recent=[issue]+sorted((other for other in editions if other['number']<issue['number']),key=lambda other:other['number'],reverse=True)
    for edition in recent:
        for ident in edition['poem_ids']:
            p=source_poems[ident];lang=p['language']
            if ident in candidates or lang not in groups or p.get('status') not in ('captured_full_text','user_authorized_source') or not p['text'].strip():continue
            # Keep every current-edition original; fill small language pools from recent issues.
            if edition['number']!=issue['number'] and counts[lang]>=3:continue
            candidates.append(ident)
            counts[lang]+=1
        if all(count>=3 for count in counts.values()):break
    for ident in candidates:
        p=source_poems[ident];lang=p['language']
        author=p['author'].strip() if p.get('preserve_submitted_byline') else names.get(p['writer_id'],p['author']).split('/')[0].strip()
        # Keep the approved display names and small portraits for the original three cards.
        f=approved.get(str(ident),{})
        if f and (f['writer_id']!=p['writer_id'] or f['excerpt'] not in p['text']):
            raise ValueError(f'Homepage excerpt identity/source mismatch: {ident}')
        profile=profile_routes.get(p['writer_id'],f'poet-{p["writer_id"]}.html')
        route=sample_routes.get(ident,f'poem-{ident}.html')
        byline=f'<a class="byline" href="{profile}">{escape(author)}</a>' if p['writer_id'] else f'<span class="byline">{escape(author)}</span>'
        portrait=f.get('portrait') or portraits.get(str(p['writer_id']),{}).get('src')
        picture=''
        if portrait and p['writer_id']:
            if not (root/portrait).is_file():raise ValueError(f'Missing homepage portrait: {portrait}')
            retina=f.get('portrait_2x')
            srcset=f' srcset="{escape(portrait)} 1x, {escape(retina)} 2x"' if retina else ''
            picture=f'<a class="card-portrait" href="{profile}" aria-label="Meet {escape(author)}"><img src="{escape(portrait)}"{srcset} alt="" width="64" height="64" loading="lazy" decoding="async"></a>'
        elif avatar:=byline_avatar(p,author):
            picture=f'<span class="card-portrait">{avatar}</span>'
        excerpt=format_excerpt(unescape(f.get('excerpt',p['text'])),lang)
        card=(f'<article class="language-card" data-featured-poem="{ident}" data-lang="{lang}"><div class="language-label"><span lang="{lang}">{labels[lang]}</span></div>'
              f'<div class="card-identity">{picture}<div class="card-identity-copy"><h3 class="{lang}" lang="{lang}"><a href="{route}">{escape(unescape(p["title"]))}</a></h3>{byline}</div></div>'
              f'<p class="excerpt {lang}" lang="{lang}">{escape(excerpt)}</p><a class="text-link" href="{route}">Read the poem</a></article>')
        groups[lang].append((ident,card))
    fallback=next((items[0][1] for items in groups.values() if items),'')
    templates=''.join(f'<template data-featured-language="{lang}" data-poem-id="{ident}" data-pagefind-ignore>{card}</template>' for lang,items in groups.items() for ident,card in items)
    return (f'<div class="three" id="daily-featured-poems" data-rotation="visit" data-edition="{issue["number"]}">{fallback}</div>'
            f'<div hidden id="featured-poem-pool" data-pagefind-ignore>{templates}</div><script type="module" src="assets/home-featured.js?v=single-original-20261102"></script>')
