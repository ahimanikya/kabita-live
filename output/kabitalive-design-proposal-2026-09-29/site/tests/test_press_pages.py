"""Integration checks on the rendered magazine."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


@unittest.skipUnless((ROOT/'dist/index.html').exists(), 'requires public build')
class PressPages(unittest.TestCase):
    def test_magazine(self):
        public = ROOT/'dist'
        home = (public/'index.html').read_text()
        number = re.search(r'class="ph-banner ink-current-edition" data-cover-edition="(\d+)"', home)[1]
        self.assertIn(f'href="issue-{number}.html"', home)
        self.assertIn('class="ph-trio"', home)
        self.assertIn('class="ph-spread"', home)
        self.assertIn('class="ph-zoom"', home)
        self.assertRegex(home, r'class="ph-banner ink-current-edition"[^>]+><svg [^>]*viewBox="0 0 1024 1536"')
        for asset in ['press.css', 'press-home.css', 'press-home.js', 'press-edition.css', 'press-edition.js',
                      'press-poem.css', 'press-poem.js']:
            self.assertEqual((public/'assets'/asset).read_bytes(), (ROOT/'assets'/asset).read_bytes())
        for path in public.glob('issue-*.html'):
            if not re.fullmatch(r'issue-\d+', path.stem):
                continue
            issue = path.read_text()
            self.assertIn('kl-press kl-edition', issue, path.name)
            self.assertEqual(issue.count('class="pe-panorama"'), 1, path.name)
            self.assertEqual(issue.count('id="edition-cover"'), 1, path.name)
            self.assertIn('href="#edition-cover"', issue)
            banner = issue.split('class="pe-panorama"', 1)[1].split('</a>', 1)[0]
            art = re.search(r'class="pe-landscape" src="([^"]+)"', banner)[1]
            self.assertTrue((public/art).is_file(), art)
            self.assertIn(f'href="{art}"', banner)
            full = issue.split('id="edition-cover"', 1)[1]
            self.assertEqual(re.search(r'viewBox="[^"]+"', banner)[0],
                             re.search(r'viewBox="[^"]+"', full)[0])
            rows = re.findall(r'<article class="poem-row edition-poem-row".*?</article>', issue, re.S)
            self.assertTrue(rows, path.name)
            for row in rows:
                route = re.search(r'href="(poem-[^"#?]+\.html)', row)[1]
                poem = (public/route).read_text()
                self.assertIn('kl-press kl-poem', poem, route)
                self.assertIn('id="reading-data"', poem, route)
                self.assertIn(f'href="{path.name}', poem, route)
