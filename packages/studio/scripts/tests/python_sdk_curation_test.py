"""Controlled native SDK fixtures. Heavy checks run on GitHub only."""
import base64
import hashlib
import importlib.machinery
import json
import os
from pathlib import Path
import runpy
import sys
import tempfile
import types
import unittest

if os.environ.get('GITHUB_ACTIONS') != 'true':
    raise RuntimeError('A curadoria nativa de QA roda somente no GitHub.')
SOURCE = Path(sys.argv.pop(1)).read_text(encoding='utf-8')
ROOT = Path(__file__).resolve().parents[2]
SUPPORT = runpy.run_path(str(ROOT / 'scripts/python/verify-python-namespace.py'))
SERVICE = SUPPORT['NAMESPACE']['PythonLanguageService'](json.dumps(SUPPORT['LIMITS']))


class SdkEnvironment:
    def __init__(self, large=False):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name) / 'project'
        self.sdk = Path(self.temp.name) / 'sdk'
        self.root.mkdir()
        self.sdk.mkdir()
        self.before = dict(sys.modules)
        self.path = list(sys.path)
        self.meta = list(sys.meta_path)
        self.cwd = os.getcwd()
        self.calls = []
        base = types.ModuleType('sdk_fixture')
        alias = types.ModuleType('sdk_alias')
        def advance(n): return n + 1
        advance.__module__ = 'sdk_fixture'
        advance.__name__ = 'advance'
        class Actor: pass
        Actor.__module__ = 'sdk_fixture'
        Actor.__name__ = 'Actor'
        def different(n): return n + 1
        different.__module__ = 'sdk_fixture'
        different.__name__ = 'advance'
        for module in (base, alias):
            module.Actor = Actor
            module.advance = advance
            module.count = 7
        base.__all__ = ['Actor', 'advance', 'advance']
        alias.different = different
        if large:
            for index in range(1200): setattr(alias, f'ação_{index}', advance)
        dynamic = types.ModuleType('sdk_dynamic')
        def getter(name):
            self.calls.append(name)
            raise AttributeError(name)
        dynamic.__getattr__ = getter
        dynamic.value = 9
        package = types.ModuleType('sdk_package')
        package.__path__ = ['/trusted/sdk_package']
        package.__file__ = '/trusted/sdk_package/__init__.py'
        package.__spec__ = importlib.machinery.ModuleSpec('sdk_package', None, is_package=True)
        package.__spec__.origin = package.__file__
        package.child = base
        self.modules = {'sdk_fixture': base, 'sdk_alias': alias, 'sdk_dynamic': dynamic,
                        'sdk_package': package, 'sdk_package.child': base}
        sys.modules.update(self.modules)
        lazy = self.sdk / 'sdk_lazy'
        lazy.mkdir()
        (lazy / '__init__.py').write_text('root_value = 3\n', encoding='utf-8')
        (lazy / 'child.py').write_text('def advance(n):\n    return n + 1\n', encoding='utf-8')
        sys.path[:0] = [str(self.root), str(self.sdk)]
        os.chdir(self.root)
        script = self.root / '_sz_sdk_bootstrap.py'
        script.write_text(SOURCE, encoding='utf-8')
        self.namespace = runpy.run_path(str(script), init_globals={'Actor': Actor, 'mystery': object(), 'count': 7}, run_name='__main__')

    def __enter__(self): return self
    def __exit__(self, *_):
        os.chdir(self.cwd)
        sys.meta_path[:] = self.meta
        sys.path[:] = self.path
        for name in list(sys.modules):
            if name not in self.before: del sys.modules[name]
        sys.modules.update(self.before)
        self.temp.cleanup()

    def collect(self, roots):
        header = self.namespace['_sz_sdk_begin'](roots)
        pages = [self.namespace['_sz_sdk_page'](header['token'], index) for index in range(header['pages'])]
        text = ''.join(pages)
        assert hashlib.sha256(text.encode('utf-8')).hexdigest() == header['sha256']
        return header, pages, json.loads(text)


def module(data, name): return next(row for row in data['modules'] if row['name'] == name)
def member(data, owner, name): return next(row for row in module(data, owner)['members'] if row['name'] == name)


