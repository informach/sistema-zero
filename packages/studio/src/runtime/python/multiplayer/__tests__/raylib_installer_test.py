"""Real interpreter/Studio Raylib (pyray)/native-controller composition; FFI/SDK are doubles.

The actual bootstrap, browser channels, Pyodide and signed runtime require separate acceptance.
The Studio's Raylib is pure Python, so any CPython 3.14.2 runs it:

    python -I -B -X utf8 packages/studio/src/runtime/python/multiplayer/__tests__/raylib_installer_test.py
"""
from array import array
import json
import os
from pathlib import Path
import runpy
import sys
import tempfile
import unittest

HERE = Path(__file__).resolve().parent
base = runpy.run_path(str(HERE / 'interpreter_owner_test.py'), run_name='_raylib_installer_fixture')
RUNTIME = HERE.parents[1]
SOURCE = (HERE.parent / 'authoring.py').read_text(encoding='utf8')
REFERENCE_SOURCE = (HERE.parent / 'raylib_native.py').read_text(encoding='utf8')
CONTROLLER_SOURCE = (HERE.parent / 'pgzero_controller.py').read_text(encoding='utf8')
NATIVE_LIMITS = {'models': 128, 'chars': 64, 'coordinate': 100000}
LOCKED = 'Este personagem participa da partida. Use uma ação do Multiplayer para movê-lo.'
ENGINE_PACKAGES = {name: RUNTIME / 'raylib' / 'py' / name for name in ('pyray', 'raylib', '_szraylib')}
OP_CIRCLE_SECTOR = 11
OP_CUBE = 66


def link(target, path):
    """The extension folder as the Worker extracts it: links, not copies of the module."""
    if os.name == 'nt':
        import _winapi
        _winapi.CreateJunction(str(target), str(path))
    else:
        os.symlink(target, path, target_is_directory=True)


def forget_engine_modules():
    for key in list(sys.modules):
        if key in ('pyray', 'raylib', '_szraylib') or key.startswith(
                ('pyray.', 'raylib.', '_szraylib.')):
            del sys.modules[key]


class Worker:
    def __init__(self, mode):
        self.mode = mode
        self.live = True
        self.commands = []
        self.bindings = {}

    def status(self):
        return json.dumps({'version': 1, 'live': self.live, 'bindings': list(self.bindings.values())})

    def request(self, raw):
        command = json.loads(raw)
        self.commands.append(command)
        if command['op'] == 'capture':
            token = 'raylib_' + str(len(self.commands))

            def capture():
                self.bindings[token] = {'token': token, 'status': 'captured'}
            return base['Deferred'](json.dumps({'ok': True, 'token': token}), capture)
        return base['Deferred'](json.dumps({'ok': True, 'token': None}))

    def bind(self, token):
        pose = ({'x': 64, 'y': -32, 'qz': 0, 'qw': 1} if self.mode == '2d' else
                {'x': 1.5, 'y': 0.5, 'z': -2, 'qx': 0, 'qy': 0, 'qz': 0, 'qw': 1})
        self.bindings[token] = {'token': token, 'status': 'bound', 'entityId': 1,
                                'generation': 1, 'definitionId': 'nave', **pose}


GAME_2D = """from pyray import *

init_window(320, 240, "Naves")
pos = Vector2(10, 10)
observed = []


@sz.when_started()
def comecou():
    sz.bind_player(pos, sz.my_player())
    observed.append(('callback', (pos.x, pos.y)))


quadros = 0
while not window_should_close():
    quadros += 1
    observed.append(('quadro', (pos.x, pos.y)))
    try:
        pos.x += 5
    except RuntimeError as erro:
        observed.append(('travada', str(erro)))
    begin_drawing()
    clear_background(BLACK)
    draw_circle_v(pos, 8, RED)
    end_drawing()
    if quadros == 3:
        close_window()
"""

