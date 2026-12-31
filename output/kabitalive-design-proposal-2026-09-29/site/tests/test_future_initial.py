import ast
from html import escape
from pathlib import Path
from unittest import TestCase
from unittest.mock import patch

from home_features import byline_avatar, byline_initial, render_home_features


class FutureInitialTests(TestCase):
    def test_supported_scripts(self):
        for name, mark in [('  “alice Brown”','A'),('ସୌଭାଗିନୀ ପରିଡା','ସୌ'),
                           ('ପ୍ରତିମା ପଣ୍ଡା','ପ୍ର'),('श्रेया राय','श्रे'),
                           ('e\u0301mile','É'),('ß','ß'),('','')]:
            self.assertEqual(byline_initial(name), mark)

    def test_existing_issues_preserved(self):
        for issue in (None, 49, 50, 51):
            self.assertEqual(byline_avatar(dict(edition=issue,id=890,writer_id=457),'A B'),'')
        self.assertIn('>ସୌ</span>',byline_avatar(dict(edition=51,id=882,writer_id=None),'ସୌଭାଗିନୀ ପରିଡା'))

    def test_linked_and_unlinked_byline_surfaces(self):
        root=Path(__file__).resolve().parents[1]
        # Isolate render helpers from the page generator's module-level writes.
        tree=ast.parse((root/'edition-pages.py').read_text())
        tree.body=[n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name in {'poem_byline','edition_poet'}]
        scope=dict(byline_avatar=byline_avatar,edition_writer_names={},profile_routes={},writer_portraits={},e=escape)
        exec(compile(tree,'edition-pages.py','exec'),scope)
        for writer in (None,99000):
            poem=dict(edition=52,id=99000,writer_id=writer,author='ସୌଭାଗିନୀ ପରିଡା',title='Example',text='Verse',language='or',status='captured_full_text')
            with patch('writer_names.load_writer_profiles',return_value=[]):
                home=render_home_features(root,dict(number=52,poem_ids=[99000]),{99000:poem},{},{},lambda t,lang:t)
            for result in (home,scope['edition_poet'](poem),scope['edition_poet'](poem,True),scope['poem_byline'](poem)):
                self.assertIn('lang="or">ସୌ</span>',result)
                self.assertIn(poem['author'],result)
                self.assertEqual('poet-99000.html' in result,bool(writer))
