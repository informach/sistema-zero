"""Real interpreter/Pygame Zero/native-controller composition in CPython; FFI/SDK are doubles.

The actual bootstrap, browser channels, Pyodide and signed runtime require separate acceptance.
Run by pgzeroInstaller.test.ts with the pinned CPython.
"""
from array import array
import json
import os
from pathlib import Path
import runpy
import struct
import sys
import tempfile
import unittest
import zlib

HERE = Path(__file__).resolve().parent
base = runpy.run_path(str(HERE / 'interpreter_owner_test.py'), run_name='_pgzero_installer_fixture')
RUNTIME = HERE.parents[1]
PGZERO = str((RUNTIME / 'pgzero' / 'py').resolve())
SOURCE = (HERE.parent / 'authoring.py').read_text(encoding='utf8')
REFERENCE_SOURCE = (HERE.parent / 'pgzero_native.py').read_text(encoding='utf8')
CONTROLLER_SOURCE = (HERE.parent / 'pgzero_controller.py').read_text(encoding='utf8')
NATIVE_LIMITS = {'models': 128, 'chars': 128, 'coordinate': 100000}


def png(width, height):
    def chunk(kind, data):
        body = kind + data
        return struct.pack('>I', len(data)) + body + struct.pack('>I', zlib.crc32(body))
    head = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0))
    return head + chunk(b'IEND', b'')


class Worker:
    def __init__(self):
        self.live = True
        self.commands = []
        self.bindings = {}
        self.room_changed = False

    def changed(self):
        changed, self.room_changed = self.room_changed, False
        return changed

    def status(self):
        return json.dumps({'version': 1, 'live': self.live, 'bindings': list(self.bindings.values())})

    def request(self, raw):
        command = json.loads(raw)
        self.commands.append(command)
        if command['op'] == 'capture':
            token = 'pgzero_' + str(len(self.commands))
            def capture():
                self.bindings[token] = {'token': token, 'status': 'captured'}
            return base['Deferred'](json.dumps({'ok': True, 'token': token}), capture)
        return base['Deferred'](json.dumps({'ok': True, 'token': None}))

    def bind(self, token):
        self.bindings[token] = {'token': token, 'status': 'bound', 'entityId': 1,
           'generation': 1, 'definitionId': 'nave', 'x': 64, 'y': -32, 'qz': 0, 'qw': 1}


