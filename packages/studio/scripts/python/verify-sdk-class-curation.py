"""GitHub-only native proof of SDK class identity. Executes controlled QA SDK only."""
import json
import os
from pathlib import Path
import sys
import tempfile
import unittest
import uuid

assert os.environ.get('GITHUB_ACTIONS') == 'true'
assert sys.version_info[:3] == (3, 14, 2)
ROOT = Path(__file__).resolve().parents[4]
text = (ROOT / 'packages/core/src/studio/python-sdk-curation-source.ts').read_text(encoding='utf-8')
SOURCE = text.split('= `', 1)[1].rsplit('`', 1)[0]


class SdkClassIdentity(unittest.TestCase):
    def capture(self, source, mutation=None, full=False):
        module = 'sdk_class_' + uuid.uuid4().hex
        mutator = module + '_mutator'
        previous_finders = list(sys.meta_path)
        with tempfile.TemporaryDirectory() as directory:
            Path(directory, module + '.py').write_text(source, encoding='utf-8')
            roots = [module]
            if mutation is not None:
                Path(directory, mutator + '.py').write_text('import ' + module + ' as api\n' + mutation, encoding='utf-8')
                roots.append(mutator)
            sys.path.insert(0, directory)
            try:
                namespace = {'__name__': '__main__'}
                exec(compile(SOURCE, '<controlled-sdk-curator>', 'exec'), namespace)
                header = namespace['_sz_sdk_begin'](roots)
                data = json.loads(''.join(namespace['_sz_sdk_page'](header['token'], index) for index in range(header['pages'])))
                self.assertEqual(sys.meta_path, previous_finders)
                return data['classes']['items'] if full else {row['member']: row for row in data['classes']['items'] if row['module'] == module}
            finally:
                sys.meta_path[:] = previous_finders
                sys.path.remove(directory)
                sys.modules.pop(module, None)
                sys.modules.pop(mutator, None)

    def test_inheritance_and_aliases_use_function_identity(self):
        classes = self.capture('''
class Navigator:
    def forward(self, amount): pass
    fd = forward
    def back(self, amount): pass
    backward = back
class Turtle(Navigator):
    def dot(self, size): pass
Pen = Turtle
''')
        self.assertNotIn('Pen', classes)
        methods = {row['name']: row['canonical'] for row in classes['Turtle']['methods']}
        self.assertEqual(methods, {'back': 'back', 'backward': 'back', 'dot': 'dot', 'fd': 'forward', 'forward': 'forward'})

    def test_same_spelling_or_function_metadata_does_not_create_aliases(self):
        classes = self.capture('''
class Turtle:
    def forward(self): pass
    def fd(self): pass
    fd.__name__ = 'forward'
''')
        self.assertEqual(classes['Turtle']['methods'], [{'name': 'fd', 'canonical': 'fd'}, {'name': 'forward', 'canonical': 'forward'}])

    def test_requested_reexports_keep_the_owner_without_unrelated_dependency_classes(self):
        classes = self.capture('from json import JSONDecoder\n', full=True)
        self.assertEqual([(row['module'], row['member']) for row in classes], [('json.decoder', 'JSONDecoder')])

    def test_descriptors_shadow_inherited_methods_without_execution(self):
        classes = self.capture('''
class Poison:
    def __get__(self, instance, owner): raise RuntimeError('DESCRIPTOR_MUST_NOT_EXECUTE')
class Base:
    def forward(self): pass
    def dot(self): pass
class Turtle(Base):
    forward = Poison()
    @property
    def dot(self): raise RuntimeError('PROPERTY_MUST_NOT_EXECUTE')
    def circle(self): pass
    def __init__(self): raise RuntimeError('CONSTRUCTOR_MUST_NOT_EXECUTE')
''')
        self.assertEqual(classes['Turtle']['methods'], [{'name': 'circle', 'canonical': 'circle'}])

    def test_custom_metaclass_and_dynamic_instance_lookup_remain_unknown(self):
        classes = self.capture('''
class Meta(type):
    def __getattribute__(self, name): raise RuntimeError('METACLASS_MUST_NOT_EXECUTE')
class Custom(metaclass=Meta):
    def forward(self): pass
class Dynamic:
    def __getattr__(self, name): raise RuntimeError('GETATTR_MUST_NOT_EXECUTE')
    def forward(self): pass
class Intercept:
    def __getattribute__(self, name): raise RuntimeError('LOOKUP_MUST_NOT_EXECUTE')
    def forward(self): pass
''')
        for name in ('Custom', 'Dynamic', 'Intercept'):
            self.assertNotIn(name, classes)

    def test_later_import_cannot_replace_method_or_add_shadowing_descriptor(self):
        for mutation in ('api.Turtle.forward = lambda self: None\n', 'api.Turtle.dot = property(lambda self: 1)\n', 'del api.Turtle.forward\n'):
            with self.subTest(mutation=mutation):
                classes = self.capture('class Turtle:\n    def forward(self): pass\n', mutation)
                self.assertNotIn('Turtle', classes)

    def test_later_import_cannot_mutate_inherited_dictionary_or_mro(self):
        source = 'class Base:\n    def forward(self): pass\nclass Other:\n    def back(self): pass\nclass Turtle(Base): pass\n'
        for mutation in ('api.Base.forward = lambda self: None\n', 'api.Turtle.__bases__ = (api.Other,)\n'):
            with self.subTest(mutation=mutation):
                self.assertNotIn('Turtle', self.capture(source, mutation))


if __name__ == '__main__':
    unittest.main()
