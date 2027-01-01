from retired_external_links import remove_retired_links, load_retired_links
from analytics_catalogue import analytics_catalogue
"""Select only public reader pages/assets for Astro; never export the project KB."""
import argparse,json,re,shutil,os,html as html_lib
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
from social_metadata import prepare, inject, robots_text, public_base
from discovery import enrich, write_discovery
from service_assets import service_assets
from submission_invitation import invite
from public_routes import is_reader_page
from component_library import ROUTE as COMPONENT_LIBRARY_ROUTE, render_component_library
from original_only import check_public_originals

root=Path(__file__).resolve().parent
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--release',action='store_true')
parser.add_argument('--discoverable',action='store_true',help='Index existing public content without certifying editorial release')
args=parser.parse_args()
status=json.loads((root/'data/content-status.json').read_text())
if args.release and not status['launch_ready']:
    raise SystemExit('Release blocked: '+ '; '.join(status['blockers']))
excluded={'credits-content.html','translation-review.html'}
# Book reviews are retained locally for provenance, outside the reader publication.
excluded.update(p.name for p in root.glob('*.html') if re.fullmatch(r'reviews?(?:-\d+)?\.html', p.name))
pages=sorted(p.name for p in root.glob('*.html') if not p.is_symlink() and p.name not in excluded and is_reader_page(p.name))
social=prepare(root,pages)
# Render only the explicitly approved component utility; never copy KB aliases.
utility_pages={COMPONENT_LIBRARY_ROUTE:render_component_library(root)}
pages=sorted(pages+list(utility_pages))
def page_source(name):
    return utility_pages[name] if name in utility_pages else invite(name, (root/name).read_text())
refs=set()
class Links(HTMLParser):
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        for k in ['src','href','poster']:
            if k in a:refs.add(a[k])
        if 'srcset' in a:
            for item in a['srcset'].split(','):refs.add(item.strip().split()[0])

for name in pages:
    html=page_source(name)
    if re.search(r'https?://(?:www\.)?kabitalive\.com',html,re.I):
        raise SystemExit('Old-site dependency in '+name)
    Links().feed(html)

# A split service candidate supplies an exact hash-checked graph, never a broad directory copy.
validated_services=service_assets(root)
assets={'assets/app.js','assets/analytics.js','assets/private-feedback.js','assets/poem-marks.mjs','runtime-config.json'}
assets.update(validated_services)
if {'editor-workspace.html','editor-management.html'} & set(pages): assets.add('assets/editor-statistics-summary.mjs')
if (root/'assets/editor-proof-art.json').exists(): assets.update(row['src'] for row in json.loads((root/'assets/editor-proof-art.json').read_text()))
if 'editor-management.html' in pages: assets.add('assets/editor-management-service.js')
if 'author-proof.html' in pages or 'monthly-review.html' in pages or 'toshali-review.html' in pages: assets.update(['assets/editorial-policy.mjs','assets/editorial-review-ui.mjs','assets/editor-proof-art.json'])
if {'poets.html','editor-workspace.html'} & set(pages): assets.add('assets/name-index.mjs')
if 'editor-workspace.html' in pages: assets.update(['assets/editor-review.mjs','assets/editor-app.webmanifest','assets/editor-app-192.png','assets/editor-app-512.png','assets/editor-app-180.png','assets/editor-workspace-service.js','assets/editor-issue-statistics.mjs','assets/editor-studio-lists.mjs','assets/editor-preparation.mjs','assets/editor-preparation-ui.mjs','assets/editor-image-field.mjs','assets/editor-months.mjs','assets/editorial-policy.mjs','assets/editor-workspace-model.mjs','assets/editor-workspace-data.mjs','assets/editor-recovery.mjs','assets/editor-article-import.mjs','assets/editor-docx-worker.js', 'assets/editor-covers/issue-049-riverbank-v1.webp', 'assets/editor-covers/issue-050-courtyard-v1.webp', 'assets/editor-covers/toshali-2027-front-v1.webp', 'assets/fonts/CormorantGaramond-Variable.woff2'])
if 'submit.html' in pages: assets.update(['assets/monthly-service.js','assets/monthly-policy.mjs','assets/submission-authors.json'])
if 'monthly-review.html' in pages: assets.update(['assets/monthly-review-service.js','assets/monthly-review-policy.mjs','assets/monthly-policy.mjs','assets/submission-profile-review.mjs','assets/submission-authors.json'])
if 'toshali-anthology-2027.html' in pages: assets.update(['assets/toshali-service.js','assets/toshali-poets.json','assets/toshali-policy.mjs'])
if 'toshali-review.html' in pages: assets.update(['assets/toshali-review-service.js','assets/toshali-policy.mjs'])
assets.update(str(p.relative_to(root)) for p in (root/'assets/fonts').glob('*-OFL.txt'))
assets.update(str(p.relative_to(root)) for p in (root/'assets/reading-editions').glob('issue-*.json'))
assets.add('assets/reading-library.json')
assets.add('assets/reading-all.json')
assets.add('assets/reader-pagination.mjs')
assets.add('assets/reader-controls.mjs')
assets.add('assets/reader-language.mjs')
assets.add('assets/utkal-reader/pagination.mjs')
assets.add('assets/shared-reader-storage.mjs')
assets.add('assets/shared-reader-collections.mjs')
assets.update('assets/utkal-reader/'+name for name in ['anchors.mjs','graph.mjs','loader.mjs'])
assets.add('assets/utkal-reader/storage.mjs')
# Homepage views are loaded on demand, not all referenced by image markup.
for view in json.loads((root/'data/home-views.json').read_text()):
    assets.update([view['src'],view['small']])