class InstallerTest(unittest.TestCase):
    def setUp(self):
        self.previous = (os.getcwd(), list(sys.path), list(sys.argv), sys.stdin,
                         sys.modules.get('__main__'), list(sys.meta_path))
        for key in list(sys.modules):
            if key in ('pgzero', 'pgzrun', 'pygame') or key.startswith(('pgzero.', 'pygame.')):
                del sys.modules[key]
        self.directory = tempfile.TemporaryDirectory()
        root = Path(self.directory.name)
        (root / 'images').mkdir()
        (root / 'images' / 'nave.png').write_bytes(png(40, 20))
        self.path = root / 'main.py'
        self.path.write_text('observed = []', encoding='utf8')
        self.owner = base['Owner']()
        self.owner.prepare(self.directory.name, self.path.name, lambda: '{"line":null}')
        self.worker, self.closes, self.frames = Worker(), 0, []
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
            if key in ('pgzero', 'pgzrun', 'pygame') or key.startswith(('pgzero.', 'pygame.')):
                del sys.modules[key]
        cwd, paths, arguments, stdin, main, finders = self.previous
        os.chdir(cwd)
        sys.path, sys.argv, sys.stdin = paths, arguments, stdin
        sys.meta_path[:] = finders
        if hasattr(sys, '_pgzrun'):
            del sys._pgzrun
        if main is None:
            sys.modules.pop('__main__', None)
        else:
            sys.modules['__main__'] = main
        self.directory.cleanup()

    async def _exchange(self, header, payload):
        self.frames.append((json.loads(header), bytes(payload)))
        return json.dumps({'events': [], 'now': 1000 / 60 * len(self.frames)})

    def exchange(self, header, payload):
        return self._exchange(header, payload)

    def decode(self, path):
        raise AssertionError('No pixel reads in these programs')

    def install_native(self):
        self.owner.prepare_multiplayer()
        self.owner.install_pgzero(PGZERO, self.exchange, self.decode, self.worker,
                                  REFERENCE_SOURCE, CONTROLLER_SOURCE, json.dumps(NATIVE_LIMITS))

    def install_namespace(self):
        def close():
            self.closes += 1
            self.worker.live = False
        self.owner.install_multiplayer(SOURCE, self.backend, json.dumps(base['LIMITS']), close)

    def execute(self, source):
        self.path.write_text(source, encoding='utf8')
        return json.loads(self.owner.execute())

    def test_owner_installs_real_controller_without_exposing_namespace_early(self):
        self.install_native()
        self.assertIsNotNone(self.owner._multiplayer_native)
        self.assertNotIn('sz', self.owner._main.__dict__)
        self.assertNotIn('_sz_pgzero_execution_references', sys.modules)
        self.assertNotIn('_sz_pgzero_execution_controller', sys.modules)
        self.install_namespace()
        self.assertIn('sz', self.owner._main.__dict__)

    def test_bound_actor_gets_confirmed_pose_before_the_loop_and_leaves_local_drawing(self):
        self.install_native()
        self.install_namespace()
        result = self.execute("""observed = []
hero = Actor('nave', (10, 10))
@sz.when_started()
def started():
    sz.bind_player(hero, sz.my_player())
    observed.append(('callback', hero.pos))
frames = 0
def update():
    global frames
    frames += 1
    observed.append(('update', hero.pos))
    try:
        hero.x += 5
    except RuntimeError as error:
        observed.append(('locked', str(error)))
    if frames == 2:
        exit()
def draw():
    screen.clear()
    hero.draw()
""")
        self.assertTrue(result['ok'], result)
        locked = 'Este personagem participa da partida. Use uma ação do Multiplayer para movê-lo.'
        self.assertEqual(self.owner._main.observed, [
            ('callback', (464, 268)),
            ('update', (464, 268)), ('locked', locked),
            ('update', (464, 268)), ('locked', locked)])
        self.assertEqual([operation['op'] for operation in self.worker.commands], ['capture'])
        drawn = [array('d', payload).tolist() for header, payload in self.frames if not header['keep']]
        self.assertTrue(drawn)
        # Only screen.clear(): the bound Actor is never blitted in the child's frame.
        for ops in drawn:
            self.assertEqual(ops, [1.0, 0.0, 0.0, 0.0, 255.0])
        self.assertTrue(all(header['actors'] == [] for header, _ in self.frames))

    def test_a_program_without_update_draws_again_when_the_room_changes_what_it_reads(self):
        # Pygame Zero calls draw() only on a change. The room changing a value the program reads
        # (or delivering an event) is one, like an input event (PGZERO-REDESENHO-20261231).
        sent = []

        async def exchange(header, payload):
            sent.append(json.loads(header)['keep'])
            if len(sent) == 6:
                raise SystemExit
            if len(sent) == 3:
                self.worker.room_changed = True
            return json.dumps({'events': [], 'now': 1000 / 60 * len(sent)})

        self.owner.prepare_multiplayer()
        self.owner.install_pgzero(PGZERO, exchange, self.decode, self.worker,
                                  REFERENCE_SOURCE, CONTROLLER_SOURCE, json.dumps(NATIVE_LIMITS))
        self.install_namespace()
        result = self.execute("def draw():\n    screen.clear()\n")
        self.assertTrue(result['ok'], result)
        # Frame 2 shows the first draw; the change seen with frame 3 is drawn and sent with frame 4.
        self.assertEqual(sent, [True, False, True, False, True, True])

    def test_author_pgzero_file_is_refused_without_evaluating_or_overriding_it(self):
        marker = Path(self.directory.name) / 'marker.txt'
        (Path(self.directory.name) / 'pgzero.py').write_text(
            "from pathlib import Path\nPath('marker.txt').write_text('author ran')\n", encoding='utf8')
        with self.assertRaisesRegex(RuntimeError, 'não pode substituir'):
            self.install_native()
        self.assertFalse(marker.exists())
        self.assertNotIn('pgzero', sys.modules)
        self.assertIsNone(self.owner._multiplayer_native)

    def test_author_pgzero_package_is_also_refused_without_evaluation(self):
        package = Path(self.directory.name) / 'pgzero'
        package.mkdir()
        (package / '__init__.py').write_text("raise AssertionError('author package ran')", encoding='utf8')
        with self.assertRaisesRegex(RuntimeError, 'não pode substituir'):
            self.install_native()
        self.assertNotIn('pgzero', sys.modules)

    def test_unadmitted_and_missing_native_installations_fail_closed(self):
        with self.assertRaisesRegex(RuntimeError, 'não podem ser substituídas'):
            self.owner.install_pgzero(PGZERO, self.exchange, self.decode, self.worker,
                                      REFERENCE_SOURCE, CONTROLLER_SOURCE, json.dumps(NATIVE_LIMITS))
        self.assertNotIn('pgzero', sys.modules)
        self.owner.prepare_multiplayer()
        with self.assertRaisesRegex(RuntimeError, 'referências reais'):
            self.owner.install_pgzero(PGZERO, self.exchange, self.decode)
        self.assertIsNone(self.owner._multiplayer_native)

    def test_real_worker_not_ready_is_refused_without_namespace(self):
        self.worker.live = False
        with self.assertRaisesRegex(RuntimeError, 'ainda não confirmou'):
            self.install_native()
        self.assertIsNone(self.owner._multiplayer_native)
        self.assertNotIn('sz', self.owner._main.__dict__)

    def test_author_error_releases_real_controller_once_and_keeps_original_error(self):
        self.install_native()
        self.install_namespace()
        result = self.execute("hero = Actor('nave')\nraise ValueError('erro da criança')")
        self.assertFalse(result['ok'])
        self.assertEqual(result['text'], 'erro da criança')
        self.assertEqual(self.closes, 1)
        self.assertIsNone(self.owner._multiplayer_native)
        self.owner.release_multiplayer()
        self.assertEqual(self.closes, 1)

    def test_exit_releases_the_real_controller(self):
        self.install_native()
        self.install_namespace()
        result = self.execute("def update():\n    exit()\n")
        self.assertTrue(result['ok'], result)
        self.assertIsNone(self.owner._multiplayer_native)
        self.assertEqual(self.closes, 1)


if __name__ == '__main__':
    unittest.main()
