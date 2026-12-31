"""Separate edition articles, deliberately excluded from poem counts/readers."""
from html import escape as e
import json,re

def records(root,number=None):
    return [d for p in sorted((root/'content/articles').glob('*.json')) for d in [json.loads(p.read_text())] if d.get('kind')=='article' and d.get('section')!='studio' and d.get('category')=='Book review' and (number is None or d.get('edition')==number)]

def editor_credits(issue):
    rows=issue.get('editors',[])
    if not rows:return ''
    return '<div class="edition-editor-credits">'+''.join(f'<p>{e(x["role"])}: {e(x["name"])}</p>' for x in rows)+'</div>'

def article_contents(root,number):
    rows=records(root,number)
    extra=studio_articles(root,number)
    if not rows:return extra
    return extra+'<section class="section edition-articles" aria-label="Book reviews"><h2>Book review</h2>'+''.join(f'<article><h3><a href="{e(a["route"])}">{e(a["title"])}</a></h3><p class="byline"><a href="poet-{a["writer_id"]}.html">{e(a["author"])}</a> · Print p. {a["print_pages"][0]}</p></article>' for a in rows)+'</section>'

def markup(text):
    return re.sub(r'(Life As It Is(?:: A Collection of Poems)?)',r'<em>\1</em>',e(text))

def render_articles(root,page,crumb):
    for a in records(root):
        body=(crumb(f'<a href="issue-{a["edition"]}.html">Issue {a["edition"]}</a> / Book review')+
          f'<article class="reader article-reader" style="max-width:46rem;margin:2rem auto"><p class="reader-meta"><a href="issue-{a["edition"]}.html">December 2026 · Issue {a["edition"]}</a> · Book review</p><h1>{markup(a["title"])}</h1><p class="byline poem-byline"><a href="poet-{a["writer_id"]}.html">{e(a["author"])}</a></p><div class="prose">'+''.join(f'<p>{markup(p)}</p>' for p in a['paragraphs'])+'</div></article>'+
          f'<nav class="next-prev" aria-label="Edition navigation"><a href="poem-878.html">← Previous poem</a><a href="issue-{a["edition"]}.html#edition-poems">Issue contents</a></nav>')
        page(a['route'],a['title'],body,desc='K. V. Dominic reviews Pradeep Biswal’s Life As It Is, translated by Namita Rani Panda.')


def studio_articles(root, number):
    """Render reviewed prose beneath the poem list without allocating poem IDs."""
    files = (root/'content/articles').glob(f'issue-{number}-article-*.json')
    rows = sorted((json.loads(p.read_text()) for p in files), key=lambda a: a['position'])
    if not rows:
        return ''
    parts = ['<section class="section edition-articles" aria-label="Articles"><h2>Articles</h2>']
    for index, a in enumerate(rows, 1):
        if (a['section'] != 'studio' or a['kind'] != 'article' or a['edition'] != number
                or a['position'] != index or a['language'] not in ('en', 'hi', 'or')):
            raise ValueError('Invalid edition article')
        parts.append(f'<details id="article-{index}" lang="{a["language"]}"><summary>'
                     f'{e(a["category"])} · <strong>{e(a["title"])}</strong> · {e(a["author"])}</summary>'
                     '<article class="reader article-reader">')
        art = a.get('artwork')
        if art:
            if not re.fullmatch(r'assets/poem-art/studio/20\d\d-\d\d/revision-[1-9]\d*/[\w-]+\.webp', art['src']):
                raise ValueError('Invalid article image path')
            parts.append(f'<figure><img loading="lazy" src="{e(art["src"])}" alt="{e(art["alt"])}" '
                         f'width="{int(art["width"])}" height="{int(art["height"])}">'
                         f'<figcaption>{e(art["credit"])}</figcaption></figure>')
        for paragraph in re.split(r'\n\s*\n', a['text'].replace('\r\n','\n')):
            parts.append('<p>'+e(paragraph).replace('\n','<br>')+'</p>')
        if a.get('credits'):
            parts.append('<p class="byline">'+e(a['credits'])+'</p>')
        parts.append('</article></details>')
    return ''.join(parts)+'</section>'