assets.update(str(p.relative_to(root)) for p in (root/'assets/reading-authors').glob('poet-*.json'))
for value in refs:
    url=urlsplit(value)
    if url.scheme or value.startswith('#') or not url.path:continue
    relative=unquote(url.path)
    if relative.endswith('.html'):
        if relative not in pages:raise SystemExit('Public page links outside reader site: '+relative)
    elif relative.startswith('assets/'):
        assets.add(relative)
    else:raise SystemExit('Unexpected public resource: '+relative)
for relative in list(assets):
    if relative.endswith('.css'):
        css=(root/relative).read_text()
        for value in re.findall(r'url\([\s\'"]*([^\)\'"\s]+)',css):
            if not urlsplit(value).scheme:
                assets.add(str((Path(relative).parent/value)))
for relative in assets:
    p=root/relative
    if not p.is_file():raise SystemExit('Missing public asset: '+relative)
    if p.suffix in {'.js','.css','.json'}:
        runtime_text=p.read_text()
        if relative == 'runtime-config.json':
            # Authorized custom-domain migration: allow host gates, not legacy URLs.
            runtime_config=json.loads(runtime_text)
            for service in ('analytics','firebase','audience'):
                section=runtime_config.get(service,{})
                if 'allowedHosts' in section:
                    section['allowedHosts']=[host for host in section['allowedHosts']
                        if host not in {'kabitalive.com','www.kabitalive.com'}]
            runtime_text=json.dumps(runtime_config)
        if 'kabitalive.com' in runtime_text:
            raise SystemExit('Old-site runtime dependency: '+relative)

# All additional website translations stay private, including direct JSON downloads.
check_public_originals(root, {name:page_source(name) for name in pages}, assets)

# These are exclusively generated build directories, never source or historical evidence.
for directory in ['.generated','.public']:
    target=root/directory
    if target.exists():shutil.rmtree(target)
    target.mkdir()
