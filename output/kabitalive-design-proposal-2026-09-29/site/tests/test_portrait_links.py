"""Keep the three reviewed author portraits joined to the right bylines."""
import json
from pathlib import Path
from unittest import TestCase

ROOT = Path(__file__).resolve().parents[1]


class PortraitLinks(TestCase):
    def test_watercolor_links(self):
        def read(path):
            return (ROOT / path).read_text()

        readers = {p['id']: p for p in json.loads(read('assets/reading-all.json'))['poems']}
        directory = read('poets.html')
        profiles = {a['id']: a['name'] for a in json.loads(read('data/writer-profiles.json'))}
        for writer, name, works in [
            (485, 'Madhu Gangopadhyay', [(889, 51)]),
            (416, 'Nutan Sarawagi', [(609, 34), (846, 49)]),
            (258, 'Gargi Sarkhel Bagchi', [(246, 10)]),
        ]:
            with self.subTest(writer=writer):
                self.assertEqual(profiles[writer], name)
                route = f'poet-{writer}.html'
                profile = read(route)
                image = f'assets/writers/{writer}-earth-voice-v1'
                for size in ('', '-64', '-128'):
                    self.assertTrue((ROOT / (image + size + '.webp')).is_file())
                self.assertIn(image + '.webp', profile)
                self.assertIn('Artistic portrait of ' + name, profile)
                card = directory.split(f'data-writer="{writer}"', 1)[1].split('</article>', 1)[0]
                self.assertIn(image, card)
                self.assertIn(route, card)
                for poem, issue in works:
                    self.assertIn(f'href="poem-{poem}.html"', profile)
                    self.assertEqual(readers[poem]['author'], name)
                    self.assertEqual(readers[poem]['portrait'], image + '-64.webp')
                    for path in (f'poem-{poem}.html', f'issue-{issue}.html'):
                        page = read(path)
                        self.assertIn(f'href="{route}"', page)
                        self.assertIn(image, page)
