"""Monthly poetry invitations in the public magazine shell only."""
import re

PEN = ('<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" '
       'stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">'
       '<path d="M3 21 15 9M5 19C4 9 11 3 22 2c-1 5-2 8-5 11l-4 1 2 1Q11 19 5 19ZM11 21h10"/></svg>')
EXCLUDED = {'editor-management.html','editor-workspace.html','author-proof.html',
            'toshali-review.html','monthly-review.html','toshali-anthology-2027.html',
            'component-library.html','submit.html'}
TITLES = {'poets.html':'Have a poem of your own?', 'archive.html':'What will the next issue hold?'}


def invite(name, doc):
    if name in EXCLUDED or '<div class="masthead">' not in doc:
        return doc
    doc = doc.replace('>Send a poem</span><span class="compact-label">Submit</span>',
                      '>Submit Poem</span><span class="compact-label">Submit</span>')
    doc = doc.replace('</head>', '<link rel="stylesheet" href="assets/submission-invitation.css?v=1"></head>', 1)
    mark = '</nav></div>'
    doc = doc.replace(mark, '</nav><a class="write-link write-top" href="submit.html">'
                      + PEN + 'Submit Poem</a></div>', 1)
    if name == 'index.html':
        doc, count = re.subn(r'<a class="ph-read" href="(issue-\d+\.html)">.*?</a>',
            r'<div class="issue-actions"><a class="ph-read" href="\1">Read current issue '
            r'<span aria-hidden="true">→</span></a><a class="write-link" href="submit.html">'
            + PEN + 'Submit Poem</a></div>', doc, count=1)
        if not count:
            raise ValueError('Current issue link missing')
    if name in TITLES or 'kl-press kl-poem ' in doc:
        title = TITLES.get(name, 'A page for your words')
        invitation = ('<aside class="write-note" aria-label="From the editors" data-pagefind-ignore>'
                      + PEN + '<div><span>From the editors</span><h2>' + title + '</h2>'
                      '<p>We welcome poems in Odia, Hindi and English all year.</p></div>'
                      '<a class="write-link" href="submit.html">Submit Poem</a></aside>')
        # Quiet reading has its own nested main. Stay outside its dialog.
        before, closing, after = doc.rpartition('</main>')
        if not closing:
            raise ValueError(name)
        doc = before + invitation + closing + after
    return doc
