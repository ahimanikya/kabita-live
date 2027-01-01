"""Recent homepage originals; source excerpts stay in publication records."""
from html import escape, unescape
import json
import unicodedata
import re


# Approved Issue 51 bylines without linked profiles, keyed by poem ID.
_JANUARY_MARKS={882:'SP',884:'MS',885:'RT',886:'SC',887:'NI',889:'MG',894:'SC',895:'RB'}
_JANUARY_PORTRAITS={881:'ଅକ୍ଷୟ ବେହେରା',883:'ପ୍ରତିମା ପଣ୍ଡା (ଲିପିପ୍ରଭା)',888:'Pragya Gour'}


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
    lang='en'
    return f'<span aria-hidden="true" class="jan-mark jan-{color}" lang="{lang}">{_JANUARY_MARKS[ident]}</span>'


def byline_initial(name):
    """English-only badge. Keep the submitted byline and profile identity intact."""
    titles=set('dr prof professor mr mrs ms shri sri smt shrimati srimati ଶ୍ରୀ ଶ୍ରୀମତୀ ଡା ଡଃ श्री श्रीमती डॉ'.split())
    groups=[]
    for part in re.split(r'[/|()（）]',unicodedata.normalize('NFC',name or '')):
        words=''.join(c if unicodedata.category(c)[0] in 'LM' else ' '
                      for c in part if c not in "’'\u200c\u200d").split()
        while len(words)>1 and words[0].lower() in titles:
            words.pop(0)
        if words:
            groups.append(words)
    if not groups:
        return ''
    def latin(word):
        return any('LATIN' in unicodedata.name(c,'') for c in word)
    words=next((group for group in groups if all(map(latin,group))),groups[0])
    # Odia and Devanagari use parallel consonant and vowel-sign offsets.
    consonants='K KH G GH N CH CHH J JH N T TH D DH N T TH D DH N N P PH B BH M Y R R L L L V SH SH S H'.split()
    vowels='A A I I U U RI L E E E AI O O O AU'.split()
    signs='A I I U U RI RI E E E AI O O O AU'.split()+['']
    def roman(word):
        result=''
        for i,c in enumerate(word):
            if len(result)>=2:
                break
            base=ord(c)&~127
            code=ord(c)-base
            if base not in (0x900,0xb00):
                result+=re.sub('[^A-Z]','',unicodedata.normalize('NFKD',c).upper())
            elif 5<=code<=20:
                result+=vowels[code-5]
            elif 21<=code<=57 or code in (95,113):
                j=i+1
                if j<len(word) and ord(word[j])==base+60:
                    j+=1
                sign=ord(word[j])-base if j<len(word) else -1
                result+=({95:'Y',113:'W'}[code] if code>57 else consonants[code-21])
                result+=signs[sign-62] if 62<=sign<=77 else 'A'
        return result
    parts=list(filter(None,map(roman,words)))
    if not parts:
        return ''
    return parts[0][0]+(parts[-1][0] if len(parts)>1 else (parts[0]*2)[1])


def byline_avatar(p, name, *, reader=False):
    issue=p.get('edition')
    if not issue:
        return ''
    if issue==51:
        return january_avatar(p, reader=reader)
    if (name or '').strip().casefold() in {'author not recorded','unknown','unknown author','uncredited','anonymous'}:
        return ''
    initial=byline_initial(name)
    if not initial:
        return ''
    lang='en'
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
        record=portraits.get(str(p['writer_id']),{})
        portrait=f.get('portrait') or record.get('src')
        if record.get('kind')=='generic_artwork' and portrait in (record.get('src'),record.get('thumbnail'),record.get('thumbnail_2x')):
            portrait=None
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
