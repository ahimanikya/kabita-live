"""Public intake keeps the original form fields and a separate final send."""
from html.parser import HTMLParser
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]


class Controls(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = {}
        self.steps = []
        self.names = {}
        self.in_form = False

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == 'form':
            self.in_form = attrs.get('id') == 'monthly-form'
        if 'id' in attrs:
            key = attrs['id']
            if key.startswith(('monthly-', 'entry-')) and key in self.ids:
                raise AssertionError(f'Duplicate {key}')
            self.ids[key] = attrs
        if 'data-step' in attrs:
            self.steps.append(attrs['data-step'])
        if tag in ('input', 'select', 'textarea') and 'name' in attrs:
            self.names[attrs['name']] = (self.in_form, attrs)

    def handle_endtag(self, tag):
        if tag == 'form':
            self.in_form = False


class SubmissionSteps(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.page = Controls()
        cls.page.feed((ROOT/'dist/submit.html').read_text())

    def test_four_steps_and_final_action(self):
        self.assertEqual(self.page.steps, ['0','1','2','3'])
        self.assertEqual(self.page.ids['monthly-send']['type'], 'button')
        for key in ('monthly-ai-declaration','entry-profile','monthly-summary','monthly-result'):
            self.assertIn('hidden', self.page.ids[key])
        self.assertEqual(self.page.ids['entry-errors']['role'], 'alert')

    def test_work_and_profile_inputs(self):
        for key in ('title','language','poem','kind','credits','aiUses','translationAi',
                    'authorId','email','bio','photoFile','artworkFile','artworkPermission','photoPublishPermission'):
            self.assertTrue(self.page.names[key][0],key)
        self.assertEqual(self.page.ids['profile-search']['type'],'search')
        self.assertNotIn('name',self.page.ids['guide-language'])
        self.assertEqual(self.page.ids['monthly-poem']['maxlength'],'30000')

    def test_permissions_in_review(self):
        for key in ('consent','translationPermission','translationLanguages'):
            in_form,attrs = self.page.names[key]
            self.assertFalse(in_form)
            self.assertNotIn('checked',attrs)
            self.assertEqual('required' in attrs,key=='consent')
