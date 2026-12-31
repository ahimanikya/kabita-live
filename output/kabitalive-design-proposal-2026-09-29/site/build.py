from pathlib import Path
from html import escape as e
import json
import hashlib
from writer_names import display_names, load_writer_profiles, writer_aliases
R=Path(__file__).resolve().parent
exec(compile((R/'imagery.py').read_text(),str(R/'imagery.py'),'exec'),globals())
header_separator=(R/'assets/header-separator-connected.svg').read_text()
exec((R/'link-marks.py').read_text())
poems=[dict(id=809,slug='dokana',title='ଦୋକାନ',author='Narmada Nilotpala',native='ନର୍ମଦା ନୀଳୋତ୍ପଳା',lang='or',label='ଓଡ଼ିଆ',initial='NN',lines=['ବନ୍ଦ ହୋଇଗଲା ଦୋକାନ','ସବୁ ଖୁସିର ପର୍ବରେ ପଡିଗଲା ପହଡ଼ ।']),dict(id=810,slug='kshanika',title='क्षणिका',author='Sabita Singh Meera',native='सविता सिंह मीरा',lang='hi',label='हिन्दी',initial='SM',lines=['गांव का सुनसान प्लेटफार्म,','बरसती बूँदों की छांव,']),dict(id=814,slug='drink',title='Drink',author='Majrooh Rashid',native='',lang='en',label='English',initial='MR',lines=['Every evening','late into the night','I drink life','draught by draught'])]
writers=json.loads((R/'data/writers.json').read_text())
section_art=json.loads((R/'section-art.json').read_text())
pages=[]
exec(compile((R/"standalone-support.py").read_text(),str(R/"standalone-support.py"),"exec"),globals())
publication_root=R/'content/editions'
publication_issues=json.loads((publication_root/'index.json').read_text()) if (publication_root/'index.json').exists() else []
homepage_issues=sorted(publication_issues,key=lambda issue:issue['number'],reverse=True)
current_home_issue=homepage_issues[0]
current_home_url=f'issue-{current_home_issue["number"]}.html'
publication_poems={}
publication_archived={p['id']:p for path in publication_root.glob('*/poem-*.json')
                      for p in [json.loads(path.read_text())] if p.get('status')=='archived'}
for issue in publication_issues:
 for ident in issue['poem_ids']:
  publication_poems[ident]=json.loads((publication_root/f'issue-{issue["number"]:02d}'/f'poem-{ident}.json').read_text())
if (publication_root/'unassigned/index.json').exists():
 for ident in json.loads((publication_root/'unassigned/index.json').read_text()):
  publication_poems[ident]=json.loads((publication_root/'unassigned'/f'poem-{ident}.json').read_text())
# Display-only casing: preserve exact captured poetry and reject stale overrides.
title_overrides=json.loads((R/'data/poem-title-overrides.json').read_text())
for ident,override in title_overrides.items():
 poem=publication_poems[int(ident)]
 assert poem['title']==override['source_title'], f'Stale title override: {ident}'
 poem['title']=override['display_title']
writer_display_names=display_names(R)
writer_identity_aliases=writer_aliases(R)
canonical_writer=lambda ident:writer_identity_aliases.get(ident,ident)
profile_routes.update({ident:f'poet-{canonical}.html' for ident,canonical in writer_identity_aliases.items()})
for poem in publication_poems.values():
 if poem['writer_id'] in writer_display_names and not poem.get('preserve_submitted_byline'):poem['author']=writer_display_names[poem['writer_id']]
 poem['writer_id']=canonical_writer(poem['writer_id'])
publication_readers={sample_routes.get(ident,f'poem-{ident}.html'):p for ident,p in publication_poems.items()}
def footer_navigation():
 items=[('Our story','about.html','footer-story'),('Privacy','about.html#privacy','earth-voice'),('Send a poem','submit.html','footer-send-poem'),('Contact','contact.html','footer-contact'),('Facebook','https://www.facebook.com/profile.php?id=61594946730649','footer-facebook')]
 links=[]
 for label,url,icon in items:
  mark=(R/f'assets/icons/earth-voice-v1/ink/{icon}.svg').read_text().replace('<svg ', f'<svg class="footer-icon" data-footer-icon="{icon}" ',1) if icon else ''
  if 'aria-hidden' not in mark:mark=mark.replace('<svg ', '<svg aria-hidden="true" focusable="false" ',1)
  external=url.startswith('https:')
  name=label+(' (external link, opens in a new tab)' if external else '')
  attrs=' target="_blank" rel="noopener noreferrer"' if external else ''
  links.append(f'<a href="{url}" aria-label="{name}" title="{name}"{attrs}>{mark}<span class="footer-link-label">{label}</span></a>')
 return ''.join(links)

