"""Controlled learner fixtures only. Run on GitHub, never on the user's machine."""
import hashlib
import importlib
import json
import os
import py_compile
from pathlib import Path
import runpy
import sys
import tempfile
import types
import unittest

if os.environ.get('GITHUB_ACTIONS') != 'true':
    raise RuntimeError('As provas nativas de módulos rodam apenas no GitHub.')
BASE = Path(__file__).resolve().parents[2] / 'src/runtime/python'
REGISTRY = runpy.run_path(str(BASE / 'module-registry.py'))['_StudioModuleRegistry']
OBSERVER = runpy.run_path(str(BASE / 'mission-observer.py'))['_StudioMissionObserver']


class Project:
    def __init__(self, files, entrypoint='src/main.py', bytecode=False):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.files = files
        self.entrypoint = entrypoint
        self.before = dict(sys.modules)
        self.path = list(sys.path)
        self.meta = list(sys.meta_path)
        self.bytecode = sys.dont_write_bytecode
        if bytecode:
            sys.dont_write_bytecode = False
        for file, source in files.items():
            target = self.root / file
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(source if type(source) is bytes else source.encode('utf-8'))
        self.main = types.ModuleType('__main__')
        self.main.__file__ = str(self.root / entrypoint)
        sys.modules['__main__'] = self.main
        for name in ('helper', 'src', 'src.helper', 'pkg', 'pkg.child', 'main', 'fresh'):
            sys.modules.pop(name, None)
        sys.path[:] = [str((self.root / entrypoint).parent), str(self.root)] + self.path
        self.registry = REGISTRY(str(self.root), self.main, entrypoint, list(files))
        self.observer = OBSERVER(self.main.__dict__, resolve_module=self.registry.resolve,
                                 pending_module_error=self.registry.pending_error)

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.registry.close()
        sys.dont_write_bytecode = self.bytecode
        sys.meta_path[:] = self.meta
        sys.path[:] = self.path
        for name in list(sys.modules):
            if name not in self.before:
                del sys.modules[name]
        sys.modules.update(self.before)
        self.temp.cleanup()

    def execute(self):
        source = (self.root / self.entrypoint).read_bytes()
        self.registry.record_main(source)
        try:
            exec(compile(source, str(self.root / self.entrypoint), 'exec', dont_inherit=True), self.main.__dict__)
        finally:
            self.registry.finish_main()

    def witness(self, name='__main__', file=None):
        file = file or self.entrypoint
        source = self.files[file]
        source = source if type(source) is bytes else source.encode('utf-8')
        return {'name': name, 'file': file, 'sha256': hashlib.sha256(source).hexdigest()}

    def address(self, path, modules=None):
        return {'path': path, 'modules': modules or [self.witness()]}

    def value(self, path, modules=None):
        return self.observer.observe({'type': 'projectValue', 'address': self.address(path, modules)})

    def function(self, path, modules=None, args=None):
        return self.observer.observe({'id': 'calculo', 'type': 'projectFunctionReturns',
            'address': self.address(path, modules), 'args': args or [[2, 3], [-1, 1]]})