GAME_3D = """from pyray import *

init_window(320, 240, "Naves 3D")
camera = Camera3D(Vector3(0, 10, 10), Vector3(0, 0, 0), Vector3(0, 1, 0), 45, CAMERA_PERSPECTIVE)
pos = Vector3(0, 0, 0)
observed = []


@sz.when_started()
def comecou():
    sz.bind_player(pos, sz.my_player())
    observed.append(('callback', (pos.x, pos.y, pos.z)))


quadros = 0
while not window_should_close():
    quadros += 1
    observed.append(('quadro', (pos.x, pos.y, pos.z)))
    try:
        pos.z -= 1
    except RuntimeError as erro:
        observed.append(('travada', str(erro)))
    begin_drawing()
    clear_background(BLACK)
    begin_mode_3d(camera)
    draw_cube(pos, 1, 1, 1, RED)
    end_mode_3d()
    end_drawing()
    if quadros == 3:
        close_window()
"""


class InstallerTest(unittest.TestCase):
    mode = '2d'

    @classmethod
    def setUpClass(cls):
        cls.extensions = tempfile.TemporaryDirectory()
        cls.directory = str(Path(cls.extensions.name).resolve() / 'python-raylib-1.0.0')
        os.mkdir(cls.directory)
        for name, target in ENGINE_PACKAGES.items():
            link(target, Path(cls.directory) / name)

    @classmethod
    def tearDownClass(cls):
        # Remove the links themselves, never what they point to.
        for name in ENGINE_PACKAGES:
            path = Path(cls.directory) / name
            if os.name == 'nt':
                os.rmdir(path)
            else:
                path.unlink()
        cls.extensions.cleanup()

    def setUp(self):
        self.previous = (os.getcwd(), list(sys.path), list(sys.argv), sys.stdin,
                         sys.modules.get('__main__'), list(sys.meta_path))
        forget_engine_modules()
        self.project = tempfile.TemporaryDirectory()
        root = Path(self.project.name)
        self.path = root / 'main.py'
        self.path.write_text('observed = []', encoding='utf8')
        self.owner = base['Owner']()
        self.owner.prepare(self.project.name, self.path.name, lambda: '{"line":null}')
        self.worker, self.closes, self.frames = Worker(self.mode), 0, []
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
        forget_engine_modules()
        cwd, paths, arguments, stdin, main, finders = self.previous
        os.chdir(cwd)
        sys.path, sys.argv, sys.stdin = paths, arguments, stdin
        sys.meta_path[:] = finders
        if main is None:
            sys.modules.pop('__main__', None)
        else:
            sys.modules['__main__'] = main
        self.project.cleanup()

    async def _exchange(self, header, payload):
        self.frames.append((json.loads(header), bytes(payload)))
        return json.dumps({'events': [], 'now': 1000 / 60 * len(self.frames)})

    def exchange(self, header, payload):
        return self._exchange(header, payload)

    def decode(self, path):
        raise AssertionError('No image decoding in these programs')

    def install_native(self, mode=None):
        self.owner.prepare_multiplayer()
        self.owner.install_raylib(self.directory, self.exchange, self.decode, mode or self.mode,
                                  self.worker, REFERENCE_SOURCE, CONTROLLER_SOURCE,
                                  json.dumps(NATIVE_LIMITS))

    def install_namespace(self):
        def close():
            self.closes += 1
            self.worker.live = False
        self.owner.install_multiplayer(SOURCE, self.backend, json.dumps(base['LIMITS']), close)

    def execute(self, source):
        self.path.write_text(source, encoding='utf8')
        return json.loads(self.owner.execute())

    def drawn(self, op, size):
        """Each presented frame's draw records of one opcode (the float64 list the browser gets)."""
        result, previous = [], []
        for header, payload in self.frames:
            if 'list' not in header:
                continue
            if header['keep']:
                # The same list as the previous frame (the browser paints it again).
                result.extend(previous)
                continue
            values = array('d', payload[:header['list']]).tolist()
            previous = [tuple(values[index + 1:index + 1 + size])
                        for index, value in enumerate(values)
                        if value == op and index + size < len(values)]
            result.extend(previous)
        return result

    # -- refusals first ---------------------------------------------------------------------

    def test_unadmitted_and_missing_native_installations_fail_closed(self):
        with self.assertRaisesRegex(RuntimeError, 'não podem ser substituídas'):
            self.owner.install_raylib(self.directory, self.exchange, self.decode, self.mode,
                                      self.worker, REFERENCE_SOURCE, CONTROLLER_SOURCE,
                                      json.dumps(NATIVE_LIMITS))
        self.assertNotIn('_szraylib', sys.modules)
        self.owner.prepare_multiplayer()
        with self.assertRaisesRegex(RuntimeError, 'referências reais'):
            self.owner.install_raylib(self.directory, self.exchange, self.decode, self.mode)
        self.assertIsNone(self.owner._multiplayer_native)
        self.assertNotIn('_szraylib', sys.modules)

    def test_author_engine_files_are_refused_without_evaluating_them(self):
        root = Path(self.project.name)
        marker = root / 'marker.txt'
        for name in ('pyray', 'raylib', '_szraylib'):
            with self.subTest(name=name):
                forget_engine_modules()
                owner = base['Owner']()
                owner.prepare(self.project.name, self.path.name, lambda: '{"line":null}')
                author = root / (name + '.py')
                author.write_text("from pathlib import Path\nPath('marker.txt').write_text('ran')\n",
                                  encoding='utf8')
                try:
                    owner.prepare_multiplayer()
                    with self.assertRaisesRegex(RuntimeError, 'não pode substituir'):
                        owner.install_raylib(self.directory, self.exchange, self.decode,
                                             self.mode, self.worker, REFERENCE_SOURCE,
                                             CONTROLLER_SOURCE, json.dumps(NATIVE_LIMITS))
                finally:
                    author.unlink()
                self.assertFalse(marker.exists())
                self.assertNotIn(name, sys.modules)
                self.assertIsNone(owner._multiplayer_native)

    def test_real_worker_not_ready_is_refused_without_namespace(self):
        self.worker.live = False
        with self.assertRaisesRegex(RuntimeError, 'ainda não confirmou'):
            self.install_native()
        self.assertIsNone(self.owner._multiplayer_native)
        self.assertNotIn('sz', self.owner._main.__dict__)

    def test_a_2d_execution_never_binds_a_3d_struct(self):
        self.install_native()
        self.install_namespace()
        result = self.execute("from pyray import *\ninit_window(64, 48, 'x')\n"
                              "outro = Vector3(1, 2, 3)\n"
                              "@sz.when_started()\ndef comecou():\n"
                              "    sz.bind_player(outro, sz.my_player())\n"
                              "while not window_should_close():\n"
                              "    begin_drawing()\n    end_drawing()\n")
        self.assertFalse(result['ok'])
        self.assertIn('Vector2 ou um Rectangle', result['text'])
        self.assertEqual(self.worker.commands, [])
        self.assertEqual(self.closes, 1)

    # -- the composition -----------------------------------------------------------------------

    def test_owner_installs_real_controller_without_exposing_namespace_early(self):
        self.install_native()
        self.assertIsNotNone(self.owner._multiplayer_native)
        self.assertNotIn('sz', self.owner._main.__dict__)
        self.assertNotIn('_sz_raylib_execution_references', sys.modules)
        self.assertNotIn('_sz_raylib_execution_controller', sys.modules)
        self.install_namespace()
        self.assertIn('sz', self.owner._main.__dict__)

    def test_bound_vector_takes_the_confirmed_pose_and_the_game_draws_it_there(self):
        self.install_native()
        self.install_namespace()
        result = self.execute(GAME_2D)
        self.assertTrue(result['ok'], result)
        observed = self.owner._main.observed
        confirmed = (160.0 + 64, 120.0 - 32)
        # The first safe point is the first end_drawing(): before it the struct is local like
        # any other; from then on the confirmed pose wins and local motion is refused.
        self.assertEqual(observed[:2], [('quadro', (10.0, 10.0)), ('callback', confirmed)])
        self.assertEqual(observed[2:], [('quadro', confirmed), ('travada', LOCKED)] * 2)
        self.assertEqual([command['op'] for command in self.worker.commands], ['capture'])
        self.assertEqual(json.loads(self.worker.commands[0]['source']),
                         {'objectId': id(self.owner._main.pos)})
        # The game draws the bound circle at the confirmed pose (the first frame was local).
        centers = [values[:2] for values in self.drawn(OP_CIRCLE_SECTOR, 2)]
        self.assertEqual(centers, [(15.0, 10.0), confirmed, confirmed])
        # close_window() ends the loop and the program returns normally: like any program that
        # ends, the match stays with the execution (idle events) until Stop releases it, once.
        self.assertIsNotNone(self.owner._multiplayer_native)
        self.assertEqual(self.closes, 0)
        self.owner.release_multiplayer()
        self.assertEqual(self.closes, 1)
        self.owner.release_multiplayer()
        self.assertEqual(self.closes, 1)

    def test_author_error_releases_real_controller_once_and_keeps_original_error(self):
        self.install_native()
        self.install_namespace()
        result = self.execute("import pyray\nraise ValueError('erro da criança')")
        self.assertFalse(result['ok'])
        self.assertEqual(result['text'], 'erro da criança')
        self.assertEqual(self.closes, 1)
        self.assertIsNone(self.owner._multiplayer_native)
        self.owner.release_multiplayer()
        self.assertEqual(self.closes, 1)

    def test_exit_releases_the_real_controller_once(self):
        self.install_native()
        self.install_namespace()
        result = self.execute("from pyray import *\ninit_window(64, 48, 'x')\n"
                              "begin_drawing()\nend_drawing()\nexit()\n")
        self.assertTrue(result['ok'], result)
        self.assertIsNone(self.owner._multiplayer_native)
        self.assertEqual(self.closes, 1)