def page(file,title,body,active='',desc=''):
 if file.startswith(('poet-','editor-')):
  for override in title_overrides.values():
   body=body.replace(e(override['source_title']),e(override['display_title']))
 from article_engagement import append_article_responses
 body=append_article_responses(R,file,body)
 if file in ('issue-48.html','thirty-languages-and-the-journey-of-a-poem.html','poem-385.html','poem-727.html','article-life-as-it-is.html'):
  from article_engagement import CONTEXTS
  content_id,language=CONTEXTS.get(file,('', 'en' if file=='article-life-as-it-is.html' else 'or'))
  from engagement_footer import share_action, feedback_link, sharing_fields
  sharing=f'data-page-sharing data-title="{e(title)}" lang="{language}"'
  if 'data-article-responses' in body:
   body=body.replace('class="article-responses response-footer"',f'class="article-responses response-footer" {sharing}',1)
  else:
   body+=f'<section class="article-responses response-footer" {sharing} aria-label="Share this page"><div class="response-actions">'+feedback_link(file.removeprefix('poem-').removesuffix('.html'))+share_action()+ '</div>'+sharing_fields()+'</section>' 
 if file=='search.html':active='Poems'
 if file not in REVIEW_FILES: body=reader_copy(body)
 analytics_scripts='' if file in REVIEW_FILES else '<script defer src="assets/analytics.js"></script>'
 if file!='index.html' and file not in REVIEW_FILES:
  analytics_scripts+='<link rel="stylesheet" href="assets/mobile-artwork.css?v=1">'
 if 'id="reading-data"' in body: analytics_scripts+='<link rel="stylesheet" href="assets/poem-reader.css?v=3"><script type="module" src="assets/poem-reader.js?v=9"></script>'
 if 'id="focus-edition-data"' in body: analytics_scripts+='<link rel="stylesheet" href="assets/poem-experience.css?v=26"><script type="module" src="assets/poem-experience.js?v=23"></script>'
 if file=='contact.html': analytics_scripts+='<script type="module" src="assets/private-feedback.js"></script>'
 if 'data-page-sharing' in body: analytics_scripts+='<script defer src="assets/page-share.js?v=compact-20261015"></script>'
 if 'data-article-responses' in body: analytics_scripts+='<script type="module" src="assets/engagement.js?v=reader-status-20261102"></script>'
 if 'data-article-responses' in body or 'data-page-sharing' in body: analytics_scripts+='<link rel="stylesheet" href="assets/article-engagement.css?v=compact-20261015"><link rel="stylesheet" href="assets/engagement.css?v=compact-20261015">'
 if 'data-poem-engagement=' in body: analytics_scripts+='<link rel="stylesheet" href="assets/engagement.css?v=compact-20261015"><script type="module" src="assets/engagement.js?v=reader-status-20261102"></script>'
 poem=publication_readers.get(file) or next((p for p in poems if file=='poem-'+p['slug']+'.html'),None)
 share_records=[dict(id=poem['id'],title=poem['title'],author=poem['author'],lang=poem.get('language',poem.get('lang')),issue=poem.get('edition',47),reader=file)] if poem else poems
 paper='cotton-paper'
 if poem:
  paper=['monsoon-wash','earth-wash'][int(hashlib.sha256(f"kabita-live-paper:{poem['id']}".encode()).hexdigest(),16)%2]
 pages[:]=[p for p in pages if p[0]!=file]
 pages.append((file,title,desc))
 nav=''.join(f'<a href="{url}"'+(' aria-current="page"' if active==name else '')+f'>{name}</a>' for name,url in [('Current issue',current_home_url),('Poems','poems.html'),('Poets','poets.html'),('Editors','editorial-team.html'),('Archive','archive.html')])
 if file not in REVIEW_FILES: nav+='''<button type="button" class="appearance-toggle" data-theme-toggle aria-label="Theme: System. Switch to Light." title="Theme: System. Switch to Light." data-theme="system" hidden><svg class="theme-system" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="13" rx="1.5"/><path d="M9 21h6m-3-4v4"/></svg><svg class="theme-moon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20.3 14.4A8.7 8.7 0 0 1 9.6 3.7 8.7 8.7 0 1 0 20.3 14.4Z"/></svg><svg class="theme-sun" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/></svg><span class="appearance-label">Theme: System</span></button>'''
 if 'class="writer-hero"' in body:
  body=body.replace('<section class="writer-hero">','<section class="writer-hero"><div class="writer-identity">',1)
  start=body.index('class="writer-hero"');end=body.index('</section>',start);body=body[:end]+'</div>'+site_art(file)+body[end:]
 else:
  body=body.replace(site_art(),site_art(file),1)
 doc=f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>{e(title)} · Kabita Live</title><link rel="preload" href="assets/fonts/NotoSerifOriya-Variable.woff2" as="font" type="font/woff2" crossorigin><link rel="icon" href="assets/kabita-live-symbol.svg"><link rel="stylesheet" href="assets/style.css?revision=browser-font-20261006"><script defer src="assets/app.js?revision=reader-search-20261102"></script>{analytics_scripts}</head><body class="journal-paper {paper}{' site-theme' if file not in REVIEW_FILES else ''}{' poem-page' if poem else ''}">{'<script src="assets/appearance.js"></script>' if file not in REVIEW_FILES else ''}<a class="skip" href="#main">Skip to content</a><header class="wrap site-header"><div class="masthead"><a class="brand" href="index.html" aria-label="Kabita Live home"><img src="assets/kabita-live-symbol.svg" alt=""><span><span class="brand-title">Kabita Live</span></span></a><button type="button" class="menu menu-icon" aria-label="Open menu" aria-expanded="false" aria-controls="navigation"><svg class="menu-open-mark" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 6H20M4 12H20M4 18H16"/></svg><svg class="menu-close-mark" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 6L18 18M18 6L6 18"/></svg></button><nav class="nav" id="navigation" aria-label="Main navigation">{nav}</nav></div><div class="header-separator" aria-hidden="true">{header_separator}</div></header><main id="main" class="wrap{' home-refined' if file=='index.html' else ''}" tabindex="-1">{body}</main><footer id="footer" class="wrap footer footer-simple"><div class="earth-edge" aria-hidden="true"></div><div class="footer-line"><div class="footer-identity"><p class="footer-credit"><strong>Kabita Live</strong> · An initiative of Toshali Literature Trust</p><p class="footer-credit footer-ownership">Poetry belongs to its respective authors.</p></div><nav class="footer-links" aria-label="Footer">{footer_navigation()}</nav></div></footer><dialog id="share-dialog" aria-labelledby="share-heading"><div class="dialog-head"><h2 id="share-heading">Let a poem travel.</h2><button data-close aria-label="Close sharing">×</button></div><p class="small muted">Share the poem with its title and poet intact.</p><div id="share-card" class="quote-card"></div><div class="share-options"><button class="btn solid" id="copy-link">Copy link</button><button class="btn" id="native-share">Share…</button><button class="btn" id="copy-caption">Copy caption</button></div><div class="share-options"><a id="whatsapp" class="text-link" target="_blank" rel="noopener noreferrer">WhatsApp ↗</a><a id="facebook" class="text-link" target="_blank" rel="noopener noreferrer">Facebook ↗</a></div><label class="label" for="share-url">Poem link</label><input id="share-url" readonly><p class="status" id="share-status" role="status"></p></dialog><script type="application/json" id="poem-data">{json.dumps(share_records,ensure_ascii=False).replace(chr(60), chr(92)+"u003c")}</script></body></html>'''
 # One-page footer trial explicitly requested; wider rollout awaits review.
 if file=='archive.html':
  art='<div class="footer-art-row" aria-hidden="true"><div class="footer-watercolor-boat"></div></div>'
  doc=doc.replace('<div class="earth-edge" aria-hidden="true"></div>',art,1).replace('class="wrap footer footer-simple"','class="wrap footer footer-simple footer-art-trial"',1).replace('</head>','<link rel="stylesheet" href="assets/footer-art-trial.css?v=3"></head>')
 if 'jan-byline' in doc or 'assets/january51/' in doc or 'jan-mark' in doc:
  styles='<link rel="stylesheet" href="assets/january51/bylines.css">'
  # Archive lists only need the badge styles, without January's row layout.
  if 'jan-mark' in doc and 'jan-byline' not in doc and 'assets/january51/' not in doc:
   styles='<style>'+(R/'assets/january51/bylines.css').read_text().split('.jan-byline{',1)[0]+'</style>'
  if file=='issue-51.html':
   styles+='<link rel="stylesheet" href="assets/january51/editorial.css">'
  doc=doc.replace('</head>',styles+'</head>',1)
 (R/file).write_text(quiet_link_marks(doc))
def site_art(file=None):
 slug=section_art.get(file)
 if file and file.startswith('review-') and file.removeprefix('review-').removesuffix('.html').isdigit():slug=section_art['review.html']
 if slug:
  return f'<figure class="opening-art" aria-hidden="true"><img src="assets/section-art/{slug}.webp" srcset="assets/section-art/{slug}-640.webp 640w, assets/section-art/{slug}.webp 1536w" sizes="(max-width: 600px) 70vw, (max-width: 1224px) 40vw, 464px" alt="" width="1536" height="1024" decoding="async"></figure>'
 return '<figure class="opening-art opening-art--legacy" aria-hidden="true"><img src="assets/odisha-watercolour.webp" alt="" width="2172" height="724"></figure>' 
def head(kicker,title,desc=''):
 return f'<section class="page-head"><div class="page-head-copy"><span class="eyebrow">{kicker}</span><h1>{title}</h1>'+ (f'<p>{desc}</p>' if desc else '')+'</div>'+site_art()+'</section>' 
def crumb(text):return f'<div class="breadcrumb"><a href="index.html">Home</a> / {text}</div>'
def btn(text,url,solid=True):return f'<a class="btn {"solid" if solid else ""}" href="{url}">{text} <span aria-hidden="true">↗</span></a>'
def filters():return '<h2 class="sr-only">Poems in this issue</h2><div class="filter-heading"><span class="label">Reading language</span><button class="text-link" id="filter-reset" hidden>Clear filters</button></div><div class="filter" role="group" aria-label="Filter reading language">'+''.join(f'<button data-language="{v}" aria-pressed="{str(v=="all").lower()}" lang="{v if v!="all" else "en"}">{n}</button>' for v,n in [('all','All languages'),('or','ଓଡ଼ିଆ'),('hi','हिन्दी'),('en','English')])+'</div><p class="filter-status" id="filter-status" role="status" aria-live="polite" aria-atomic="true"></p>'
def rows(items=poems):
 return '<div class="poem-list">'+''.join(f'<article class="poem-row" data-lang="{p["lang"]}" data-search="{e(p["title"]+" "+p["author"]+" "+p["native"])}"><span class="number">0{i+1}</span><h3 class="{p["lang"]}" lang="{p["lang"]}"><a href="poem-{p["slug"]}.html">{p["title"]}</a></h3><a class="byline row-author" href="poet-{p["slug"]}.html">{p["author"]}<br><small>{p["label"]} · Issue 47</small></a><a class="arrow" href="poem-{p["slug"]}.html" aria-label="Read {p["title"]}">↗</a></article>' for i,p in enumerate(items))+'</div><p class="empty" id="empty-results" hidden>No poems match this search. Try another name or choose all languages.</p>'
cover_catalogue=json.loads((R/'cover-catalogue.json').read_text())
cover_by_number={p['number']:p for p in cover_catalogue}
cover_dates={n:p['date'] for n,p in cover_by_number.items()}
def cover(n,cls='',*,card=False):
 from cover_layout import render_cover
 return render_cover(R,n,cover_by_number[n]['alt'],card=card)
def coverpair(n,*,card=False,local=False):
 from cover_layout import render_cover_pair
 p=cover_by_number[n]
 return render_cover_pair(R,n,p['alt'],p['title'],p['story'],p['date'],card=card,local=local)
def coverstory(n):
 p=cover_by_number[n]
 refs=' '.join(f'<a class="text-link" href="{e(ref["url"])}" target="_blank" rel="noopener noreferrer">{e(ref["label"])} ↗</a>' for ref in p.get('sources',[]))
 return f'<details class="cover-story"><summary>Cover image story<span class="sr-only"> · Issue {n}</span></summary><div><p class="story-title">{e(p["title"])}</p><p>{e(p["story"])}</p><p class="cultural-note"><strong>Cultural connection</strong><br>{e(image_caption(p["artwork"]))}</p>{refs}</div></details>'
def covercards(numbers=(47,46,45),downloads=False):
 result='<div class="cover-grid">'
 for n in numbers:
  p=cover_by_number[n];url=f'issue-{n}.html'
  result+=f'<article class="issue-card" data-issue-year="{p["year"]}">{coverpair(n,card=True)}<h3><a href="{url}">Issue {n}</a></h3><p>{p["date"]}</p>'
  if downloads: result+=f'<p class="cover-art-title">{e(p["title"])}</p><a class="text-link" href="{p["artwork"].replace(".webp",".png")}" download>Download artwork ↧</a> <a class="text-link" href="{p["artwork"].replace(".webp","-cover.svg")}" download>Cover with masthead ↧</a>'
  result+=coverstory(n)+'</article>'
 return result+'</div>'
def homepage_covercards():
 result='<div class="cover-grid">'
 for i,issue in enumerate(homepage_issues[1:4]):
  n=issue['number']
  p=cover_by_number[n];url=f'issue-{n}.html'
  compact=' compact-on-phone' if i else ''
  result+=f'<article class="issue-card{compact}" data-issue-year="{p["year"]}">{coverpair(n,card=True)}<div class="compact-issue-copy"><h3><a href="{url}">Issue {n}</a></h3><p>{p["date"]}</p><p class="home-cover-title">{e(p["title"])}</p><a class="text-link" href="{url}">Read this edition</a></div></article>'
 return result+'</div>'
def people():return ''.join(f'<a class="person" data-search="{p["author"]} {p["native"]}" data-lang="{p["lang"]}" href="poet-{p["slug"]}.html"><span class="initial" aria-hidden="true">{p["initial"]}</span><span><h3>{p["author"]}</h3><span class="small muted">{p["label"]} · Contributor</span></span></a>' for p in poems)
home_featured=json.loads((R/'data/home-featured.json').read_text())
def home_excerpt(text,language):
 # Homepage excerpts are display selections; validated source text remains intact.
 lines=[line.strip() for line in text.splitlines() if line.strip()][:4]
 if language=='or':
  lines=[line.translate(str.maketrans('', '', '।॥|')).rstrip() for line in lines]
 return '\n'.join(lines)
def cards():
 from home_features import render_home_features
 return render_home_features(R,current_home_issue,publication_poems,profile_routes,sample_routes,home_excerpt,editions=homepage_issues)

editors=json.loads((R/'editor-profiles.json').read_text())
def editorial_people():
 return '<section class="section home-editors" aria-labelledby="home-editors-title"><div class="section-head"><h2 id="home-editors-title">The editors</h2><a class="text-link" href="editorial-team.html">Meet the editors</a></div><div class="home-editor-grid">'+''.join(f'<article class="home-editor"><a class="home-editor-portrait" href="editor-{p["slug"]}.html" aria-label="Read about {e(p["name"])}"><img src="{p["portrait"].replace(".webp","-88.webp")}" srcset="{p["portrait"].replace(".webp","-88.webp")} 1x, {p["portrait"].replace(".webp","-176.webp")} 2x" alt="" width="88" height="100" loading="lazy" decoding="async"></a><div><span class="eyebrow">{e(p["role"])}</span><h3><a href="editor-{p["slug"]}.html">{e(p["name"])}</a></h3><p>{e(p["summary"])}</p></div></article>' for p in editors)+'<article class="home-editor"><a class="home-editor-portrait" href="ahimanikya-satapathy.html" aria-label="Read about Ahimanikya Satapathy"><img src="assets/writers/ahimanikya-satapathy-earth-voice-v1.webp" alt="" width="88" height="100" loading="lazy" decoding="async"></a><div><span class="eyebrow">Creative Editor</span><h3><a href="ahimanikya-satapathy.html">Ahimanikya Satapathy</a></h3><p>Art, design and a shared literary home.</p></div></article>'+'</div></section>'
page('index.html','Home',f'''<section class="home-opening opening-1 intro-choice" aria-labelledby="home-signature"><div class="home-invitation"><span class="eyebrow">{e(current_home_issue["month"])} {current_home_issue["year"]} · Issue {current_home_issue["number"]} · {len(current_home_issue["poem_ids"])} poems</span><h1 id="home-signature" lang="or"><span class="signature-earth">ମାଟିର ମହକ</span><br><span class="signature-voice">ହୃଦୟର ସ୍ବର</span></h1><p class="home-translation">The fragrance of earth.<br>The voice of the heart.</p>{btn('Read this edition',current_home_url)}<p class="home-languages">Monthly poetry · Odia, Hindi &amp; English</p><p class="epigraph">“Poetry is an echo,<br>asking a shadow to dance.”</p></div><figure class="home-art"><img src="assets/home/life-after-rain.webp" srcset="assets/home/life-after-rain-768.webp 768w, assets/home/life-after-rain.webp 1536w" sizes="(max-width: 760px) calc(100vw - 40px), (max-width: 1224px) 55vw, 640px" alt="A rain-washed earthen courtyard opens onto a pond and green fields; an indigo doorway, brass vessel and white threshold drawing suggest a quiet Odisha home." width="1536" height="1024" fetchpriority="high" decoding="async"><figcaption><span>{e(image_caption("assets/home/life-after-rain.webp"))}</span></figcaption></figure></section><section id="featured-poems" class="section home-poem-cards"><div class="section-head"><h2>A poem to begin with.</h2><a class="text-link" href="poems.html">All poems ↗</a></div>{cards()}</section><section class="section"><div class="section-head"><h2>Recent editions</h2><a class="text-link" href="archive.html">All editions ↗</a></div>{homepage_covercards()}</section>{editorial_people()}''',desc='A calm poetic invitation, one main reading action, poems, writers and cover archive.')
for n in [47,46,45]:
 current=n==47
 body=crumb(f'<a href="archive.html">Archive</a> / Issue {n}')+f'<section class="issue-intro">{cover(n,"" if current else "rust")}<div><span class="eyebrow">{"Current issue" if current else "From the archive"} · No. {n} · {cover_dates[n]}</span><h1>{"September, 2026" if current else f"Issue {n}"}</h1><p class="signature" lang="or">ମାଟିର ମହକ · ହୃଦୟର ସ୍ବର</p><p>{"A selection of published voices in Odia, Hindi and English. Explore the contents at your own pace." if current else "A place for every issue, with its original publication details and complete contents."}</p></div></section>'
 body+=coverstory(n)
 if current:body+='<div class="section-head"><h2>Inside this issue</h2><span class="small muted">3 sample poems</span></div>'+filters()+rows()+'<p class="reader-note">Design preview: three representative poems from the issue. The complete contents will be retained in production.</p>'
 else:body+='<section class="notice"><strong>Historical issue layout</strong><p>The issue number and date are verified from the journal’s public records. Its complete contents and editorial material have not been imported into this design preview.</p></section><div class="section-head"><h2>Open these pages.</h2></div>'+btn('Read the original issue',f'https://kabitalive.com/archive-view.php?id={n+11}')+' '+btn('Explore the current issue','issue-47.html',False)
 body+='<div class="next-prev"><a href="archive.html"><small>COLLECTION</small>← All issues</a>'+f'<a href="issue-{46 if n==47 else 47}.html"><small>{"PREVIOUS ISSUE" if n==47 else "CURRENT ISSUE"}</small>Issue {46 if n==47 else 47} →</a></div>'
 page(f'issue-{n}.html',f'Issue {n}',body,'Current issue' if current else 'Archive','Cover, issue identity, multilingual contents and adjacent issues.')
page('poems.html','Poems',head('The reading room','Find a poem.<br>Stay a little longer.','Browse by language, title, or poet. Each poem keeps its own voice.')+'<div class="search-field"><label><span class="label">Search this selection</span><input id="list-search" type="search" placeholder="Poem title or poet’s name"></label></div>'+filters()+rows()+'<p class="reader-note">Three representative poems are included in this preview.</p>','Poems','Searchable multilingual poem collection.')
art_alts={'dokana':'A closed indigo shop shutter above a rain-dark earth threshold.','kshanika':'An empty railway platform and bench recede into monsoon mist.','drink':'An earthen cup at a timber window overlooking quiet evening water.'}
for i,p in enumerate(poems):
 other=poems[(i+1)%3]
 body=crumb(f'<a href="issue-47.html">September 2026 · Issue 47</a> / {p["label"]}')+f'''<section class="poem-opening"><div class="poem-heading"><span class="eyebrow">{p['label']} · Poetry</span><h1 class="{p['lang']}" lang="{p['lang']}">{p['title']}</h1><p class="byline"><a class="text-link" href="poet-{p['slug']}.html">{p['author']}</a></p></div><figure class="poem-art"><img src="assets/poem-art/{p['slug']}.webp" alt="{art_alts[p['slug']]}" width="1536" height="1024"></figure></section><div class="reading-layout"><article class="reader"><div class="reader-tools"><button data-share="{p['id']}">Share</button></div><div class="verse {p['lang']}" lang="{p['lang']}">{''.join('<span class="line">'+e(line)+'</span>' for line in p['lines'])}</div><img class="end-mark" src="assets/kabita-live-symbol.svg" alt=""><p class="reader-note">Opening excerpt · Design preview<br>The full poem remains available on the original site.</p><a class="text-link" href="https://kabitalive.com/poemview.php?id={p['id']}" target="_blank" rel="noopener noreferrer">Read the full published poem ↗</a><div class="author-summary"><span class="initial" aria-hidden="true">{p['initial']}</span><div><h2>{p['author']}</h2><p class="small muted">Contributor · {p['label']}</p><a class="text-link" href="poet-{p['slug']}.html">Visit the poet’s page ↗</a></div></div><details><summary class="text-link">Leave a reading response</summary><form class="form-stack" data-demo="response"><label><span class="label">Your name</span><input required name="name" autocomplete="name"></label><label><span class="label">Your response</span><textarea required name="message"></textarea></label><p class="small muted">Responses would be reviewed before appearing. This preview sends nothing.</p><button class="btn" type="submit">Preview response</button><p class="status" role="status"></p></form></details><div class="next-prev"><a href="issue-47.html"><small>RETURN TO</small>The issue</a><a href="poem-{other['slug']}.html"><small>EXPLORE ANOTHER LANGUAGE</small>{other['title']} →</a></div></article><aside class="reading-aside"><p>September 2026<br>Issue 47 · {p['label']}</p><a class="text-link" href="issue-47.html">All poems in this issue ↗</a><br><a class="text-link" href="contact.html?reason=correction&amp;poem={p['id']}">Suggest a correction ↗</a></aside></div>'''
 page(f'poem-{p["slug"]}.html',p['title'],body,'Poems',f'{p["label"]} reader with size, night mode, sharing and response states.')
 w=writers[p['slug']]
 year_options=''.join(f'<option value="{year}">{year}</option>' for year in sorted({x[4] for x in w['works']},reverse=True))
 contributions=''
 for year in sorted({x[4] for x in w['works']},reverse=True):
  contributions+=f'<section class="contribution-year" data-year="{year}"><h3>{year}</h3>'
  for wid,title,issue,month,yr in [x for x in w['works'] if x[4]==year]:
   url=f'poem-{p["slug"]}.html' if wid==p['id'] else f'https://kabitalive.com/poemview.php?id={wid}'
   target='' if wid==p['id'] else ' target="_blank" rel="noopener noreferrer"'
   contributions+=f'<article class="contribution-row" data-contribution="{e(title)} {year}"><div><h4 class="{p["lang"]}" lang="{p["lang"]}"><a href="{url}"{target}>{e(title)}</a></h4><p>Issue {issue} · {month} {year}</p></div><a class="text-link" href="{url}"{target} aria-label="Read {e(title)}">Read ↗</a></article>'
  contributions+='</section>'
 profile=crumb('<a href="poets.html">Poets</a> / '+p['author'])+f'<section class="writer-hero"><div class="writer-portrait"><span class="initial" role="img" aria-label="Initials; portrait pending approval">{p["initial"]}</span><p>Writer portrait<br>pending approval</p></div><div><span class="eyebrow">The voice behind the words · {p["label"]}</span><h1>{p["author"]}</h1>'+(f'<p class="writer-native {p["lang"]}" lang="{p["lang"]}">{p["native"]}</p>' if p['native'] else '')+f'<p class="writer-bio">{e(w["bio"])}</p><a class="text-link" href="{w["source"]}" target="_blank" rel="noopener noreferrer">Original writer profile ↗</a><div class="writer-facts"><span>{len(w["works"])} contributions listed</span><span>{min(x[4] for x in w["works"])}–{max(x[4] for x in w["works"])}</span></div></div></section><section class="writer-work"><div class="section-head"><h2>A voice across the pages.</h2><span class="small muted">Published work, newest first</span></div><div class="contribution-filters"><label><span class="label">Search this writer’s work</span><input id="contribution-search" type="search" placeholder="Title"></label><label><span class="label">Year</span><select id="contribution-year"><option value="all">All years</option>{year_options}</select></label></div>{contributions}<p id="contribution-empty" class="empty" hidden>No contributions match. Try another title or year.</p><p class="reader-note">Contribution titles and dates are from the existing profile. Earlier works open their original published pages; the current issue opens the design preview. An editor-approved portrait, fuller biography and verified personal links can be added without inventing details.</p></section><a class="text-link" href="poets.html">← All writers</a>'
 page(f'poet-{p["slug"]}.html',p['author'],profile,'Poets','Dedicated writer profile, sourced biography, searchable contributions grouped by year.')
page('poets.html','Poets',head('Contributors','A gathering of voices.','Find the people whose words give the journal its life.')+'<div class="search-field"><label><span class="label">Find a poet</span><input id="list-search" type="search" placeholder="Name in any of the three scripts"></label></div>'+filters()+'<div class="two">'+people()+'</div><p class="empty" id="empty-results" hidden>No poets match. Try another name or language.</p><p class="reader-note">Representative profiles; the complete contributor directory will be retained.</p>','Poets','Search, reading-language filters and portrait-free identities.')
page('archive.html','Archive',head('The collection','Every issue,<br>another beginning.','A lasting home for the journal, with a clear path back to every poem.')+'<div class="section-head"><h2>Recent issues</h2><div class="filter" role="group" aria-label="Archive view"><button data-view="grid" aria-pressed="true">Covers</button><button data-view="list" aria-pressed="false">List</button></div></div>'+covercards()+'<p class="reader-note">Three issue layouts shown. The full archive and its original dates will be migrated, with year and language filters added against the verified records.</p>','Archive','Distinctive cover collection and compact list alternative.')
page('about.html','About',head('Our story','Rooted in Odisha.<br>Open to the world.','A monthly meeting place for poems in Odia, Hindi and English.')+'<img class="about-art" src="assets/odisha-watercolour.webp" alt="Soft watercolor study of wetland plants, water and an Odisha-inspired shoreline."><div class="side-layout"><div class="prose"><span class="eyebrow">Proposed editorial introduction</span><p>Some words carry the fragrance of the place they come from. Others open a door to somewhere we have never been. This journal makes room for both.</p><h2>A familiar name. A fresh page.</h2><p>Kabita Live continues with the name its readers know. Its renewed visual identity gives that familiar literary home a more expressive Odia presence.</p><p class="or" lang="or">ମାଟିର ମହକ · ହୃଦୟର ସ୍ବର</p><p>The fragrance of earth. The voice of the heart.</p><h2>A familiar poetic invitation.</h2><p><em>“Poetry is an echo, asking a shadow to dance.”</em></p><p>The existing epigraph stays with the journal, welcoming readers across its three languages.</p></div><aside class="side-panel"><span class="eyebrow">The editorial desk</span><h2>Pradeep Biswal</h2><p>Editor</p><h2 style="margin-top:28px">Paresh Kumar Pattnaik</h2><p>Managing Editor</p><a class="text-link" href="contact.html">Write to the editors ↗</a><hr style="border:0;border-top:1px solid var(--line);margin:25px 0"><h2>Your words belong here.</h2><p>Visit the submissions page for the path from a manuscript to the journal.</p><a class="text-link" href="submit.html">Sending a poem ↗</a></aside></div>','About','Mission, identity refresh, both signatures and editorial team.')
page('submit.html','Submissions',head('For poets','Send us your words.','Poetry in Odia, Hindi and English. A simple, human route to the editorial desk.')+'<div class="side-layout"><div>'+''.join(f'<section class="step"><span class="eyebrow">0{i}</span><div><h2>{title}</h2><p>{body}</p></div></section>' for i,title,body in [(1,'Keep the poem’s shape.','Include the poem title, your preferred name and the original line and stanza breaks.'),(2,'Tell us about the work.','Identify its language and let the editor know if it is a translation or has appeared elsewhere.'),(3,'Introduce yourself.','Add a short biography and the contact address you would like the editors to use.')])+'<div class="notice">These are proposed submission prompts. File formats, eligibility, permissions, deadlines and response expectations must be confirmed by the editor before launch.</div></div><aside class="side-panel"><h2>By email</h2><p>Use the journal’s existing editorial address.</p><p style="overflow-wrap:anywhere;margin:20px 0">kabitaliveweb@gmail.com</p>'+btn('Open email draft','mailto:kabitaliveweb@gmail.com?subject=Poetry%20submission')+'<p class="small muted" style="margin-top:20px">Your email app opens a draft. Nothing is sent automatically.</p></aside></div>',desc='Clear submission preparation and existing email route; no invented deadline.')
page('contact.html','Contact',head('The editorial desk','Contact the editors','For a note to the editors, a correction, or a question about the journal.')+'<div class="side-layout"><form class="form-stack" data-demo="contact"><label><span class="label">What would you like to write about?</span><select name="reason" id="contact-reason"><option value="note">A note to the editors</option><option value="correction">A correction</option><option value="submission">A submission question</option></select></label><label><span class="label">Your name</span><input name="name" autocomplete="name" required></label><label><span class="label">Email</span><input name="email" type="email" autocomplete="email" required></label><label><span class="label">Poem link, if relevant</span><input name="poem" id="correction-url" type="url"></label><label><span class="label">Your message</span><textarea name="message" required></textarea></label><p class="small muted">All fields are required except the poem link. This preview sends and stores nothing.</p><button class="btn solid">Preview message</button><p class="status" role="status"></p></form><aside class="side-panel"><span class="eyebrow">Correspondence</span><h2>A direct line.</h2><a class="text-link" style="overflow-wrap:anywhere" href="mailto:kabitaliveweb@gmail.com">kabitaliveweb@gmail.com</a><p style="margin-top:25px"><a class="editor-contact-link" href="editor-pradeep.html">Pradeep Biswal <span>Editor</span></a><a class="editor-contact-link" href="editor-paresh.html">Paresh Kumar Pattnaik <span>Managing Editor</span></a></p><p style="margin-top:25px">Corrections go to the editorial desk. Reading responses remain with their poem.</p></aside></div>',desc='Private corrections, editorial contact, accessible form and confirmation state.')
page('reviews.html','Book reviews',head('Beyond the poem','The reading continues.','A space for considered conversations with books.')+'<article class="review-feature"><div class="book-placeholder" aria-label="Book cover placeholder"><small>COVER STUDY</small><span>Between<br>the lines.</span><small>REVIEW TEMPLATE</small></div><div><span class="eyebrow">Design sample · Book review</span><h2>A book, read closely.</h2><p>Room for the reviewer’s argument, the book’s details, and the passages that deserve a second look.</p><p class="small muted" style="margin:20px 0">Book and reviewer metadata to be supplied.</p>'+btn('Explore the review layout','review.html',False)+'</div></article><p class="reader-note">Layout sample only. No review or book has been invented or attributed to a real contributor.</p>','Reviews','Book-focused listing with reviewer identity kept separate from book author.')
page('review.html','Review layout',crumb('<a href="reviews.html">Book reviews</a> / Layout sample')+head('Book review · Layout study','Reading between<br>the lines.','A review should make room for both the book and the mind encountering it.')+'<div class="side-layout"><article class="prose"><p class="small muted">Review title, reviewer and article copy pending.</p><p>This is the review’s reading surface: a broad, quiet column for sustained prose, with a little more structure than the poem page.</p><h2>A passage worth returning to</h2><p>Approved quotations can be placed here, clearly distinguished from the reviewer’s own words and accompanied by page references.</p><h2>The conversation continues</h2><p>The final review will retain its author, publication date and issue connection. Related reviews follow below the article.</p><a class="text-link" href="reviews.html">← All reviews</a></article><aside class="side-panel"><div class="book-placeholder"><small>BOOK COVER</small><span>A place<br>for the book.</span><small>PLACEHOLDER</small></div><dl class="meta-list"><dt>Book</dt><dd>To be supplied</dd><dt>Book author</dt><dd>To be supplied</dd><dt>Reviewer</dt><dd>To be supplied</dd><dt>Publisher</dt><dd>To be supplied</dd><dt>Year / ISBN</dt><dd>To be supplied</dd></dl></aside></div>','Reviews','Longform review, book metadata, quote treatment and reading hierarchy.')
page('highlights.html','Highlights',head('Around the journal','Books. Gatherings.<br>Literary life.','A quieter home for announcements, kept separate from the poems.')+'<div class="two"><article class="language-card"><span class="eyebrow">From the existing site · 29 February 2024</span><h2>Shalandi Books</h2><p style="margin:20px 0">An archived literary announcement.</p><a class="text-link" href="highlight.html">View announcement layout ↗</a></article><article class="language-card"><span class="eyebrow">From the existing site · 29 February 2024</span><h2>Toshali Anthology of Poetry 2024</h2><p style="margin:20px 0">Retain the announcement’s original date and source.</p><a class="text-link" href="https://kabitalive.com/adv.php" target="_blank" rel="noopener noreferrer">View original highlights ↗</a></article></div>',desc='Dated literary announcements, without an automatic carousel.')
page('highlight.html','Announcement layout',crumb('<a href="highlights.html">Highlights</a><a href="editorial-team.html">Editorial team</a><a href="feedback.html">Reader letters</a><a href="cover-studies.html">Cover studies</a> / Shalandi Books')+head('Archived announcement · 29 February 2024','Shalandi Books')+'<div class="prose"><p>Announcement layout study.</p><p>The original announcement image, full description and destination link belong here with their original credit. They have not been copied into this preview.</p><a class="text-link" href="https://kabitalive.com/adv.php" target="_blank" rel="noopener noreferrer">Read on the original site ↗</a></div>',desc='Announcement detail with date, artwork space and original destination.')
page('not-found.html','Page not found',head('404 · A missing page','This path has grown quiet.','The page may have moved. Return to the current issue, or look for the poem by title or poet.')+btn('Return to the issue','issue-47.html')+' '+btn('Find a poem','poems.html',False),desc='A useful recovery page that preserves the journal’s tone.')
page('cover-studies.html','47 cover artworks',head('47 editions · One sense of home','Earth. Water.<br>A life in poetry.','Forty-seven artworks. Forty-seven stories of place, craft and everyday life.')+'<div class="palette-strip" aria-label="Cover palette"><span>Ivory</span><span>Laterite</span><span>Sea</span><span>Hearth</span></div><p class="reader-note">New generated cover proposals, paired with verified issue dates. These visual themes do not describe or replace the original issue contents. The magazine name and details remain separately typeset.</p>'+covercards(range(47,0,-1),downloads=True),desc='47 distinct realistic cover artworks, matched to verified dates, with individual downloads.')
exec(compile((R/'expanded-pages.py').read_text(),str(R/'expanded-pages.py'),'exec'),globals())
exec(compile((R/'standalone-pages.py').read_text(),str(R/'standalone-pages.py'),'exec'),globals())
if publication_poems:
 exec(compile((R/'edition-pages.py').read_text(),str(R/'edition-pages.py'),'exec'),globals())
# Approved archive: one year selector and cover-only browsing; retain saved year URLs.
from archive_directory import render_archive
page('archive.html','Archive',render_archive(R,publication_issues,lambda n: coverpair(n,card=True)),active='Archive',desc='Every issue, another beginning. Browse the journal by year and cover.')
for archive_year in sorted({str(issue['year']) for issue in publication_issues}):
 page(f'archive-{archive_year}.html',f'Archive · {archive_year}',render_archive(R,publication_issues,lambda n: coverpair(n,card=True),archive_year),active='Archive',desc=f'Poetry editions from {archive_year}.')
# Approved directory replaces the historical intermediate index after all writers are known.
from poet_directory import render_poet_directory
page('poets.html','Poets','<link rel="stylesheet" href="assets/poet-directory.css?v=5"><link rel="stylesheet" href="assets/name-index.css?v=1"><script type="module" src="assets/poet-directory.js?v=3"></script>'+render_poet_directory(R,writer_profiles,publication_poems,profile_routes,json.loads((R/'data/local-routes.json').read_text())),active='Poets',desc='Meet the poets through portraits and source-linked excerpts; search names and browse twelve more at a time.')
magazine_body=(R.parent/'revision-10-logo-trial/magazine-layout.html').read_text().replace('{{COVER}}',cover(47))
page('magazine-branding.html','Magazine logo trial',head('Logo placement · Design trial','A familiar name.<br>Room for the poetry.','The same English wordmark and leaf-and-water symbol, used with restraint across the magazine.')+magazine_body,desc='Front cover, contents and back-cover logo placement trial.')
exec(compile((R/'design-review.py').read_text(),str(R/'design-review.py'),'exec'),globals())
exec(compile((R/'designer-profile.py').read_text(),str(R/'designer-profile.py'),'exec'),globals())
# User-requested essay; approved homepage and Our Story links are applied below.
from language_article import ROUTE as language_article_route, render_language_article, finish_language_article
language_article_metadata, language_article_body = render_language_article(R)
page(language_article_route, language_article_metadata['title'], language_article_body, desc=language_article_metadata['excerpt'])
finish_language_article(R, language_article_metadata)
from studio_anthology import render_studio_anthologies
render_studio_anthologies(R,page)
index=pages.copy()
page('all-pages.html','All page designs',head('Kabita Live · identity refresh','One identity.<br>A whole journal.','Explore each page in the proposed design. Navigation, language filters, reading controls and sharing are interactive.')+'<div class="notice"><strong>Brand signature:</strong> <span lang="or">ମାଟିର ମହକ · ହୃଦୟର ସ୍ବର</span><br><strong>Literary epigraph:</strong> “Poetry is an echo, asking a shadow to dance.”<br>All public page types mapped; 47 issue records, 427 directory entries and all 16 current poem titles indexed. Full-text migration remains separate. <a class="text-link" href="site-coverage.html">See the coverage map ↗</a></div><nav class="review-materials" aria-label="Design review materials"><a href="design-system-review.html">Design system review</a><a href="branding-guide.html">Brand guide</a><a href="proposal.html">Design proposal</a><a href="editors-cheat-sheet.html">Editor’s cheat sheet</a><a href="cover-studies.html">Cover direction</a><a href="magazine-branding.html">Magazine branding</a><a href="site-coverage.html">Coverage map</a></nav><div class="page-index">'+''.join(f'<a href="{file}"><span class="number">{i:02d}</span><h2>{e(title)}</h2><p>{e(desc)}</p></a>' for i,(file,title,desc) in enumerate(index,1))+'</div>',desc='Index of every template in the design.')
# Approved editor-page refinement after content and credits are assembled.
from editorial_polish import apply_editorial_polish
apply_editorial_polish(R)
from submission_polish import apply_submission_polish
apply_submission_polish(R)
from inner_artistic import apply_inner_artistic
apply_inner_artistic(R)
from our_story import apply_our_story
apply_our_story(R)
from editorial_policies import apply_editorial_policies
apply_editorial_policies(R)
from home_artistic import apply_home_artistic
apply_home_artistic(R)
print(f'Created {len(pages)} linked pages.')

from artwork_replacements import apply_artwork_replacements
apply_artwork_replacements(R)

# Approved restrained openings and cover-story disclosure.
from human_natural import apply_human_natural
apply_human_natural(R)

from home_views import apply_home_views
apply_home_views(R)

from cover_layout import apply_cover_styles
apply_cover_styles(R)

from article_links import apply_article_links
apply_article_links(R)

from image_delivery import apply_image_delivery
apply_image_delivery(R)

# Direct-link editorial reference, deliberately absent from navigation and page indexes.

# Apply the approved website theme last, after all page-family styles/content.
from toshali_invitation import render_toshali_invitation
render_toshali_invitation(R, page)
from toshali_review import render_toshali_review
render_toshali_review(R, page)

from monthly_submissions import render_monthly_submission
render_monthly_submission(R)
from monthly_review import render_monthly_review
render_monthly_review(R, page)

from ink_voice import apply_ink_voice
apply_ink_voice(R, [name for name, *_ in pages] + ['search.html'],
 current_edition={**cover_by_number[current_home_issue['number']], 'poem_count':len(current_home_issue['poem_ids'])},
 current_cover=coverpair(current_home_issue['number'],card=True))

from editor_workspace import render_editor_workspace
render_editor_workspace(R)

from press_pages import apply_press
apply_press(R, cover_by_number[current_home_issue['number']],
            [poem_route(pid) for pid in publication_poems], globals())
