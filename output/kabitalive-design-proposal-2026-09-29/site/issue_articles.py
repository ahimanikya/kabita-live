"""Separate edition articles, deliberately excluded from poem counts/readers."""
from html import escape as e
import json,re

def records(root,number=None):
    return [d for p in sorted((root/'content/articles').glob('*.json')) for d in [json.loads(p.read_text())] if d.get('kind')=='article' and d.get('category')=='Book review' and (number is None or d.get('edition')==number)]

def editor_credits(issue):
    rows=issue.get('editors',[])
    if not rows:return ''
    return '<div class="edition-editor-credits">'+''.join(f'<p>{e(x["role"])}: {e(x["name"])}</p>' for x in rows)+'</div>'

def article_contents(root,number):
    rows=records(root,number)
    if not rows:return ''
    return '<section class="section edition-articles" aria-label="Book reviews"><h2>Book review</h2>'+''.join(f'<article><h3><a href="{e(a["route"])}">{e(a["title"])}</a></h3><p class="byline"><a href="poet-{a["writer_id"]}.html">{e(a["author"])}</a> · Print p. {a["print_pages"][0]}</p></article>' for a in rows)+'</section>'

def markup(text):
    return re.sub(r'(Life As It Is(?:: A Collection of Poems)?)',r'<em>\1</em>',e(text))

def render_articles(root,page,crumb):
    for a in records(root):
        body=(crumb(f'<a href="issue-{a["edition"]}.html">Issue {a["edition"]}</a> / Book review')+
          f'<article class="reader article-reader" style="max-width:46rem;margin:2rem auto"><p class="reader-meta"><a href="issue-{a["edition"]}.html">December 2026 · Issue {a["edition"]}</a> · Book review</p><h1>{markup(a["title"])}</h1><p class="byline poem-byline"><a href="poet-{a["writer_id"]}.html">{e(a["author"])}</a></p><div class="prose">'+''.join(f'<p>{markup(p)}</p>' for p in a['paragraphs'])+'</div></article>'+
          f'<nav class="next-prev" aria-label="Edition navigation"><a href="poem-878.html">← Previous poem</a><a href="issue-{a["edition"]}.html#edition-poems">Issue contents</a></nav>')
        page(a['route'],a['title'],body,desc='K. V. Dominic reviews Pradeep Biswal’s Life As It Is, translated by Namita Rani Panda.')
