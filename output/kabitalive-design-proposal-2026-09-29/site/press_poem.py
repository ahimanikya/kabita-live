"""Decorate the published poem reader without rebuilding verse or reader state."""
from html import escape
import json
import re


def apply_poem(root, doc, env):
    payload = re.search(r'<script type="application/json" id="reading-data">(.*?)</script>', doc, re.S)
    if not payload:
        return doc
    data = json.loads(payload[1])
    pid = int(data['id'])
    poem = env['publication_poems'][pid]
    issue = env['publication_by_issue'].get(poem['edition'])
    ids = issue['poem_ids'] if issue else []
    language = {'en': 'English', 'hi': 'Hindi', 'or': 'Odia'}[data['source_language']]
    backlink = '<a href="poems.html">← Poems</a>'
    turns = ''
    if pid in ids:
        pos = ids.index(pid)
        href = f'issue-{issue["number"]}.html#edition-poems'
        backlink = f'<a href="{href}">← {escape(issue["month"])} {issue["year"]}</a>'
        language += f' &nbsp; / &nbsp; {pos + 1:02d} of {len(ids)}'
        previous = (f'<a rel="prev" href="{escape(env["poem_route"](ids[pos-1]))}">← Previous poem</a>'
                    if pos else f'<a href="issue-{issue["number"]}.html">← Issue</a>')
        following = (f'<a rel="next" href="{escape(env["poem_route"](ids[pos+1]))}">Next poem →</a>'
                     if pos+1 < len(ids) else '<a href="archive.html">Archive →</a>')
        turns = (f'<nav class="press-turns" aria-label="Poems in this issue">{previous}'
                 f'<a href="{href}">Contents</a>{following}</nav>')

    rail = (f'<div class="press-reader-bar"><p class="reader-meta">{backlink}</p>'
            '<div hidden class="press-type" role="group" aria-label="Reading appearance">'
            '<button type="button" data-press-adjust="-1" aria-label="Smaller type">A−</button>'
            '<button type="button" data-press-adjust="1" aria-label="Larger type">A+</button>'
            '<button type="button" data-press-theme hidden>Night</button></div></div>')
    opening = '<section class="poem-opening">'
    doc = re.sub(r'<p class="reader-meta">.*?</p>',
                 f'<p class="press-folio">{language}</p>', doc, count=1, flags=re.S)
    doc = doc.replace(opening, rail + opening, 1)
    toolbar = '<div class="poem-toolbar"'
    doc = doc.replace(toolbar, '<div class="press-rule" aria-hidden="true"></div>' + toolbar, 1)
    responses = '<section class="poem-engagement'
    return doc.replace(responses, turns + responses, 1)
