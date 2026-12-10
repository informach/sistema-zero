"""Real interpreter/Turtle/native-controller composition in CPython; FFI/SDK are explicit doubles.

The actual bootstrap, browser channels, Pyodide and signed runtime require separate acceptance.
"""
import json
import os
from pathlib import Path
import runpy
import sys
import tempfile
import unittest

HERE = Path(__file__).resolve().parent
base = runpy.run_path(str(HERE / 'interpreter_owner_test.py'), run_name='_turtle_installer_fixture')
RUNTIME = HERE.parents[1]
SOURCE = (HERE.parent / 'authoring.py').read_text(encoding='utf8')
REFERENCE_SOURCE = (HERE.parent / 'turtle_native.py').read_text(encoding='utf8')
CONTROLLER_SOURCE = (HERE.parent / 'turtle_controller.py').read_text(encoding='utf8')
NATIVE_LIMITS = {'models': 128, 'parts': 128, 'points': 4096, 'chars': 262144, 'coordinate': 100000}


class Worker:
    def __init__(self):
        self.live = True
        self.commands = []
        self.bindings = {}

    def status(self):
        return json.dumps({'version': 1, 'live': self.live, 'bindings': list(self.bindings.values())})

    def request(self, raw):
        command = json.loads(raw)
        self.commands.append(command)
        if command['op'] == 'capture':
            token = 'native_' + str(len(self.commands))
            def capture():
                self.bindings[token] = {'token': token, 'status': 'captured'}
            return base['Deferred'](json.dumps({'ok': True, 'token': token}), capture)
        return base['Deferred'](json.dumps({'ok': True, 'token': None}))

    def bind(self, token):
        self.bindings[token] = {'token': token, 'status': 'bound', 'entityId': 1,
           'generation': 1, 'definitionId': 'hero', 'x': 40, 'y': -60, 'qz': 0, 'qw': 1}


