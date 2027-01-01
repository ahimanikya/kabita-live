"""Check the public reader pages, excluding redirects and editorial tools."""
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class ReaderFooter(unittest.TestCase):
    def test_public_credit_and_navigation(self):
        for filename in ('index.html', 'about.html', 'poems.html', 'poets.html',
                         'archive.html', 'editorial-team.html', 'submit.html',
                         *(f'issue-{n}.html' for n in range(1, 52)), 'poem-879.html', 'ahimanikya-satapathy.html'):
            with self.subTest(page=filename):
                text = (ROOT / filename).read_text()
                footer = text.split('<footer id="footer"', 1)[1].split('</footer>', 1)[0]
                self.assertEqual(text.count('Reimagined and crafted by'), 1)
                self.assertIn('href="https://projectodisha.org/founder/"', footer)
                self.assertRegex(footer, r'projectodisha[.]org/founder/"[^>]*>Ahimanikya Satapathy(?: |<)')
                self.assertLess(footer.index('footer-links'), footer.index('footer-identity'))
                self.assertLess(footer.index('footer-ownership'), footer.index('site-byline'))
                for label in ('About', 'Submit'):
                    self.assertIn(f'<span class="compact-label">{label}</span>', footer)
                self.assertNotIn('footer-icon', footer)