class SdkCurationTests(unittest.TestCase):
    def test_real_object_aliases_have_a_direct_canonical_provider(self):
        with SdkEnvironment() as env:
            _, _, data = env.collect(['sdk_alias'])
            self.assertEqual(member(data, 'sdk_alias', 'advance')['origin'], {'module': 'sdk_fixture', 'member': 'advance'})
            self.assertNotIn('origin', member(data, 'sdk_alias', 'different'))
            self.assertEqual(member(data, 'sdk_alias', 'Actor')['origin'], {'module': 'sdk_fixture', 'member': 'Actor'})

    def test_interned_scalars_are_not_api_aliases(self):
        with SdkEnvironment() as env:
            _, _, data = env.collect(['sdk_alias', 'sdk_fixture'])
            self.assertNotIn('origin', member(data, 'sdk_alias', 'count'))
            self.assertNotIn('origin', member(data, 'sdk_fixture', 'count'))
            self.assertIn('count', data['mainUnknown'])

    def test_sdk_injected_names_are_captured_before_the_controlled_program(self):
        with SdkEnvironment() as env:
            _, _, data = env.collect([])
            self.assertEqual(next(row for row in data['mainGlobals'] if row['name'] == 'Actor')['target'], {'module': 'sdk_fixture', 'member': 'Actor'})
            self.assertIn('mystery', data['mainUnknown'])
            self.assertFalse(any(row['name'].startswith('_sz_sdk') for row in data['mainGlobals']))

    def test_dynamic_module_getters_are_not_called_for_public_inventory(self):
        with SdkEnvironment() as env:
            _, _, data = env.collect(['sdk_dynamic'])
            self.assertEqual(env.calls, [])
            self.assertIsNone(module(data, 'sdk_dynamic')['starExports'])
            self.assertEqual(member(data, 'sdk_dynamic', 'value')['module'], None)

    def test_sdk_exports_are_literal_and_duplicates_are_normalized(self):
        with SdkEnvironment() as env:
            _, _, data = env.collect(['sdk_fixture'])
            self.assertEqual(module(data, 'sdk_fixture')['starExports'], ['Actor', 'advance'])

    def test_cache_aliases_have_the_real_parent_attribute(self):
        with SdkEnvironment() as env:
            _, _, data = env.collect(['sdk_package.child'])
            self.assertIn({'name': 'sdk_package.child', 'module': 'sdk_fixture'}, data['cacheAliases'])
            self.assertEqual(member(data, 'sdk_package', 'child')['module'], 'sdk_fixture')

    def test_late_child_import_does_not_become_an_initial_parent_export(self):
        with SdkEnvironment() as env:
            _, _, data = env.collect(['sdk_lazy.child'])
            self.assertFalse(module(data, 'sdk_lazy')['preloaded'])
            self.assertFalse(module(data, 'sdk_lazy.child')['preloaded'])
            self.assertNotIn('child', [row['name'] for row in module(data, 'sdk_lazy')['members']])
            self.assertIn('advance', [row['name'] for row in module(data, 'sdk_lazy.child')['members']])

    def test_large_unicode_inventory_is_complete_and_paged(self):
        with SdkEnvironment(large=True) as env:
            header, pages, data = env.collect(['sdk_alias'])
            self.assertGreater(header['bytes'], 64000)
            self.assertGreater(header['pages'], 8)
            self.assertTrue(all(len(page.encode('utf-16-le')) <= 1536 for page in pages))
            self.assertEqual(sum(row['name'].startswith('ação_') for row in module(data, 'sdk_alias')['members']), 1200)

    def test_wrong_token_index_and_repeated_begin_are_refused(self):
        with SdkEnvironment() as env:
            header, _, _ = env.collect(['sdk_fixture'])
            for token, index in [('0' * 64, 0), (header['token'], -1), (header['token'], True), (header['token'], header['pages'])]:
                with self.assertRaises(ValueError): env.namespace['_sz_sdk_page'](token, index)
            with self.assertRaises(RuntimeError): env.namespace['_sz_sdk_begin']([])

    def test_import_error_restores_the_original_finders(self):
        with SdkEnvironment() as env:
            with self.assertRaises(ModuleNotFoundError): env.namespace['_sz_sdk_begin'](['sdk_missing_fixture'])
            self.assertEqual(sys.meta_path, env.meta)

    def test_unsafe_module_names_are_never_executed(self):
        for roots in [['math;raise'], ['sdk_fixture', 'sdk_fixture'], ['_sz_sdk_bootstrap']]:
            with SdkEnvironment() as env:
                with self.assertRaises(ValueError): env.namespace['_sz_sdk_begin'](roots)
                self.assertEqual(sys.meta_path, env.meta)

    def test_success_restores_finders_and_native_loader_metadata(self):
        with SdkEnvironment() as env:
            env.collect(['sdk_lazy.child'])
            self.assertEqual(sys.meta_path, env.meta)
            self.assertIsInstance(sys.modules['sdk_lazy'].__loader__, importlib.machinery.SourceFileLoader)
            self.assertIs(sys.modules['sdk_lazy'].__spec__.loader, sys.modules['sdk_lazy'].__loader__)

    def test_replacement_of_a_preloaded_instance_is_technical(self):
        with SdkEnvironment() as env:
            (env.sdk / 'sdk_replace.py').write_text('import sys, types\nsys.modules["sdk_fixture"] = types.ModuleType("sdk_fixture")\n', encoding='utf-8')
            with self.assertRaises(RuntimeError): env.namespace['_sz_sdk_begin'](['sdk_replace'])

    def test_unknown_late_api_mutations_are_not_a_complete_inventory(self):
        with SdkEnvironment() as env:
            (env.sdk / 'sdk_mutate.py').write_text('import sdk_fixture\nsdk_fixture.new_api = 123\n', encoding='utf-8')
            _, _, data = env.collect(['sdk_fixture', 'sdk_mutate'])
            self.assertIsNone(module(data, 'sdk_fixture')['members'])
            self.assertIsNone(module(data, 'sdk_fixture')['starExports'])

    def test_opaque_defining_module_uses_a_real_complete_alias_provider(self):
        with SdkEnvironment() as env:
            env.modules['sdk_fixture'].new_api = object()
            _, _, data = env.collect(['sdk_alias'])
            self.assertIsNone(module(data, 'sdk_fixture')['members'])
            self.assertNotIn('origin', member(data, 'sdk_alias', 'advance'))
            self.assertEqual(next(row for row in data['mainGlobals'] if row['name'] == 'Actor')['target'], {'module': 'sdk_alias', 'member': 'Actor'})
            members = {(m['name'], row['name']): row for m in data['modules'] for row in m['members'] or []}
            for row in members.values():
                if 'origin' in row:
                    target = members[(row['origin']['module'], row['origin']['member'])]
                    self.assertNotIn('origin', target)

    def test_a_unique_interned_scalar_provider_does_not_grant_a_global_alias(self):
        with SdkEnvironment() as env:
            del env.modules['sdk_alias'].count
            _, _, data = env.collect(['sdk_fixture'])
            self.assertIn('count', data['mainUnknown'])
            self.assertFalse(any(row['name'] == 'count' for row in data['mainGlobals']))

    def test_unrequested_large_dependency_is_an_opaque_shell_not_a_truncated_inventory(self):
        for explicit in (False, True):
            with SdkEnvironment() as env:
                (env.sdk / 'sdk_large_dependency.py').write_text('globals().update({f"constant_{i}": i for i in range(17000)})\n', encoding='utf-8')
                (env.sdk / 'sdk_reference_shell.py').write_text('import sdk_large_dependency as dependency\nvalue = 1\n', encoding='utf-8')
                if explicit:
                    with self.assertRaisesRegex(RuntimeError, 'inventário público'):
                        env.collect(['sdk_large_dependency'])
                else:
                    _, _, data = env.collect(['sdk_reference_shell'])
                    self.assertEqual(member(data, 'sdk_reference_shell', 'dependency')['module'], 'sdk_large_dependency')
                    self.assertIsNone(module(data, 'sdk_large_dependency')['members'])
                    self.assertIsNone(module(data, 'sdk_large_dependency')['starExports'])

    def test_invalid_public_identifiers_prevent_a_public_wildcard_claim(self):
        with SdkEnvironment() as env:
            # The snapshot has already been taken, so this is an SDK mutation,
            # and cannot be repackaged as complete compiler facts.
            env.modules['sdk_alias'].__dict__['K'] = 3
            _, _, data = env.collect(['sdk_alias'])
            self.assertIsNone(module(data, 'sdk_alias')['starExports'])


def fixture():
    with SdkEnvironment() as env:
        roots = ['sdk_fixture', 'sdk_alias', 'sdk_lazy.child']
        header, pages, data = env.collect(roots)
        programs = {}
        for name, source in {
            'alias': 'from sdk_alias import advance as mover\nfactory = Actor\n',
            'owner': 'from sdk_fixture import advance as mover\n',
            'parentOnly': 'import sdk_lazy as box\n',
            'withChild': 'import sdk_lazy.child\nimport sdk_lazy as box\n',
            'metadata': 'copy = __name__\n',
        }.items():
            raw = SERVICE.request(json.dumps({'operation': 'structure', 'path': 'main.py', 'bytesBase64': base64.b64encode(source.encode()).decode()}))
            result = json.loads(raw)
            assert result['ok'] and not result['diagnostics'], result
            programs[name] = result['structure']['bindings']
        return {'roots': roots, 'header': header, 'pages': pages, 'data': data, 'programs': programs}


if __name__ == '__main__':
    if sys.argv[1:] == ['--fixture']:
        print(json.dumps(fixture(), ensure_ascii=False))
    else:
        unittest.main()
