"""Real interpreter/pygame-ce 2.5.7/_szpygame/native-controller composition; FFI/SDK are doubles.

The actual bootstrap, browser channels, Pyodide and signed runtime require separate acceptance.
Needs a CPython 3.14.2 with pygame-ce==2.5.7 (the CI job studio-python-extensions):

    python -I -B -X utf8 packages/studio/src/runtime/python/multiplayer/__tests__/pygame_installer_test.py
"""
import importlib.util
import json
import os
from pathlib import Path
import runpy
import sys
import tempfile
import unittest

os.environ['SDL_VIDEODRIVER'] = 'dummy'
os.environ['SDL_AUDIODRIVER'] = 'dummy'
os.environ['PYGAME_HIDE_SUPPORT_PROMPT'] = '1'

HERE = Path(__file__).resolve().parent
base = runpy.run_path(str(HERE / 'interpreter_owner_test.py'), run_name='_pygame_installer_fixture')
RUNTIME = HERE.parents[1]
SOURCE = (HERE.parent / 'authoring.py').read_text(encoding='utf8')
REFERENCE_SOURCE = (HERE.parent / 'pygame_native.py').read_text(encoding='utf8')
CONTROLLER_SOURCE = (HERE.parent / 'pgzero_controller.py').read_text(encoding='utf8')
NATIVE_LIMITS = {'models': 128, 'chars': 64, 'coordinate': 100000}
LOCKED = 'Este personagem participa da partida. Use uma ação do Multiplayer para movê-lo.'
PYGAME_SPEC = importlib.util.find_spec('pygame')
if PYGAME_SPEC is None:
    raise SystemExit('Esta prova precisa do pygame-ce 2.5.7 instalado neste Python.')
PYGAME_PACKAGE = Path(PYGAME_SPEC.origin).parent
ENGINE_PACKAGES = {
    'pygame': PYGAME_PACKAGE,
    '_szpygame': RUNTIME / 'pygame' / 'py' / '_szpygame',
    'pgzero': RUNTIME / 'pgzero' / 'py' / 'pgzero',
}


def link(target, path):
    """The extension folder as the Worker extracts it: links, not copies of pygame-ce."""
    if os.name == 'nt':
        import _winapi
        _winapi.CreateJunction(str(target), str(path))
    else:
        os.symlink(target, path, target_is_directory=True)


def forget_engine_modules():
    for key in list(sys.modules):
        if key in ('pgzero', 'pgzrun', 'pygame', '_szpygame') or key.startswith(
                ('pgzero.', 'pygame.', '_szpygame.')):
            del sys.modules[key]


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
            token = 'pygame_' + str(len(self.commands))

            def capture():
                self.bindings[token] = {'token': token, 'status': 'captured'}
            return base['Deferred'](json.dumps({'ok': True, 'token': token}), capture)
        return base['Deferred'](json.dumps({'ok': True, 'token': None}))

    def bind(self, token):
        self.bindings[token] = {'token': token, 'status': 'bound', 'entityId': 1,
                                'generation': 1, 'definitionId': 'nave', 'x': 64, 'y': -32,
                                'qz': 0, 'qw': 1}


GAME = """import sys
import pygame

pygame.init()
tela = pygame.display.set_mode((320, 240))
observed = []


class Nave(pygame.sprite.Sprite):
    def __init__(self):
        super().__init__()
        self.image = pygame.Surface((16, 16))
        self.image.fill((200, 10, 10))
        self.rect = self.image.get_rect(center=(10, 10))


nave = Nave()
grupo = pygame.sprite.Group(nave)


@sz.when_started()
def comecou():
    sz.bind_player(nave, sz.my_player())
    observed.append(('callback', nave.rect.center))


quadros = 0
while True:
    for evento in pygame.event.get():
        pass
    quadros += 1
    observed.append(('quadro', nave.rect.center))
    try:
        nave.rect.x += 5
    except RuntimeError as erro:
        observed.append(('travada', str(erro)))
    tela.fill((0, 0, 0))
    grupo.draw(tela)
    observed.append(('pixel', tuple(tela.get_at(nave.rect.center))[:3]))
    pygame.display.flip()
    if quadros == 3:
        pygame.quit()
        sys.exit()
"""


class InstallerTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.extensions = tempfile.TemporaryDirectory()
        cls.directory = str(Path(cls.extensions.name).resolve() / 'python-pygame-1.0.0')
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
        pygame = sys.modules.get('pygame')
        if pygame is not None and hasattr(pygame, 'display'):
            pygame.display.quit()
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

    def install_native(self):
        self.owner.prepare_multiplayer()
        self.owner.install_pygame(self.directory, self.exchange, self.decode, self.worker,
                                  REFERENCE_SOURCE, CONTROLLER_SOURCE, json.dumps(NATIVE_LIMITS))

    def install_namespace(self):
        def close():
            self.closes += 1
            self.worker.live = False
        self.owner.install_multiplayer(SOURCE, self.backend, json.dumps(base['LIMITS']), close)

    def execute(self, source):
        self.path.write_text(source, encoding='utf8')
        return json.loads(self.owner.execute())

    # -- refusals first ---------------------------------------------------------------------

    def test_unadmitted_and_missing_native_installations_fail_closed(self):
        with self.assertRaisesRegex(RuntimeError, 'não podem ser substituídas'):
            self.owner.install_pygame(self.directory, self.exchange, self.decode, self.worker,
                                      REFERENCE_SOURCE, CONTROLLER_SOURCE,
                                      json.dumps(NATIVE_LIMITS))
        self.assertNotIn('pygame', sys.modules)
        self.owner.prepare_multiplayer()
        with self.assertRaisesRegex(RuntimeError, 'referências reais'):
            self.owner.install_pygame(self.directory, self.exchange, self.decode)
        self.assertIsNone(self.owner._multiplayer_native)
        self.assertNotIn('pygame', sys.modules)

    def test_author_engine_files_are_refused_without_evaluating_them(self):
        root = Path(self.project.name)
        marker = root / 'marker.txt'
        for name in ('pygame', '_szpygame', 'pgzero'):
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
                        owner.install_pygame(self.directory, self.exchange, self.decode,
                                             self.worker, REFERENCE_SOURCE, CONTROLLER_SOURCE,
                                             json.dumps(NATIVE_LIMITS))
                finally:
                    author.unlink()
                self.assertFalse(marker.exists())
                self.assertNotIn(name, sys.modules)
                self.assertIsNone(owner._multiplayer_native)
        package = root / 'pygame'
        package.mkdir()
        (package / '__init__.py').write_text("raise AssertionError('author package ran')",
                                             encoding='utf8')
        forget_engine_modules()
        self.owner.prepare_multiplayer()
        with self.assertRaisesRegex(RuntimeError, 'não pode substituir'):
            self.owner.install_pygame(self.directory, self.exchange, self.decode, self.worker,
                                      REFERENCE_SOURCE, CONTROLLER_SOURCE,
                                      json.dumps(NATIVE_LIMITS))
        self.assertNotIn('pygame', sys.modules)

    def test_real_worker_not_ready_is_refused_without_namespace(self):
        self.worker.live = False
        with self.assertRaisesRegex(RuntimeError, 'ainda não confirmou'):
            self.install_native()
        self.assertIsNone(self.owner._multiplayer_native)
        self.assertNotIn('sz', self.owner._main.__dict__)

    # -- the composition -----------------------------------------------------------------------

    def test_owner_installs_real_controller_without_exposing_namespace_early(self):
        self.install_native()
        self.assertIsNotNone(self.owner._multiplayer_native)
        self.assertNotIn('sz', self.owner._main.__dict__)
        self.assertNotIn('_sz_pygame_execution_references', sys.modules)
        self.assertNotIn('_sz_pygame_execution_controller', sys.modules)
        self.install_namespace()
        self.assertIn('sz', self.owner._main.__dict__)

    def test_bound_sprite_takes_the_confirmed_pose_and_the_game_draws_it_there(self):
        self.install_native()
        self.install_namespace()
        result = self.execute(GAME)
        self.assertTrue(result['ok'], result)
        observed = self.owner._main.observed
        confirmed = (160 + 64, 120 - 32)
        # The binding happens at the first safe point of the loop (an exchange of
        # pygame.event.get or of the first flip, depending on the platform's clock). Before it the
        # Sprite is local like any other; from then on the confirmed pose wins, local motion is
        # refused and the game paints the Sprite there.
        self.assertEqual([item for item in observed if item[0] == 'callback'],
                         [('callback', confirmed)])
        split = observed.index(('callback', confirmed))
        before, after = observed[:split], observed[split + 1:]
        self.assertIn(before, ([], [('quadro', (10, 10)), ('pixel', (200, 10, 10))]))
        frames = 3 - len(before) // 2
        self.assertGreaterEqual(frames, 2)
        self.assertEqual(after, [
            ('quadro', confirmed), ('travada', LOCKED), ('pixel', (200, 10, 10))] * frames)
        self.assertEqual([command['op'] for command in self.worker.commands], ['capture'])
        self.assertEqual(json.loads(self.worker.commands[0]['source']),
                         {'spriteId': id(self.owner._main.nave)})
        # Every presented frame is the whole screen in pixels, never a mission observation.
        presented = [header for header, _ in self.frames if not header['keep']]
        self.assertEqual(len(presented), 3)
        self.assertTrue(all(header['actors'] == [] for header in presented))
        # pygame.quit() and sys.exit(): the controller is released once.
        self.assertIsNone(self.owner._multiplayer_native)
        self.assertEqual(self.closes, 1)
        self.owner.release_multiplayer()
        self.assertEqual(self.closes, 1)

    def test_author_error_releases_real_controller_once_and_keeps_original_error(self):
        self.install_native()
        self.install_namespace()
        result = self.execute("import pygame\nraise ValueError('erro da criança')")
        self.assertFalse(result['ok'])
        self.assertEqual(result['text'], 'erro da criança')
        self.assertEqual(self.closes, 1)
        self.assertIsNone(self.owner._multiplayer_native)
        self.owner.release_multiplayer()
        self.assertEqual(self.closes, 1)

    def test_exit_releases_the_real_controller_once(self):
        self.install_native()
        self.install_namespace()
        result = self.execute("import pygame\npygame.init()\npygame.display.set_mode((64, 48))\n"
                              "pygame.display.flip()\nexit()\n")
        self.assertTrue(result['ok'], result)
        self.assertIsNone(self.owner._multiplayer_native)
        self.assertEqual(self.closes, 1)


if __name__ == '__main__':
    unittest.main()