class InstallerTest(unittest.TestCase):
    def setUp(self):
        self.previous = os.getcwd(), list(sys.path), list(sys.argv), sys.stdin, sys.modules.get('__main__')
        self.modules = {key: value for key, value in sys.modules.items()
                        if key == 'turtle' or key.startswith('_sz_turtle_runtime')}
        for key in self.modules:
            del sys.modules[key]
        self.directory = tempfile.TemporaryDirectory()
        self.path = Path(self.directory.name) / 'main.py'
        self.path.write_text('observed = []', encoding='utf8')
        self.owner = base['Owner']()
        self.owner.prepare(self.directory.name, self.path.name, lambda: '{"line":null}')
        self.worker, self.closes = Worker(), 0
        worker = self.worker
        class Backend(base['Backend']):
            def request(self, operation, raw):
                if operation == 'bind_player':
                    token, _ = json.loads(raw)
                    self.calls.append(('request', operation, json.loads(raw)))
                    return base['Deferred'](self.reply(), lambda: worker.bind(token))
                return super().request(operation, raw)
        self.backend = Backend()
        self.backend.started = True

    def tearDown(self):
        self.owner.release_multiplayer()
        for key in list(sys.modules):
            if key == 'turtle' or key.startswith('_sz_turtle_runtime'):
                del sys.modules[key]
        sys.modules.update(self.modules)
        cwd, paths, arguments, stdin, main = self.previous
        os.chdir(cwd)
        sys.path, sys.argv, sys.stdin = paths, arguments, stdin
        if main is None:
            sys.modules.pop('__main__', None)
        else:
            sys.modules['__main__'] = main
        self.directory.cleanup()

    def graphics(self, raw):
        message = json.loads(raw)
        query = message.get('query') or {}
        return json.dumps({'events': [], 'value': [800, 600] if query.get('type') == 'viewport' else None})

    def install_native(self):
        self.owner.prepare_multiplayer()
        self.owner.install_turtle(str(RUNTIME / 'turtle'), self.graphics, self.worker,
                                  REFERENCE_SOURCE, CONTROLLER_SOURCE, json.dumps(NATIVE_LIMITS))

    def install_namespace(self):
        def close():
            self.closes += 1
            self.worker.live = False
        self.owner.install_multiplayer(SOURCE, self.backend, json.dumps(base['LIMITS']), close)

    def execute(self, source):
        self.path.write_text(source, encoding='utf8')
        return json.loads(self.owner.execute())

    def test_owner_installs_real_classes_without_opening_screen_or_exposing_namespace_early(self):
        self.install_native()
        self.assertIsNone(sys.modules['turtle'].Turtle._screen)
        self.assertIsNotNone(self.owner._multiplayer_native)
        self.assertNotIn('sz', self.owner._main.__dict__)
        self.assertNotIn('_sz_turtle_execution_references', sys.modules)
        self.assertNotIn('_sz_turtle_execution_controller', sys.modules)
        self.install_namespace()
        self.assertIn('sz', self.owner._main.__dict__)
        self.assertIsNone(sys.modules['turtle'].Turtle._screen)

    def test_real_safe_points_dispatch_inside_main_loop_and_apply_acknowledged_pose_before_callback_continues(self):
        self.install_native()
        self.install_namespace()
        result = self.execute("""import turtle
observed = []
@sz.when_started()
def started():
    sz.bind_player(hero, sz.my_player())
    observed.append(('callback', tuple(hero.position())))
hero = turtle.Turtle()
background = turtle.Turtle()
for index in range(3):
    background.forward(1)
    observed.append(('loop', tuple(hero.position())))
""")
        self.assertTrue(result['ok'], result)
        self.assertEqual(self.owner._main.observed, [('callback', (40, -60)),
             ('loop', (40, -60)), ('loop', (40, -60)), ('loop', (40, -60))])
        self.assertEqual(self.closes, 0)
        self.assertEqual([operation['op'] for operation in self.worker.commands], ['capture'])

    def test_author_turtle_file_is_refused_without_evaluating_or_overriding_it(self):
        marker = Path(self.directory.name) / 'marker.txt'
        (Path(self.directory.name) / 'turtle.py').write_text(
            "from pathlib import Path\nPath('marker.txt').write_text('author ran')\n", encoding='utf8')
        with self.assertRaisesRegex(RuntimeError, 'não pode substituir'):
            self.install_native()
        self.assertFalse(marker.exists())
        self.assertNotIn('turtle', sys.modules)
        self.assertIsNone(self.owner._multiplayer_native)

    def test_author_turtle_package_is_also_refused_without_evaluation(self):
        package = Path(self.directory.name) / 'turtle'
        package.mkdir()
        (package / '__init__.py').write_text("raise AssertionError('author package ran')", encoding='utf8')
        with self.assertRaisesRegex(RuntimeError, 'não pode substituir'):
            self.install_native()
        self.assertNotIn('turtle', sys.modules)

    def test_solo_retains_normal_author_import_priority(self):
        (Path(self.directory.name) / 'turtle.py').write_text('custom = 42', encoding='utf8')
        self.owner.install_turtle(str(RUNTIME / 'turtle'), self.graphics)
        result = self.execute('import turtle\nobserved = turtle.custom')
        self.assertTrue(result['ok'], result)
        self.assertEqual(self.owner._main.observed, 42)
        self.assertIsNone(self.owner._multiplayer_native)

    def test_unadmitted_and_missing_native_installations_fail_closed(self):
        with self.assertRaisesRegex(RuntimeError, 'não podem ser substituídas'):
            self.owner.install_turtle(str(RUNTIME / 'turtle'), self.graphics, self.worker,
                          REFERENCE_SOURCE, CONTROLLER_SOURCE, json.dumps(NATIVE_LIMITS))
        self.owner.prepare_multiplayer()
        with self.assertRaisesRegex(RuntimeError, 'referências reais'):
            self.owner.install_turtle(str(RUNTIME / 'turtle'), self.graphics)
        self.assertIsNone(self.owner._multiplayer_native)

    def test_real_worker_not_ready_is_refused_without_leaving_a_loaded_engine_or_namespace(self):
        self.worker.live = False
        with self.assertRaisesRegex(RuntimeError, 'ainda não confirmou'):
            self.install_native()
        self.assertIsNone(self.owner._multiplayer_native)
        self.assertNotIn('turtle', sys.modules)
        self.assertNotIn('sz', self.owner._main.__dict__)

    def test_second_installation_cannot_replace_the_native_controller(self):
        self.install_native()
        native = self.owner._multiplayer_native
        with self.assertRaisesRegex(RuntimeError, 'não podem ser substituídas'):
            self.owner.install_turtle(str(RUNTIME / 'turtle'), self.graphics, self.worker,
                          REFERENCE_SOURCE, CONTROLLER_SOURCE, json.dumps(NATIVE_LIMITS))
        self.assertIs(self.owner._multiplayer_native, native)
        self.assertTrue(native.ready())

    def test_bye_skips_pending_callbacks_and_releases_the_real_controller(self):
        self.install_native()
        self.install_namespace()
        result = self.execute("""import turtle
observed = []
@sz.when_started()
def started():
    observed.append('closed')
turtle.Screen().bye()
""")
        self.assertTrue(result['ok'], result)
        self.assertEqual(self.owner._main.observed, [])
        self.assertIsNone(self.owner._multiplayer_native)
        self.assertEqual(self.closes, 1)

    def test_author_error_releases_real_controller_once_and_keeps_original_error(self):
        self.install_native()
        self.install_namespace()
        result = self.execute("import turtle\nhero = turtle.Turtle()\nraise ValueError('erro da criança')")
        self.assertFalse(result['ok'])
        self.assertEqual(result['text'], 'erro da criança')
        self.assertEqual(self.closes, 1)
        self.assertIsNone(self.owner._multiplayer_native)
        self.owner.release_multiplayer()
        self.assertEqual(self.closes, 1)


if __name__ == '__main__':
    unittest.main()
