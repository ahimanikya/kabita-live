import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from writer_names import dedicated_profile_routes, load_writer_profiles
from toshali_invitation import invitation_profiles
from poet_directory import render_poet_directory
from editor_workspace import render_editor_workspace


class DedicatedAuthorIdentity(unittest.TestCase):
    def test_existing_person_has_one_identity_and_existing_route(self):
        rows = [p for p in load_writer_profiles(ROOT) if p['id'] == 482]
        self.assertEqual(len(rows), 1)
        self.assertIn('Ahimanikya Satapathy', rows[0]['name'])
        self.assertIn('ଅହିମାଣିକ୍ୟ ଶତପଥୀ', rows[0]['name'])
        self.assertEqual(dedicated_profile_routes(ROOT)[482], 'ahimanikya-satapathy.html')
        self.assertFalse((ROOT / 'poet-482.html').exists())
        row = next(p for p in invitation_profiles(ROOT) if p['id'] == '482')
        self.assertEqual(row['profile'], 'ahimanikya-satapathy.html')
        self.assertEqual(row['image'], 'assets/writers/ahimanikya-satapathy-earth-voice-v1.webp')

    def test_directory_uses_identity_not_numeric_filename(self):
        writer = next(p for p in load_writer_profiles(ROOT) if p['id'] == 482)
        result = render_poet_directory(ROOT, [writer], {}, dedicated_profile_routes(ROOT), {})
        self.assertIn('data-writer="482"', result)
        self.assertIn('href="ahimanikya-satapathy.html"', result)
        self.assertIn('ଅହିମାଣିକ୍ୟ ଶତପଥୀ', result)
        self.assertNotIn('poet-482.html', result)

    def test_studio_catalogue_exposes_same_profile_in_both_scripts(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            for relative in ['data/editor-workspace.html.template', 'data/editor-draft-defaults.json', 'data/editor-draft-cover.svg', 'data/writer-profiles.json', 'data/writer-name-corrections.json', 'data/writer-identities.json', 'data/writer-profile-routes.json', 'designer-profile.py', 'content/editions/index.json', 'assets/reading-all.json']:
                destination = root / relative
                destination.parent.mkdir(parents=True, exist_ok=True)
                destination.write_bytes((ROOT / relative).read_bytes())
            # Studio now reads the listed poems to check returning writers across scripts.
            for issue in json.loads((root / 'content/editions/index.json').read_text()):
                if issue['number'] < 50:
                    continue
                for poem in issue.get('listed_poem_ids', issue['poem_ids']):
                    relative = f"content/editions/issue-{issue['number']}/poem-{poem}.json"
                    (root / relative).parent.mkdir(parents=True, exist_ok=True)
                    (root / relative).write_bytes((ROOT / relative).read_bytes())
            (root / 'assets/toshali-poets.json').write_text(json.dumps(invitation_profiles(ROOT)))
            with patch('editorial_pages.render_editorial_pages'), patch('editor_workspace.favicon_link', return_value=''):
                render_editor_workspace(root)
            data = (root / 'assets/editor-workspace-data.mjs').read_text()
            authors = json.loads(data.split('export const authors=', 1)[1].split(';\n', 1)[0])
            row = next(p for p in authors if p['id'] == 'writer-482')
            for query in ['ahimanikya', 'ଅହିମାଣିକ୍ୟ']:
                self.assertEqual([p['id'] for p in authors if query in p['name'].lower()], ['writer-482'])
            self.assertEqual(row['url'], 'ahimanikya-satapathy.html')
            self.assertEqual(row['photo'], 'assets/writers/ahimanikya-satapathy-earth-voice-v1.webp')

    def test_dedicated_builder_keeps_existing_story_and_adds_contributions(self):
        pages = []
        identity = {'id': 482, 'works': [{'id': 999, 'title': 'Approved poem'}]}
        scope = {'crumb': lambda value: value, 'author_artistic_mark': lambda _: '', 'writer_profiles': [identity], 'dedicated_routes': {482: 'ahimanikya-satapathy.html'}, 'writer_work': lambda writer, **kwargs: '<section id="contributions">Approved poem</section>', 'page': lambda route, title, body, **kwargs: pages.append((route, body))}
        exec(compile((ROOT / 'designer-profile.py').read_text(), 'designer-profile.py', 'exec'), scope)
        self.assertEqual(len(pages), 1)
        self.assertEqual(pages[0][0], 'ahimanikya-satapathy.html')
        self.assertIn('An Odia beginning.', pages[0][1])
        self.assertEqual(pages[0][1].count('id="contributions"'), 1)
        self.assertIn('ahimanikya-satapathy-earth-voice-v1.webp', pages[0][1])

    def test_bridge_rejects_unknown_identity_and_external_route(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / 'data').mkdir()
            (root / 'designer-profile.py').write_text('')
            (root / 'data/writer-profiles.json').write_text('[{"id":482}]')
            path = root / 'data/writer-profile-routes.json'
            path.write_text(json.dumps({'999': {'route': 'existing.html', 'renderer': 'designer-profile.py'}}))
            with self.assertRaises(ValueError): dedicated_profile_routes(root)
            path.write_text(json.dumps({'482': {'route': 'https://example.com', 'renderer': 'designer-profile.py'}}))
            with self.assertRaises(ValueError): dedicated_profile_routes(root)


if __name__ == '__main__':
    unittest.main()
