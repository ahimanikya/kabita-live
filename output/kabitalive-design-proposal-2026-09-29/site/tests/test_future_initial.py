import ast
from html import escape
from pathlib import Path
from unittest import TestCase
from unittest.mock import patch

from home_features import byline_avatar, byline_initial, render_home_features


class FutureInitialTests(TestCase):
    def test_supported_scripts(self):
        for name, mark in [('  “alice Brown”','AB'),('ସୌଭାଗିନୀ ପରିଡା','SP'),
                           ('ପ୍ରତିମା ପଣ୍ଡା','PP'),('श्रेया राय','SR'),
                           ('e\u0301mile','EM'),('ß','SS'),('Nirbhay','NI'),('ନିର୍ଭୟ','NI'),('Dr. Rashmi Rekha Behera','RB'),('ବିନୋଦ (Vinod Mishra)','VM'),('','')]:
            self.assertEqual(byline_initial(name), mark)

    def test_historical_issues_and_january_initials(self):
        for issue in (None, 51):
            self.assertEqual(byline_avatar(dict(edition=issue,id=890,writer_id=457),'A B'),'')
        self.assertIn('>SP</span>',byline_avatar(dict(edition=51,id=882,writer_id=None),'ସୌଭାଗିନୀ ପରିଡା'))

    def test_archive_only_marks_named_writers(self):
        for issue in range(1,51):
            poem=dict(edition=issue,id=30,writer_id=None)
            for name in ('', 'Author not recorded','Unknown','Uncredited','Anonymous'):
                self.assertEqual(byline_avatar(poem,name),'')
            self.assertIn('>GB</span>',byline_avatar(poem,'Gargi Sarkhel Bagchi'))

    def test_archive_homepage_portraits_take_priority_over_initials(self):
        root=Path(__file__).resolve().parents[1]
        for writer,name,letters in [(233,'Manju Chouhan','MC'),(258,'Gargi Sarkhel Bagchi',None),(416,'Nutan Sarawagi',None),(485,'Madhu Gangopadhyay',None),(457,'Madhusudan Mishra',None)]:
            poem=dict(edition=10,id=246,writer_id=writer,author=name,title='Example',language='en',status='captured_full_text',text='Verse')
            with patch('writer_names.load_writer_profiles',return_value=[]):
                home=render_home_features(root,dict(number=10,poem_ids=[246]),{246:poem},{},{},lambda t,lang:t)
            self.assertIn(name,home)
            self.assertIn(f'poet-{writer}.html',home)
            if letters:
                self.assertIn(f'lang="en">{letters}</span>',home)
                self.assertNotIn('<img',home)
            else:
                self.assertIn('<img',home)
                self.assertNotIn('jan-mark',home)

    def test_january_badges(self):
        import json
        root=Path(__file__).resolve().parents[1]
        akshaya=json.loads((root/'content/editions/issue-51/poem-881.json').read_text())
        self.assertTrue((root/'assets/january51/881.webp').is_file())
        self.assertIn('assets/january51/881.webp',byline_avatar(akshaya,akshaya['author']))
        self.assertNotIn('881.webp',byline_avatar(dict(akshaya,author='Another poet'),'Another poet'))
        for pid,letters in [(882,'SP'),(884,'MS'),(885,'RT'),(886,'SC'),(887,'NI'),(894,'SC'),(895,'RB')]:
            poem=json.loads((root/f'content/editions/issue-51/poem-{pid}.json').read_text())
            self.assertEqual(byline_initial(poem['author']),letters)
            self.assertIn(f'lang="en">{letters}</span>',byline_avatar(poem,poem['author']))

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
                self.assertIn('lang="en">SP</span>',result)
                self.assertIn(poem['author'],result)
                self.assertEqual('poet-99000.html' in result,bool(writer))