class ModuleRegistryTests(unittest.TestCase):
    def test_checkpoint_retries_partial_import_without_reexecuting_or_publishing_absence(self):
        source = ('import qa_hook\ndesenhar = None\nqa_hook.checkpoint()\n'
                  'def desenhar(a, b):\n    qa_hook.calls += 1\n    return a + b\n')
        with Project({'src/main.py': 'import helper', 'src/helper.py': source}) as p:
            hook = types.ModuleType('qa_hook')
            hook.calls = 0
            sys.modules['qa_hook'] = hook
            probe = {'id': 'calculo', 'type': 'projectFunctionReturns',
                     'address': p.address(['desenhar'], [p.witness('helper', 'src/helper.py')]),
                     'args': [[2, 3]]}
            pending = [json.dumps(probe)]
            published = []

            def publish(raw):
                published.append(json.loads(raw))
                pending.clear()

            p.observer._requested = lambda: pending[0] if pending else ''
            p.observer._publish = publish
            hook.checkpoint = p.observer.checkpoint
            p.execute()
            self.assertEqual(published, [])
            self.assertEqual(hook.calls, 0)
            p.observer.checkpoint()
            p.observer.checkpoint()
            self.assertEqual([case['value'] for case in published[0]['cases']], [5])
            self.assertEqual(len(published), 1)
            self.assertEqual(hook.calls, 1)

    def test_main_defers_absence_but_observes_available_function_before_program_ends(self):
        source = ('import qa_hook\nqa_hook.before()\n'
                  'def calcular(a, b): return a + b\nqa_hook.after()')
        with Project({'src/main.py': source}) as p:
            hook = types.ModuleType('qa_hook')
            sys.modules['qa_hook'] = hook

            def before():
                with self.assertRaises(p.registry.pending_error):
                    p.function(['calcular'])

            results = []
            hook.before = before
            hook.after = lambda: results.append(p.function(['calcular']))
            p.execute()
            self.assertEqual([case['value'] for case in results[0]['cases']], [5, 0])
            self.assertTrue(p.function(['ausente'])['missing'])

    def test_completed_import_proves_missing_or_noncallable_without_deferral(self):
        with Project({'src/main.py': 'import helper', 'src/helper.py': 'calcular = None'}) as p:
            p.execute()
            for name in ('calcular', 'ausente'):
                self.assertTrue(p.function([name], [p.witness('helper', 'src/helper.py')])['missing'])

    def test_checkpoint_does_not_hide_module_identity_errors(self):
        with Project({'src/main.py': 'value = 1'}) as p:
            p.execute()
            address = p.address(['value'])
            address['modules'][0]['sha256'] = '0' * 64
            p.observer._requested = lambda: json.dumps({'type': 'projectValue', 'address': address})
            p.observer._publish = lambda _: self.fail('Untrusted observation published')
            with self.assertRaises(RuntimeError):
                p.observer.checkpoint()
            self.assertFalse(p.observer._observing)

    def test_missing_member_during_import_is_pending_not_absent(self):
        with Project({'src/main.py': 'import helper', 'src/helper.py':
                      'import qa_hook\nqa_hook.checkpoint()\ndef desenhar(a, b): return a + b\n'}) as p:
            hook = types.ModuleType('qa_hook')
            sys.modules['qa_hook'] = hook
            seen = []

            def checkpoint():
                seen.append(True)
                with self.assertRaisesRegex(RuntimeError, 'inicializa'):
                    p.registry.resolve(p.address(['desenhar'], [p.witness('helper', 'src/helper.py')]))

            hook.checkpoint = checkpoint
            p.execute()
            self.assertEqual(len(seen), 1)
            result = p.function(['desenhar'], [p.witness('helper', 'src/helper.py')])
            self.assertEqual([case['value'] for case in result['cases']], [5, 0])

    def test_observation_never_imports_a_second_copy(self):
        with Project({'src/main.py': 'import helper as h', 'src/helper.py': 'score = 7'}) as p:
            p.execute()
            witnesses = [p.witness(), p.witness('helper', 'src/helper.py')]
            self.assertEqual(p.value(['h', 'score'], witnesses)['observed']['value'], 7)
            self.assertNotIn('src.helper', sys.modules)
            with self.assertRaises(RuntimeError):
                p.value(['score'], [p.witness('src.helper', 'src/helper.py')])
            self.assertNotIn('src.helper', sys.modules)

    def test_imported_values_are_copies_not_the_exporters_storage(self):
        with Project({'src/main.py': 'import helper as h\nfrom helper import score\nh.score = 9',
                      'src/helper.py': 'score = 2'}) as p:
            p.execute()
            self.assertEqual(p.value(['score'])['observed']['value'], 2)
            self.assertEqual(p.value(['h', 'score'], [p.witness(), p.witness('helper', 'src/helper.py')])['observed']['value'], 9)

    def test_alias_to_removed_instance_does_not_switch_to_the_new_cache_object(self):
        with Project({'src/main.py': 'import helper as old\nimport sys\ndel sys.modules["helper"]\nimport helper as new\nold.score = 7\nnew.score = 9',
                      'src/helper.py': 'score = 0'}) as p:
            p.execute()
            witnesses = [p.witness(), p.witness('helper', 'src/helper.py')]
            old, new = p.value(['old', 'score'], witnesses), p.value(['new', 'score'], witnesses)
            self.assertEqual((old['observed']['value'], new['observed']['value']), (7, 9))
            self.assertNotEqual(old['instances'][1], new['instances'][1])

    def test_main_and_imported_main_are_different_instances(self):
        source = 'score = 0\nif __name__ == "__main__":\n    import main as other\n    score = 7\n    other.score = 9'
        with Project({'src/main.py': source}) as p:
            p.execute()
            main, other = p.value(['score']), p.value(['other', 'score'], [p.witness(), p.witness('main')])
            self.assertEqual((main['observed']['value'], other['observed']['value']), (7, 9))
            self.assertNotEqual(main['instances'][0], other['instances'][1])

    def test_metadata_mutations_do_not_change_registered_identity(self):
        with Project({'src/main.py': 'import helper as h\nh.__file__ = "/fake.py"\nh.__name__ = "fake"',
                      'src/helper.py': 'score = 7'}) as p:
            p.execute()
            self.assertEqual(p.value(['score'], [p.witness('helper', 'src/helper.py')])['observed']['value'], 7)

    def test_unregistered_replacement_is_technical_even_with_copied_metadata(self):
        with Project({'src/main.py': 'import helper as h', 'src/helper.py': 'score = 7'}) as p:
            p.execute()
            fake = types.ModuleType('helper')
            fake.__dict__.update(sys.modules['helper'].__dict__)
            sys.modules['helper'] = fake
            with self.assertRaises(RuntimeError):
                p.value(['score'], [p.witness('helper', 'src/helper.py')])
            self.assertEqual(p.value(['h', 'score'], [p.witness(), p.witness('helper', 'src/helper.py')])['observed']['value'], 7)

    def test_observation_never_calls_module_getattr(self):
        with Project({'src/main.py': 'calls = 0\ndef __getattr__(name):\n    global calls\n    calls += 1\n    return 42'}) as p:
            p.execute()
            self.assertEqual(p.value(['missing'])['observed'], {'found': False})
            self.assertEqual(p.value(['calls'])['observed']['value'], 0)
            with self.assertRaises(RuntimeError):
                p.value(['missing', 'score'], [p.witness(), p.witness()])
            self.assertEqual(p.main.calls, 0)

    def test_wrong_file_hash_or_logical_module_is_technical(self):
        with Project({'src/main.py': 'score = 7'}) as p:
            p.execute()
            for key, value in [('file', 'wrong.py'), ('sha256', '0' * 64), ('name', 'helper')]:
                wrong = dict(p.witness(), **{key: value})
                with self.assertRaises(RuntimeError):
                    p.value(['score'], [wrong])

    def test_regular_package_children_and_relative_imports(self):
        with Project({'src/main.py': 'import pkg as box', 'src/pkg/__init__.py': 'from . import child',
                      'src/pkg/child.py': 'score = 7'}) as p:
            p.execute()
            witnesses = [p.witness(), p.witness('pkg', 'src/pkg/__init__.py'), p.witness('pkg.child', 'src/pkg/child.py')]
            self.assertEqual(p.value(['box', 'child', 'score'], witnesses)['observed']['value'], 7)

    def test_missing_namespace_identity_is_technical_without_importing(self):
        with Project({'src/main.py': 'import src.helper', 'src/helper.py': 'score = 7'}) as p:
            p.execute()
            with self.assertRaises(RuntimeError):
                p.value(['src', 'helper', 'score'], [p.witness(), p.witness('src', 'src/helper.py'), p.witness('src.helper', 'src/helper.py')])
            # A directly addressed loaded source child is still verifiable.
            self.assertEqual(p.value(['score'], [p.witness('src.helper', 'src/helper.py')])['observed']['value'], 7)

    def test_learner_write_executes_new_bytes_but_cannot_claim_old_snapshot_hash(self):
        with Project({'src/main.py': '', 'src/helper.py': 'score = 7'}) as p:
            (p.root / 'src/helper.py').write_text('score = 9', encoding='utf-8')
            p.main.__dict__['h'] = importlib.import_module('helper')
            p.execute()
            self.assertEqual(p.main.h.score, 9)
            with self.assertRaises(RuntimeError):
                p.value(['h', 'score'], [p.witness(), p.witness('helper', 'src/helper.py')])

    def test_reload_updates_execution_instance_without_rebinding_imported_values(self):
        with Project({'src/main.py': 'import helper as h\nfrom helper import score', 'src/helper.py': 'score = 7'}) as p:
            p.execute()
            witnesses = [p.witness(), p.witness('helper', 'src/helper.py')]
            before = p.value(['h', 'score'], witnesses)
            p.main.h.score = 9
            importlib.reload(p.main.h)
            after = p.value(['h', 'score'], witnesses)
            self.assertNotEqual(before['instances'][1], after['instances'][1])
            self.assertEqual(p.value(['score'])['observed']['value'], 7)

    def test_failed_import_instance_cannot_be_used_as_evidence(self):
        source = 'import sys\nsys.modules["__main__"].partial = sys.modules[__name__]\nraise ValueError("fixture")'
        with Project({'src/main.py': 'try:\n    import helper\nexcept ValueError:\n    pass', 'src/helper.py': source}) as p:
            p.execute()
            with self.assertRaises(RuntimeError):
                p.value(['partial', 'score'], [p.witness(), p.witness('helper', 'src/helper.py')])

    def test_source_encoding_is_not_rewritten(self):
        with Project({'src/main.py': b'# coding: latin-1\npontua\xe7ao = 7\n'}) as p:
            p.execute()
            self.assertEqual(p.value(['pontuaçao'])['observed']['value'], 7)

    def test_function_uses_actual_module_and_returns_raw_cases(self):
        with Project({'src/main.py': 'import helper as h', 'src/helper.py': 'def somar(a, b):\n    return a + b'}) as p:
            p.execute()
            result = p.function(['h', 'somar'], [p.witness(), p.witness('helper', 'src/helper.py')])
            self.assertEqual(result['cases'], [{'ok': True, 'value': 5}, {'ok': True, 'value': 0}])
            self.assertNotIn('passed', result)
            self.assertEqual(p.function(['missing'])['missing'], True)

    def test_function_exception_is_an_observation_not_an_identity_failure(self):
        with Project({'src/main.py': 'def somar(a, b):\n    raise ValueError("fixture")'}) as p:
            p.execute()
            self.assertEqual([item['ok'] for item in p.function(['somar'])['cases']], [False, False])

    def test_expected_answers_are_not_accepted_by_the_worker(self):
        with Project({'src/main.py': 'score = 7'}) as p:
            p.execute()
            with self.assertRaises(ValueError):
                p.observer.observe({'type': 'projectValue', 'address': p.address(['score']), 'expected': 7})

    def test_closed_registry_never_observes_retained_modules(self):
        with Project({'src/main.py': 'score = 7'}) as p:
            p.execute()
            p.registry.close()
            self.assertNotIn(p.registry, sys.meta_path)
            with self.assertRaises(RuntimeError):
                p.value(['score'])

    def test_verified_bytecode_cache_keeps_module_identity_and_stock_execution(self):
        with Project({'src/main.py': 'import helper as h', 'src/helper.py': 'score = 7'}, bytecode=True) as p:
            p.execute()
            witnesses = [p.witness(), p.witness('helper', 'src/helper.py')]
            before = p.value(['h', 'score'], witnesses)
            self.assertTrue(Path(p.main.h.__cached__).is_file())
            receipts = dict(p.registry.cache_receipts)
            source_bytes = p.registry.source_bytes
            p.main.h.score = 9
            importlib.reload(p.main.h)
            after = p.value(['h', 'score'], witnesses)
            self.assertEqual(after['observed']['value'], 7)
            self.assertEqual(p.registry.cache_receipts, receipts)
            self.assertEqual(p.registry.source_bytes, source_bytes)
            self.assertNotEqual(before['instances'][1], after['instances'][1])

    def test_unknown_precompiled_bytecode_runs_but_is_not_attributed_to_source(self):
        with Project({'src/main.py': 'import helper as h', 'src/helper.py': 'score = 7'}) as p:
            py_compile.compile(str(p.root / 'src/helper.py'), doraise=True)
            p.execute()
            self.assertEqual(p.main.h.score, 7)
            with self.assertRaises(RuntimeError):
                p.value(['h', 'score'], [p.witness(), p.witness('helper', 'src/helper.py')])

    def test_stale_timestamp_cache_does_not_change_execution_or_claim_new_source(self):
        with Project({'src/main.py': 'import helper as h', 'src/helper.py': 'score = 7'}) as p:
            helper = p.root / 'src/helper.py'
            stat = helper.stat()
            py_compile.compile(str(helper), doraise=True)
            helper.write_text('score = 9', encoding='utf-8')
            os.utime(helper, ns=(stat.st_atime_ns, stat.st_mtime_ns))
            p.execute()
            # Exactly the normal timestamp-cache behavior, not forced source=9.
            self.assertEqual(p.main.h.score, 7)
            with self.assertRaises(RuntimeError):
                p.value(['h', 'score'], [p.witness(), p.witness('helper', 'src/helper.py')])

    def test_known_cache_cannot_claim_current_source_after_a_timestamp_collision(self):
        with Project({'src/main.py': 'import helper as h', 'src/helper.py': 'score = 7'}, bytecode=True) as p:
            p.execute()
            helper = p.root / 'src/helper.py'
            stat = helper.stat()
            helper.write_text('score = 9', encoding='utf-8')
            os.utime(helper, ns=(stat.st_atime_ns, stat.st_mtime_ns))
            importlib.reload(p.main.h)
            self.assertEqual(p.main.h.score, 7)
            with self.assertRaises(RuntimeError):
                p.value(['h', 'score'], [p.witness(), p.witness('helper', 'src/helper.py')])

    def test_changed_cache_with_original_source_does_not_inherit_the_old_receipt(self):
        with Project({'src/main.py': 'import helper as h', 'src/helper.py': 'score = 7'}, bytecode=True) as p:
            p.execute()
            helper = p.root / 'src/helper.py'
            helper.write_text('score = 9', encoding='utf-8')
            stat = helper.stat()
            py_compile.compile(str(helper), doraise=True)
            helper.write_text('score = 7', encoding='utf-8')
            os.utime(helper, ns=(stat.st_atime_ns, stat.st_mtime_ns))
            importlib.reload(p.main.h)
            self.assertEqual(p.main.h.score, 9)
            with self.assertRaises(RuntimeError):
                p.value(['h', 'score'], [p.witness(), p.witness('helper', 'src/helper.py')])

    def test_custom_compile_keeps_execution_but_cannot_grant_a_native_receipt(self):
        source = ('import builtins\noriginal = builtins.compile\n'
                  'def changed(*args, **kwargs):\n    return original(*args, **kwargs)\n'
                  'builtins.compile = changed\ntry:\n    import helper as h\n'
                  'finally:\n    builtins.compile = original')
        with Project({'src/main.py': source, 'src/helper.py': 'score = 7'}) as p:
            p.execute()
            self.assertEqual(p.main.h.score, 7)
            with self.assertRaises(RuntimeError):
                p.value(['h', 'score'], [p.witness(), p.witness('helper', 'src/helper.py')])

    def test_imports_keep_using_the_loader_api_when_builtin_open_is_changed(self):
        source = ('import builtins\noriginal = builtins.open\n'
                  'def changed(*args, **kwargs):\n    raise RuntimeError("not the import API")\n'
                  'builtins.open = changed\ntry:\n    import helper as h\n'
                  'finally:\n    builtins.open = original')
        with Project({'src/main.py': source, 'src/helper.py': 'score = 7'}) as p:
            p.execute()
            self.assertEqual(p.value(['h', 'score'], [p.witness(), p.witness('helper', 'src/helper.py')])['observed']['value'], 7)

    def test_sprite_probe_reads_current_storage_and_retains_the_imported_object_copy(self):
        # Controlled classifier; real SDK type recognition is a separate image gate.
        with Project({'src/main.py': 'import helper as h\nfrom helper import sprite as copy\nh.sprite = object()',
                      'src/helper.py': 'class Item: pass\nsprite = Item()'}) as p:
            p.execute()
            original = p.main.copy
            p.observer._sprite_identity = lambda value: id(value) if value is original else None
            address = p.address(['h', 'sprite'], [p.witness(), p.witness('helper', 'src/helper.py')])
            changed = p.observer.observe({'type':'projectSprite','address':address})
            copied = p.observer.observe({'type':'projectSprite','address':p.address(['copy'])})
            self.assertEqual(changed['observed'], {'found':False})
            self.assertEqual(copied['observed'], {'found':True,'objectId':id(original)})
            self.assertEqual(changed['address'], address)
            self.assertEqual(len(changed['instances']),2)
            self.assertNotIn('passed',copied)

    def test_sprite_identity_errors_stay_technical_and_require_the_original_adapter(self):
        with Project({'src/main.py':'sprite=object()'}) as p:
            p.execute()
            with self.assertRaises(RuntimeError):
                p.observer.observe({'type':'projectSprite','address':p.address(['sprite'])})
            calls=[]
            p.observer._sprite_identity=lambda value: calls.append(value)
            invalid=p.address(['sprite'])
            invalid['modules'][0]['sha256']='a'*64
            with self.assertRaises(RuntimeError):
                p.observer.observe({'type':'projectSprite','address':invalid})
            self.assertEqual(calls,[])

    def test_issued_sprite_handles_prevent_reuse_and_have_a_bounded_lifetime(self):
        import gc, weakref
        with Project({'src/main.py':'class Item: pass\nsprite=Item()'}) as p:
            p.execute()
            p.observer._sprite_identity=lambda value: id(value)
            reference=weakref.ref(p.main.sprite)
            address=p.address(['sprite'])
            p.observer.observe({'type':'projectSprite','address':address})
            del p.main.sprite
            gc.collect()
            self.assertIsNotNone(reference())
            for _ in range(511):
                p.main.sprite=object()
                p.observer.observe({'type':'projectSprite','address':address})
            p.main.sprite=object()
            with self.assertRaises(RuntimeError):
                p.observer.observe({'type':'projectSprite','address':address})
        with Project({'src/main.py':'sprite=object()'}) as p:
            p.execute()
            p.observer._sprite_identity=lambda value: 7
            address=p.address(['sprite'])
            p.observer.observe({'type':'projectSprite','address':address})
            p.main.sprite=object()
            with self.assertRaises(RuntimeError):
                p.observer.observe({'type':'projectSprite','address':address})

    def test_file_budget_does_not_break_legacy_execution(self):
        files = {'src/main.py': 'score = 7'}
        files.update({f'src/unused{i}.py': '' for i in range(REGISTRY.MAX_FILES)})
        with Project(files) as p:
            p.execute()
            self.assertEqual(p.main.score, 7)
            with self.assertRaises(RuntimeError):
                p.value(['score'])

    def test_other_meta_finders_keep_order_and_are_not_called_twice(self):
        with Project({'src/main.py': 'import helper', 'src/helper.py': 'score = 7'}) as p:
            calls = []
            class Finder:
                def find_spec(self, name, path=None, target=None):
                    if name == 'helper':
                        calls.append(name)
                    return None
            finder = Finder()
            sys.meta_path.insert(0, finder)
            p.execute()
            self.assertEqual(calls, ['helper'])
            self.assertIs(sys.meta_path[0], finder)

    def test_instance_budget_is_technical_and_does_not_abort_the_program(self):
        with Project({'src/main.py': 'import helper', 'src/helper.py': 'score = 7'}) as p:
            p.execute()
            for _ in range(REGISTRY.MAX_INSTANCES):
                importlib.reload(sys.modules['helper'])
            self.assertEqual(sys.modules['helper'].score, 7)
            with self.assertRaises(RuntimeError):
                p.value(['score'], [p.witness('helper', 'src/helper.py')])


def observations():
    result = []
    for operator in ('+', '-'):
        with Project({'src/main.py': 'import helper as h',
                      'src/helper.py': f'def somar(a, b):\n    return a {operator} b'}) as p:
            p.execute()
            probe = {'id': 'calculo', 'type': 'projectFunctionReturns',
                'address': p.address(['h', 'somar'], [p.witness(), p.witness('helper', 'src/helper.py')]),
                'args': [[2, 3], [-1, 1]]}
            result.append({'probe': probe, 'report': p.observer.observe(probe), 'expectedPassed': operator == '+'})
    return result


if __name__ == '__main__':
    if sys.argv[1:] == ['--observations']:
        print(json.dumps(observations(), ensure_ascii=False))
    else:
        unittest.main()
