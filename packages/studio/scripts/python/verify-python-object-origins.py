"""GitHub-only CPython provenance: fixture programs are compiled, never executed."""
import base64
import json
import os
from pathlib import Path
import runpy
import sys
import unittest

assert os.environ.get('GITHUB_ACTIONS') == 'true'
assert sys.version_info[:3] == (3, 14, 2)
support = runpy.run_path(str(Path(__file__).with_name('verify-python-namespace.py')))
SERVICE = support['NAMESPACE']['PythonLanguageService']
LIMITS = support['LIMITS']
REPORTS = []


class ObjectOrigins(unittest.TestCase):
    def facts(self, source, path='main.py'):
        result = json.loads(SERVICE(json.dumps(LIMITS)).request(json.dumps({
            'operation': 'structure', 'path': path,
            'bytesBase64': base64.b64encode(source.encode('utf-8')).decode('ascii'),
        })))
        self.assertTrue(result['ok'], result)
        self.assertEqual(result['diagnostics'], [])
        REPORTS.append(result)
        facts = result['structure']['bindings']
        self.assertEqual(facts['origins']['version'], 1)
        expected = sum(item['kind'] == 'variable' for symbol in facts['symbols'] for item in symbol['definitions'])
        self.assertEqual(len(facts['origins']['items']), expected)
        return facts

    def symbol(self, facts, name, scope='s0'):
        return next(item for item in facts['symbols'] if item['name'] == name and item['scope'] == scope)

    def function_scope(self, facts, name):
        # CPython 3.14 owns implicit deferred-annotation scopes even when there
        # are no annotations. IDs are file-local, not fixed function ordinals.
        scopes = [scope['id'] for scope in facts['scopes'] if scope['kind'] == 'function' and scope['name'] == name]
        self.assertEqual(len(scopes), 1)
        return scopes[0]

    def values(self, facts, name, scope='s0'):
        binding = self.symbol(facts, name, scope)['id']
        return [item['value'] for item in facts['origins']['items'] if item['binding'] == binding]

    def test_constructor_call_uses_ast_identity(self):
        facts = self.facts('import turtle as arte\npena = arte.Turtle(shape="turtle")\npena.dot(20)\n')
        value, = self.values(facts, 'pena')
        self.assertEqual(value, {'kind': 'call', 'index': 0})
        self.assertEqual(facts['calls'][value['index']], {'scope': 's0', 'binding': self.symbol(facts, 'arte')['id'], 'name': 'arte', 'path': ['Turtle']})

    def test_imported_constructor_can_be_renamed(self):
        facts = self.facts('from turtle import Turtle as criar\ndesenho = criar()\ndesenho.fd(5)\n')
        value, = self.values(facts, 'desenho')
        self.assertEqual(facts['calls'][value['index']]['binding'], self.symbol(facts, 'criar')['id'])
        self.assertEqual(facts['imports'][0]['imported'], 'Turtle')

    def test_receiver_and_bound_method_aliases_keep_root_bindings(self):
        facts = self.facts('import turtle\npena = turtle.Turtle()\ncopia = pena\nandar = copia.fd\nandar(10)\n')
        self.assertEqual(self.values(facts, 'copia'), [{'kind': 'path', 'binding': self.symbol(facts, 'pena')['id'], 'name': 'pena', 'path': []}])
        self.assertEqual(self.values(facts, 'andar'), [{'kind': 'path', 'binding': self.symbol(facts, 'copia')['id'], 'name': 'copia', 'path': ['fd']}])

    def test_global_receiver_declared_after_function_body_is_the_same_binding(self):
        facts = self.facts('import turtle\ndef ponta():\n    pena.dot(10)\npena = turtle.Turtle()\nponta()\n')
        self.assertEqual(facts['calls'][0]['binding'], self.symbol(facts, 'pena')['id'])
        self.assertEqual(self.values(facts, 'pena'), [{'kind': 'call', 'index': 1}])

    def test_parameter_shadow_does_not_inherit_global_constructor(self):
        facts = self.facts('import turtle\npena = turtle.Turtle()\ndef desenhar(pena):\n    pena.dot(10)\n')
        local = self.symbol(facts, 'pena', self.function_scope(facts, 'desenhar'))
        self.assertNotEqual(local['id'], self.symbol(facts, 'pena')['id'])
        self.assertEqual(facts['calls'][1]['binding'], local['id'])
        self.assertEqual(self.values(facts, 'pena', local['scope']), [])

    def test_local_import_and_alias_have_function_scope(self):
        facts = self.facts('def desenhar():\n    from turtle import Turtle as criar\n    pena = criar()\n    mover = pena.forward\n    mover(2)\n')
        scope = self.function_scope(facts, 'desenhar')
        self.assertEqual(facts['imports'][0]['scope'], scope)
        value, = self.values(facts, 'pena', scope)
        self.assertEqual(facts['calls'][value['index']]['scope'], scope)
        self.assertEqual(self.values(facts, 'mover', scope)[0]['binding'], self.symbol(facts, 'pena', scope)['id'])

    def test_nonlocal_assignment_does_not_become_a_module_origin(self):
        facts = self.facts('def fora():\n    pena = factory()\n    def dentro():\n        nonlocal pena\n        pena = other()\n')
        outer, inner = self.function_scope(facts, 'fora'), self.function_scope(facts, 'dentro')
        binding = self.symbol(facts, 'pena', outer)
        entries = [item for item in facts['origins']['items'] if item['binding'] == binding['id']]
        self.assertEqual([item['definition'] for item in entries], [0, 1])
        self.assertEqual([item['scope'] for item in binding['definitions']], [outer, inner])
        self.assertEqual([facts['calls'][item['value']['index']]['scope'] for item in entries], [outer, inner])

    def test_global_assignment_keeps_storage_and_execution_scope_separate(self):
        facts = self.facts('pena = factory()\ndef mudar():\n    global pena\n    pena = other()\n')
        binding = self.symbol(facts, 'pena')
        self.assertEqual(binding['writes'], 2)
        self.assertEqual([item['scope'] for item in binding['definitions']], ['s0', self.function_scope(facts, 'mudar')])
        self.assertEqual([item['index'] for item in self.values(facts, 'pena')], [0, 1])

    def test_reassignment_keeps_both_origins(self):
        facts = self.facts('pena = factory()\npena = unrelated\npena.dot(10)\n')
        self.assertEqual(self.symbol(facts, 'pena')['writes'], 2)
        self.assertEqual([item['kind'] for item in self.values(facts, 'pena')], ['call', 'path'])

    def test_chained_names_share_the_exact_call_not_a_copied_constructor(self):
        facts = self.facts('primeira = segunda = factory()\n')
        self.assertEqual(self.values(facts, 'primeira'), self.values(facts, 'segunda'))
        self.assertEqual(self.values(facts, 'primeira'), [{'kind': 'call', 'index': 0}])

    def test_unpacking_annotation_constant_and_opaque_expression_are_unknown(self):
        facts = self.facts('a, b = factory()\nc: Type\nd = None\ne = values[0]\nf = factory()()\n')
        for name in ('a', 'b', 'c', 'd', 'e', 'f'):
            self.assertEqual(self.values(facts, name), [{'kind': 'unknown'}])

    def test_loop_and_augmented_writes_are_not_stable_assignment_origins(self):
        facts = self.facts('pena = factory()\nfor pena in objects: pass\npena += 1\ndel pena\n')
        self.assertGreater(self.symbol(facts, 'pena')['writes'], len(self.values(facts, 'pena')))
        self.assertEqual(len(self.values(facts, 'pena')), 1)
        self.assertEqual(facts['origins']['deletes'], [{'binding': self.symbol(facts, 'pena')['id'], 'scope': 's0'}])

    def test_local_deletion_preserves_storage_without_a_fake_assignment(self):
        facts = self.facts('def desenhar():\n    pena = factory()\n    del pena\n    pena.dot(10)\n')
        scope = self.function_scope(facts, 'desenhar')
        pen = self.symbol(facts, 'pena', scope)
        self.assertEqual(facts['origins']['deletes'], [{'binding': pen['id'], 'scope': scope}])
        self.assertEqual(len(pen['definitions']), 1)
        self.assertEqual(self.values(facts, 'pena', scope), [{'kind': 'call', 'index': 0}])

    def test_nonlocal_deletion_preserves_its_actual_outer_storage(self):
        facts = self.facts('def fora():\n    pena = factory()\n    def dentro():\n        nonlocal pena\n        del pena\n')
        self.assertEqual(facts['origins']['deletes'], [{'binding': self.symbol(facts, 'pena', self.function_scope(facts, 'fora'))['id'], 'scope': self.function_scope(facts, 'dentro')}])

    def test_parameter_deletion_does_not_invent_a_constructor_definition(self):
        facts = self.facts('def desenhar(pena):\n    del pena\n')
        scope = self.function_scope(facts, 'desenhar')
        self.assertEqual(facts['origins']['deletes'], [{'binding': self.symbol(facts, 'pena', scope)['id'], 'scope': scope}])
        self.assertEqual(self.values(facts, 'pena', scope), [])

    def test_walrus_keeps_its_call_and_conditional_scope(self):
        facts = self.facts('if (pena := factory()):\n    pena.dot(10)\n')
        self.assertEqual(self.values(facts, 'pena'), [{'kind': 'call', 'index': 0}])

    def test_builtin_or_sdk_global_has_no_invented_binding(self):
        facts = self.facts('criar = Actor\nview = screen.clear\npena = criar()\n')
        self.assertEqual(self.values(facts, 'criar'), [{'kind': 'path', 'binding': None, 'name': 'Actor', 'path': []}])
        self.assertEqual(self.values(facts, 'view'), [{'kind': 'path', 'binding': None, 'name': 'screen', 'path': ['clear']}])

    def test_repeated_calls_are_distinct_even_with_same_spelling(self):
        facts = self.facts('a = factory()\nb = factory()\n')
        self.assertEqual(self.values(facts, 'a'), [{'kind': 'call', 'index': 0}])
        self.assertEqual(self.values(facts, 'b'), [{'kind': 'call', 'index': 1}])

    def test_nested_argument_calls_do_not_replace_the_outer_value_origin(self):
        facts = self.facts('a = factory(inner())\nb = wrapper(factory())\n')
        self.assertEqual(self.values(facts, 'a'), [{'kind': 'call', 'index': 0}])
        self.assertEqual(self.values(facts, 'b'), [{'kind': 'call', 'index': 2}])

    def test_attribute_replacement_is_a_write_not_a_variable_origin(self):
        facts = self.facts('pena = factory()\nmover = pena.fd\npena.fd = other\n')
        self.assertEqual(len(facts['origins']['items']), 2)
        self.assertEqual([a['mode'] for a in facts['accesses']['items'] if a['path'] == ['fd']], ['read', 'write'])

    def test_unicode_names_are_native_nfkc_bindings(self):
        facts = self.facts('import turtle as arte\n\u212a = arte.Turtle()\ncopia = K\n')
        self.assertEqual(self.values(facts, 'copia')[0]['binding'], self.symbol(facts, 'K')['id'])
        self.assertEqual(self.values(facts, 'copia')[0]['name'], 'K')

    def test_own_module_path_does_not_import_or_execute_learner_source(self):
        facts = self.facts('import missing_sdk_or_project as tools\npena = tools.Factory()\nraise RuntimeError("MUST_NOT_EXECUTE")\nwhile True: pass\n')
        self.assertEqual(self.values(facts, 'pena'), [{'kind': 'call', 'index': 0}])
        self.assertNotIn('passed', facts['origins'])


if __name__ == '__main__':
    suite = unittest.main(exit=False)
    if not suite.result.wasSuccessful(): sys.exit(1)
    Path('python-object-origins-fixtures.json').write_text(json.dumps(REPORTS, ensure_ascii=True, separators=(',', ':')), encoding='utf-8')
