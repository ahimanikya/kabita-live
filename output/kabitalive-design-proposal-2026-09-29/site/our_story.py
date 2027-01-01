"""Apply the approved Our Story narrative, consolidated credits and artistic marks."""
import re


def apply_our_story(site):
    path = site / 'about.html'
    s = path.read_text()
    if 'class="wrap inner-artistic our-story"' in s:
        return
    # Keep the opening artwork and place the introduction beside it.
    intro = '''<h1 id="story" tabindex="-1">Our story</h1>
    <p class="or story-motto" lang="or">ମାଟିର ମହକ · ହୃଦୟର ସ୍ବର</p>
    <p class="story-signature">The fragrance of earth. The voice of the heart.</p>
    <p class="story-intro">Each month, Kabita Live brings together poems in Odia, Hindi and English. Rooted in Odisha, the journal is an initiative of Toshali Literature Trust.</p>
    <div class="story-invitations"><a class="text-link" href="submit.html">Send a poem</a><a class="text-link" href="feedback.html">Write to the editors</a></div>'''
    start = s.index('<div class="page-head-copy">') + len('<div class="page-head-copy">')
    end = s.index('</div>', start)
    s = s[:start] + intro + s[end:]
    start = s.index('<div class="side-layout">')
    end = s.index('<aside class="side-panel">', start)
    s = s[:start] + s[end:]
    s = s.replace('<h2 style="margin-top:28px">', '<h2 style="margin-top:20px">')
    # Equal portrait treatment for the three human editors; reuse approved artwork.
    editors = [
        ('Pradeep Biswal', 'Editor', 'editor-pradeep.html', 'assets/editors/pradeep-biswal-artistic-v2.webp'),
        ('Paresh Kumar Pattnaik', 'Managing Editor', 'editor-paresh.html', 'assets/editors/paresh-kumar-pattnaik-artistic-v2.webp'),
        ('Ahimanikya Satapathy', 'Creative Editor', 'ahimanikya-satapathy.html', 'assets/writers/ahimanikya-satapathy-earth-voice-v1.webp'),
    ]
    for name, role, profile, portrait in editors:
        pattern = r'<h2(?: style="[^"]*")?>' + re.escape(name) + r'</h2><p>' + re.escape(role) + r'</p><a class="text-link" href="' + re.escape(profile) + r'">Profile(?: ↗)?</a>'
        card = (f'<a class="story-editor" href="{profile}"><img src="{portrait}" alt="" '
                f'width="80" height="80" loading="lazy" decoding="async">'
                f'<div><h3>{name}</h3><p>{role}</p></div></a>')
        s, count = re.subn(pattern, lambda _: card, s, count=1)
        assert count == 1, f'Missing About editor: {name}'
    s = s.replace('<span class="eyebrow">The editorial desk</span>', '', 1)
    start = s.index('<aside class="side-panel">')
    end = s.index('</aside></div>', start)
    cards = ''.join(re.findall(r'<a class="story-editor".*?</a>', s[start:end], re.S))
    assert cards.count('class="story-editor"') == 3
    s = (s[:start] + '<section id="editors"><div class="story-heading"><h2>The editors</h2>'
         '<a class="text-link" href="editorial-team.html">Meet the editors</a></div>'
         '<div class="story-people">' + cards + '</div></section>' + s[end+len('</aside></div>'):])
    design = (site / 'templates/our-story-design.html').read_text()
    symbol = (site / 'assets/kabita-live-symbol-ink-voice.svg').read_text()
    logo = ('<svg class="story-design-logo" viewBox="0 0 256 256" width="72" height="72" '
            'aria-hidden="true" focusable="false">' +
            ''.join(re.findall(r'<path\b[^>]+/>', symbol)) + '</svg>')
    design = design.replace('<!-- design-logo -->', logo)
    design = ('<details class="story-design-details" id="design">'
              '<summary id="story-design-title">Design and typography</summary>'
              + design.split('</header>', 1)[1].rsplit('</section>', 1)[0] + '</details>')
    process = (site / 'templates/our-story-ai.html').read_text()
    start = s.index('<details id="credits">')
    end = s.index('<section class="journal-paths">', start)
    privacy = s.index('<section class="colophon" id="privacy">', end)
    s = (s[:start] + '<section class="story-more"><h2>Behind the magazine</h2>'
         + design + s[start:end] + process + s[privacy:])

    def mark(name):
        svg = (site / f'assets/icons/earth-voice-v1/ink/{name}.svg').read_text()
        svg = re.sub(r' role="img"| aria-label="[^"]*"| aria-hidden="[^"]*"| focusable="[^"]*"', '', svg)
        return svg.replace('<svg ', '<svg class="story-mark" aria-hidden="true" focusable="false" ', 1)

    for href, label, motif in [('submit.html', 'Send a poem', 'footer-send-poem'), ('feedback.html', 'Write to the editors', 'footer-contact')]:
        s = s.replace(f'<a class="text-link" href="{href}">{label}</a>', f'<a class="text-link story-action" href="{href}">'+mark(motif)+label+'</a>', 1)
    s = s.replace('class="wrap inner-artistic"', 'class="wrap inner-artistic our-story"', 1)
    s = s.replace('<title>About · Kabita Live</title>', '<title>Our Story · Kabita Live</title>', 1)
    s = s.replace('</head>', '<link rel="stylesheet" href="assets/our-story.css?v=honorarium-20270101"><script defer src="assets/our-story.js?v=4"></script></head>', 1)
    # Native disclosure: collapsed on About, expanded by existing hash navigation.
    privacy_start = s.index('<section class="colophon" id="privacy">')
    privacy_end = s.index('</section>', privacy_start) + len('</section>')
    privacy = s[privacy_start:privacy_end]
    privacy = privacy.replace('<section class="colophon" id="privacy"><h2>A little care for your privacy.</h2>', '<details class="colophon" id="privacy"><summary>Privacy and analytics</summary>', 1)
    privacy = privacy.removesuffix('</section>') + '</details></section>'
    s = s[:privacy_start] + privacy + s[privacy_end:]
    path.write_text(s)
