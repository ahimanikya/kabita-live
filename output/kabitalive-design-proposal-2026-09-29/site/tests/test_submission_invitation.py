import unittest
from pathlib import Path
from submission_invitation import invite, EXCLUDED

ROOT = Path(__file__).resolve().parents[1]


class SubmissionInvitation(unittest.TestCase):
    def test_reader_links(self):
        for name in ('index.html','poems.html','poets.html','archive.html','issue-51.html',
                     'issue-1.html','poet-485.html','poem-889.html','poem-246.html','about.html'):
            with self.subTest(name=name):
                original = (ROOT/name).read_text()
                page = invite(name, original)
                header = page.split('</header>', 1)[0]
                self.assertEqual(header.count('class="write-link write-top" href="submit.html"'), 1)
                self.assertIn('Submit Poem</a>', header)
                self.assertEqual(page.count('class="issue-actions"'), int(name=='index.html'))
                self.assertEqual(page.count('class="write-note"'), int(name.startswith('poem-') or name in ('poets.html','archive.html')))
                if name.startswith('poem-'):
                    self.assertLess(page.index('press-turns'), page.index('write-note'))
                    self.assertNotIn('write-note', page.split('id="focus-reader"',1)[1].split('</dialog>',1)[0])
                if name=='index.html':
                    self.assertIn('Read current issue',page)
                    self.assertIn('href="submit.html"',page.split('class="issue-actions"',1)[1].split('</div>',1)[0])

    def test_form_and_editor_tools_are_unchanged(self):
        sample = (ROOT/'index.html').read_text()
        for name in EXCLUDED:
            self.assertEqual(invite(name,sample),sample)