class Installer3dTest(InstallerTest):
    mode = '3d'

    def test_a_2d_execution_never_binds_a_3d_struct(self):
        self.install_native()
        self.install_namespace()
        result = self.execute("from pyray import *\ninit_window(64, 48, 'x')\n"
                              "outro = Vector2(1, 2)\n"
                              "@sz.when_started()\ndef comecou():\n"
                              "    sz.bind_player(outro, sz.my_player())\n"
                              "while not window_should_close():\n"
                              "    begin_drawing()\n    end_drawing()\n")
        self.assertFalse(result['ok'])
        self.assertIn('Vector3', result['text'])
        self.assertEqual(self.worker.commands, [])

    def test_bound_vector_takes_the_confirmed_pose_and_the_game_draws_it_there(self):
        self.install_native()
        self.install_namespace()
        result = self.execute(GAME_3D)
        self.assertTrue(result['ok'], result)
        observed = self.owner._main.observed
        confirmed = (1.5, 0.5, -2.0)
        self.assertEqual(observed[:2], [('quadro', (0.0, 0.0, 0.0)), ('callback', confirmed)])
        self.assertEqual(observed[2:], [('quadro', confirmed), ('travada', LOCKED)] * 2)
        self.assertEqual(json.loads(self.worker.commands[0]['source']),
                         {'objectId': id(self.owner._main.pos)})
        cubes = [values[:3] for values in self.drawn(OP_CUBE, 3)]
        self.assertEqual(cubes, [(0.0, 0.0, -1.0), confirmed, confirmed])
        self.owner.release_multiplayer()
        self.assertEqual(self.closes, 1)


if __name__ == '__main__':
    unittest.main()