(root/'.generated/pages').mkdir()
discoverable={}
discovery_enabled=args.discoverable or args.release
discovery_policy=json.loads((root/'data/discovery.json').read_text())
for name in pages:
    if name in utility_pages:
        # Preserve noindex, Pagefind exclusion and script-hashed CSP.
        (root/'.generated/pages'/name).write_text(utility_pages[name])
        continue
    html=remove_retired_links(inject(page_source(name),social[name]),load_retired_links(root))
    if name in {'translation-review.html','toshali-review.html','monthly-review.html','editor-workspace.html'}:
        html=html.replace('<html ', '<html data-pagefind-ignore="all" ',1)
    else:
        html=html.replace('<main id="main"','<main data-pagefind-body id="main"',1)
    # Refresh cached public typography without rewriting archived source pages.
    html=html.replace('assets/ink-voice.css?v=20261019-original-mulberry-aligned',
                      'assets/ink-voice.css?v=20270101-spacing')
    html=html.replace('assets/compact-directory.css?v=1"', 'assets/compact-directory.css?v=20270101-spacing"')
    html,indexable=enrich(html,name,social[name],status,discovery_enabled)
    if indexable: discoverable[name]=social[name]
    if indexable and name=='index.html' and discovery_policy.get('googleSiteVerification'):
        token=html_lib.escape(discovery_policy['googleSiteVerification'],quote=True)
        html=html.replace('</head>',f'<meta name="google-site-verification" content="{token}"></head>',1)
    (root/'.generated/pages'/name).write_text(html)
for relative in sorted(assets):
    target=root/'.public'/relative;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(root/relative,target)
# Use exact exported routes and build-time titles for consented measurements.
runtime=json.loads((root/'runtime-config.json').read_text())
base='/' + os.environ.get('SITE_BASE','').strip('/')
if not base.endswith('/'):base+='/'
runtime['analytics']['basePath']=base
runtime['analytics']['catalogue']=analytics_catalogue(root,[p for p in pages if p not in utility_pages and p not in {'translation-review.html','toshali-review.html','monthly-review.html','editor-workspace.html'}])
runtime['analytics']['publicPages']={}
for name in pages:
    if name in utility_pages:continue
    if name in {'404.html','search.html','translation-review.html','toshali-review.html','monthly-review.html','editor-workspace.html'}:continue
    title=re.search(r'<title>(.*?)</title>',(root/name).read_text(),re.S)
    if title:
        runtime['analytics']['publicPages'][base+name]=html_lib.unescape(title.group(1)).strip()
        if name=='index.html':runtime['analytics']['publicPages'][base]=html_lib.unescape(title.group(1)).strip()
runtime.setdefault('audience',{})['publicPages']={p:t for p,t in runtime['analytics']['publicPages'].items() if re.fullmatch(r'/(?:index|about|archive|poems|poets|poem-[A-Za-z0-9-]+|issue-\d+|poet-\d+|thirty-languages-and-the-journey-of-a-poem)\.html',p) or p=='/'}
runtime['audience']['contentRoutes']={'kbl:'+str(p['id']):'/'+p['route'] for p in json.loads((root/'assets/reading-all.json').read_text())['poems'] if '/'+p['route'] in runtime['audience']['publicPages']}
(root/'.public/runtime-config.json').write_text(json.dumps(runtime,ensure_ascii=False,indent=2)+'\n')
(root/'.public/robots.txt').write_text(robots_text(False,base))
if discovery_enabled: write_discovery(root/'.public',discoverable,public_base(os.environ),discovery_policy.get('allowTrainingCrawlers',False))
(root/'.generated/social-previews.json').write_text(json.dumps(social,ensure_ascii=False,indent=2)+'\n')
(root/'.generated/public-pages.json').write_text(json.dumps(pages,indent=2)+'\n')
(root/'.generated/release-manifest.json').write_text(json.dumps({'pages':pages,'assets':sorted(assets | {e['asset'] for e in social.values()}),'content_ready':status['launch_ready'],'release':args.release,'discoverable':discovery_enabled,'indexable_pages':sorted(discoverable)},indent=2)+'\n')
print(f'Public-only build inputs: {len(pages)} pages, {len(assets)} assets. Content ready: {status["launch_ready"]}.')
