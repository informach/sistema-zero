"""Real CPython/Pygame Zero Actor references and controller; Worker replies are explicit doubles.

This does not prove the browser bootstrap, room authority or an installed Pyodide runtime.
Run by pgzeroNative.test.ts with the pinned CPython.
"""
import gc
import importlib.util
import json
import os
from pathlib import Path
import struct
import sys
import tempfile
import types
import unittest
import zlib

HERE = Path(__file__).resolve().parent
PACKAGE = str((HERE.parent.parent / 'pgzero' / 'py').resolve())
LIMITS = {'models': 128, 'chars': 128, 'coordinate': 100000}


def _load(name, filename):
    spec = importlib.util.spec_from_file_location(name, HERE.parent / filename)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


native_module = _load('_pgzero_native_under_test', 'pgzero_native.py')
controller_module = _load('_pgzero_controller_under_test', 'pgzero_controller.py')


def png(width, height):
    def chunk(kind, data):
        body = kind + data
        return struct.pack('>I', len(data)) + body + struct.pack('>I', zlib.crc32(body))
    head = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0))
    return head + chunk(b'IEND', b'')


class Browser:
    def __init__(self):
        self.headers = []
        self.now = 0.0

    def __call__(self, header, payload):
        self.headers.append(json.loads(header))
        self.now += 1000 / 60
        return json.dumps({'events': [], 'now': self.now}), None


class Deferred:
    def __init__(self, action):
        self.action = action


class Worker:
    def __init__(self):
        self.live = True
        self.commands = []
        self.bindings = {}

    def status(self):
        return json.dumps({'version': 1, 'live': self.live, 'bindings': list(self.bindings.values())})

    def request(self, raw):
        def perform():
            command = json.loads(raw)
            self.commands.append(command)
            if command['op'] == 'capture':
                token = 'pgzero_' + str(len(self.commands))
                self.bindings[token] = {'token': token, 'status': 'captured'}
                return json.dumps({'ok': True, 'token': token})
            if command['op'] == 'release':
                del self.bindings[command['token']]
                return json.dumps({'ok': True, 'token': None})
            if command['op'] == 'refresh':
                return json.dumps({'ok': True, 'token': None})
            raise AssertionError('Unexpected native operation')
        return Deferred(perform)

    def bind(self, token, *, entity=1, generation=1, x=64, y=-32, qz=0, qw=1):
        self.bindings[token] = {'token': token, 'status': 'bound', 'entityId': entity,
                                'generation': generation, 'definitionId': 'nave',
                                'x': x, 'y': y, 'qz': qz, 'qw': qw}


def wait(deferred):
    return deferred.action()


class Case(unittest.TestCase):
    def setUp(self):
        for name in list(sys.modules):
            if name == 'pgzero' or name.startswith('pgzero.') or name == 'pgzrun':
                del sys.modules[name]
        if PACKAGE not in sys.path:
            sys.path.insert(0, PACKAGE)
        self.folder = tempfile.TemporaryDirectory()
        self.root = os.path.realpath(self.folder.name)
        os.makedirs(os.path.join(self.root, 'images'))
        for name, size in (('nave', (40, 20)), ('nave_ferida', (40, 20)), ('outra', (10, 10))):
            with open(os.path.join(self.root, 'images', name + '.png'), 'wb') as stream:
                stream.write(png(*size))
        import pgzero.actor
        import pgzero.game
        import pgzero.loaders
        import pgzero.screen
        from pgzero import _sz
        self.sz, self.actor_module = _sz, pgzero.actor
        self.Actor = pgzero.actor.Actor
        self.browser = Browser()
        self.checkpoints = 0
        _sz.configure(self.browser, None, self.root)
        pgzero.loaders.set_root(os.path.join(self.root, 'main.py'))
        self.main = types.ModuleType('__main__')
        self.main.WIDTH, self.main.HEIGHT = 320, 240
        self.engine = native_module.PgzeroNativeEngine(
            pgzero.actor, _sz, pgzero.game, pgzero.screen, self.main,
            coordinate_limit=LIMITS['coordinate'], binding_limit=LIMITS['models'])
        self.worker = Worker()

    def tearDown(self):
        self.sz.configure(None, None, '.')
        self.folder.cleanup()

    def controller(self):
        owner = controller_module.PgzeroNativeController(
            self.engine, request=self.worker.request, status=self.worker.status,
            wait=wait, limits=dict(LIMITS))
        self.sz.configure(self.browser, None, self.root, checkpoint=self.checkpoint,
                          mission=False, native=owner)
        # The game loop opened its screen (Pygame Zero's reinit_screen).
        game = sys.modules['pgzero.game']
        game.screen = sys.modules['pgzero.screen'].Screen(320, 240)
        return owner

    def checkpoint(self):
        self.checkpoints += 1


class References(Case):
    def test_reads_only_real_actors_from_engine_storage(self):
        references = self.engine.references()
        hero = self.Actor('nave', (100, 50))
        reference = references.capture(hero)
        model = references.appearance(reference)
        self.assertEqual(model, {'actorId': id(hero), 'imageId': self.sz._images.ids[hero._orig_surf._path]})
        for value in (object(), types.SimpleNamespace(_rect=hero._rect), 'nave', None):
            with self.assertRaises(ValueError):
                references.capture(value)

    def test_subclass_getattr_and_eq_never_run(self):
        events = []

        class Sneaky(self.Actor):
            def __getattribute__(self, name):
                if not name.startswith('_') or name == '__dict__':
                    events.append(name)
                return super().__getattribute__(name)

            def __eq__(self, other):
                events.append('eq')
                return True

            __hash__ = object.__hash__

        references = self.engine.references()
        hero = Sneaky('nave', (10, 10))
        events.clear()
        reference = references.capture(hero)
        references.appearance(reference)
        references.claim(reference)
        references.apply_pose(reference, 0, 0, 0, 1)
        self.assertEqual(events, [])

    def test_forged_images_and_rects_are_stale(self):
        references = self.engine.references()
        hero = self.Actor('nave', (10, 10))
        hero.__dict__['_orig_surf'] = types.SimpleNamespace(_id=1, _path='x')
        with self.assertRaises(ValueError):
            references.capture(hero)
        other = self.Actor('nave', (10, 10))
        other.__dict__['_rect'] = types.SimpleNamespace(x=0, y=0, w=1, h=1)
        with self.assertRaises(ValueError):
            references.capture(other)
        unregistered = self.Actor('outra', (10, 10))
        self.sz._images.ids[unregistered._orig_surf._path] = 999
        with self.assertRaises(ValueError):
            references.capture(unregistered)

    def test_new_image_invalidates_the_visual_snapshot_not_the_pose(self):
        references = self.engine.references()
        hero = self.Actor('nave', (10, 10))
        reference = references.capture(hero)
        hero.image = 'nave_ferida'
        with self.assertRaises(ValueError):
            references.appearance(reference)
        references.apply_pose(reference, 0, 0, 0, 1)
        self.assertEqual(hero.pos, (160, 120))

    def test_confirmed_pose_uses_screen_center_y_down_and_kernel_rotation(self):
        references = self.engine.references()
        hero = self.Actor('nave', (5, 5))
        reference = references.capture(hero)
        references.apply_pose(reference, 64, -32, 0, 1)
        self.assertEqual(hero.pos, (160 + 64, 120 - 32))
        self.assertEqual(hero.angle, 0)
        # A quarter turn counter-clockwise: the rotated image swaps its sides, the center stays.
        references.apply_pose(reference, 0, 0, 0.7071067811865476, 0.7071067811865476)
        self.assertEqual(hero.angle, 90.0)
        self.assertEqual((hero.width, hero.height), (20, 40))
        self.assertAlmostEqual(hero.x, 160)
        self.assertAlmostEqual(hero.y, 120)
        # The open screen wins over the module's WIDTH/HEIGHT.
        self.sz_screen = sys.modules['pgzero.screen'].Screen(800, 600)
        sys.modules['pgzero.game'].screen = self.sz_screen
        references.apply_pose(reference, 0, 0, 0, 1)
        self.assertEqual(hero.pos, (400, 300))

    def test_invalid_poses_and_screens_are_refused_without_writing(self):
        references = self.engine.references()
        hero = self.Actor('nave', (5, 5))
        reference = references.capture(hero)
        for pose in ((float('nan'), 0, 0, 1), (10 ** 9, 0, 0, 1), (0, 0, 0.5, 0.5),
                     (True, 0, 0, 1), (0, 0, 2, 0), ('1', 0, 0, 1)):
            with self.assertRaises(ValueError):
                references.apply_pose(reference, *pose)
        self.assertEqual(hero.pos, (5, 5))
        for size in (('800', 600), (0, 600), (5000, 600), (True, 600)):
            self.main.WIDTH, self.main.HEIGHT = size
            with self.assertRaises(ValueError):
                references.apply_pose(reference, 0, 0, 0, 1)
        self.assertEqual(hero.pos, (5, 5))

    def test_claims_are_limited_and_released_by_reference(self):
        engine = native_module.PgzeroNativeEngine(
            self.actor_module, self.sz, sys.modules['pgzero.game'], sys.modules['pgzero.screen'],
            self.main, coordinate_limit=1000, binding_limit=1)
        references = engine.references()
        first, second = self.Actor('nave'), self.Actor('nave')
        one, two = references.capture(first), references.capture(second)
        references.claim(one)
        references.claim(one)
        with self.assertRaises(ValueError):
            references.claim(two)
        with self.assertRaises(RuntimeError):
            references.guard_local_motion(first)
        references.guard_local_motion(second)
        references.release(one)
        references.guard_local_motion(first)
        references.claim(two)
        references.revoke()
        references.guard_local_motion(second)
        with self.assertRaises(ValueError):
            references.capture(first)

    def test_constructor_frames_are_not_safe_points(self):
        seen = []
        engine = self.engine

        class Probe(self.Actor):
            def __init__(self, *args, **kwargs):
                seen.append(engine.is_constructing(sys._getframe()))
                super().__init__(*args, **kwargs)

        Probe('nave')
        self.assertEqual(seen, [True])
        self.assertFalse(engine.is_constructing(sys._getframe()))


class Controller(Case):
    def test_binding_writes_pose_locks_motion_and_leaves_local_drawing(self):
        owner = self.controller()
        hero = self.Actor('nave', (10, 10))
        token = owner.token_for(hero)
        self.assertEqual(self.worker.commands[-1]['op'], 'capture')
        self.assertEqual(json.loads(self.worker.commands[-1]['source']),
                         {'actorId': id(hero), 'imageId': hero._orig_surf._id})
        # Captured but not bound: the child still moves and draws it.
        hero.x += 5
        self.assertFalse(owner.suppresses_draw(hero))
        self.worker.bind(token)
        owner.synchronize()
        self.assertEqual(hero.pos, (224, 88))
        self.assertTrue(owner.suppresses_draw(hero))
        for move in (lambda: setattr(hero, 'x', 1), lambda: setattr(hero, 'pos', (1, 1)),
                     lambda: setattr(hero, 'left', 1), lambda: setattr(hero, 'angle', 30),
                     lambda: setattr(hero, 'anchor', ('left', 'top')),
                     lambda: setattr(hero, 'center', (3, 3))):
            with self.assertRaisesRegex(RuntimeError, 'participa da partida'):
                move()
        self.assertEqual(hero.pos, (224, 88))
        # Drawing it records nothing in the child's frame.
        self.sz.frame.begin()
        hero.draw()
        self.assertEqual(self.sz.frame.records, 0)
        other = self.Actor('outra', (1, 1))
        other.x = 3
        other.draw()
        self.assertEqual(self.sz.frame.records, 1)

    def test_new_costume_keeps_the_confirmed_pose_and_refreshes_the_model(self):
        owner = self.controller()
        hero = self.Actor('nave', (10, 10))
        token = owner.token_for(hero)
        self.worker.bind(token)
        owner.synchronize()
        hero.image = 'nave_ferida'
        self.assertEqual(hero.pos, (224, 88))
        owner.checkpoint()
        self.assertEqual(self.worker.commands[-1]['op'], 'refresh')
        self.assertEqual(json.loads(self.worker.commands[-1]['source'])['imageId'],
                         hero._orig_surf._id)
        self.worker.bind(token, x=0, y=0)
        owner.synchronize()
        self.assertEqual(hero.pos, (160, 120))

    def test_stale_generation_and_revocation_retire_without_returning_to_local_drawing(self):
        owner = self.controller()
        hero = self.Actor('nave', (10, 10))
        token = owner.token_for(hero)
        self.worker.bind(token)
        owner.synchronize()
        self.worker.bind(token, generation=2)
        with self.assertRaises(ValueError):
            owner.synchronize()
        self.worker.bindings[token] = {'token': token, 'status': 'revoked'}
        owner.synchronize()
        self.assertTrue(owner.suppresses_draw(hero))
        with self.assertRaisesRegex(RuntimeError, 'não está mais disponível'):
            hero.x = 1
        owner.revoke()
        self.assertTrue(owner.suppresses_draw(hero))
        with self.assertRaisesRegex(RuntimeError, 'não está mais disponível'):
            hero.y = 1
        with self.assertRaises(RuntimeError):
            owner.synchronize()

    def test_forged_status_and_replies_are_refused(self):
        owner = self.controller()
        hero = self.Actor('nave', (10, 10))
        token = owner.token_for(hero)
        for item in ({'token': token, 'status': 'bound'},
                     {'token': 'outro', 'status': 'captured'},
                     {'token': token, 'status': 'bound', 'entityId': 0, 'generation': 1,
                      'definitionId': 'nave', 'x': 0, 'y': 0, 'qz': 0, 'qw': 1},
                     {'token': '../x', 'status': 'captured'}):
            self.worker.bindings = {'x': item}
            with self.assertRaises(ValueError):
                owner.synchronize()
        self.worker.bindings = {token: {'token': token, 'status': 'captured'}}
        owner.synchronize()
        self.worker.request = lambda raw: Deferred(lambda: json.dumps({'ok': True, 'token': '!!'}))
        owner._request = self.worker.request
        with self.assertRaises(ValueError):
            owner.token_for(self.Actor('outra'))

    def test_unavailable_owner_refuses_new_references(self):
        owner = self.controller()
        self.worker.live = False
        self.assertFalse(owner.ready())
        with self.assertRaises(RuntimeError):
            owner.token_for(self.Actor('nave'))

    def test_collected_unbound_captures_are_released(self):
        owner = self.controller()
        token = owner.token_for(self.Actor('nave'))
        gc.collect()
        owner.checkpoint()
        self.assertEqual(self.worker.commands[-1], {'op': 'release', 'token': token})

    def test_native_guards_require_a_checkpoint(self):
        owner = controller_module.PgzeroNativeController(
            self.engine, request=self.worker.request, status=self.worker.status,
            wait=wait, limits=dict(LIMITS))
        with self.assertRaises(RuntimeError):
            self.sz.configure(self.browser, None, self.root, native=owner)
        with self.assertRaises(TypeError):
            controller_module.PgzeroNativeController(
                self.engine, request=self.worker.request, status=self.worker.status,
                wait=wait, limits={'models': 1})

    def test_a_game_without_update_redraws_when_the_room_moves_the_bound_actor(self):
        # The MP-51 reference shape: the child draws a mark at the Actor's pose and has no
        # update(). Pygame Zero only calls draw() when something may have changed; a pose the
        # room confirmed is such a change, like an input event (SALA-PELA-TELA-20261231).
        owner = self.controller()
        hero = self.Actor('nave', (10, 10))
        token = owner.token_for(hero)
        from pgzero import runner
        module = types.ModuleType('__main__')
        module.__file__ = os.path.join(self.root, 'main.py')
        runner.prepare_mod(module)
        module.WIDTH, module.HEIGHT = 320, 240
        module.hero = hero
        exec("def draw():\n    screen.fill((0, 0, 0))\n"
             "    screen.draw.filled_circle(hero.pos, 22, (255, 0, 0))\n    hero.draw()\n",
             module.__dict__)
        # What the room confirms after each frame (None: the same status as before).
        script = [None, (64, -32), None, None, (0, 0), None]
        sent = []

        def browser(header, payload):
            if len(sent) == len(script):
                raise SystemExit
            change = script[len(sent)]
            sent.append(json.loads(header)['keep'])
            if change is not None:
                self.worker.bind(token, x=change[0], y=change[1])
            return self.browser(header, payload)

        def checkpoint():
            owner.checkpoint()

        self.sz.configure(browser, None, self.root, checkpoint=checkpoint, mission=False,
                          native=owner)
        with self.assertRaises(SystemExit):
            runner.run_mod(module)
        # Frame 1 shows the first draw. The pose confirmed after frame 2 is drawn and sent with
        # frame 3; the same pose again keeps the screen; the next move is sent with frame 6.
        self.assertEqual(sent, [True, False, False, True, True, False])
        self.assertEqual(hero.pos, (160, 120))

    def test_a_repeated_pose_does_not_ask_for_a_new_frame(self):
        owner = self.controller()
        hero = self.Actor('nave', (10, 10))
        token = owner.token_for(hero)
        self.worker.bind(token)
        owner.synchronize()
        self.assertTrue(self.sz.take_redraw())
        owner.synchronize()
        self.assertFalse(self.sz.take_redraw())
        self.worker.bind(token, x=0, y=0, qz=0.7071067811865476, qw=0.7071067811865476)
        owner.synchronize()
        self.assertTrue(self.sz.take_redraw())
        self.assertFalse(self.sz.take_redraw())

    def test_multiplayer_checkpoint_does_not_observe_actors(self):
        self.controller()
        hero = self.Actor('nave', (10, 10))
        hero.draw()
        self.sz.present(320, 240, 'Jogo')
        self.assertEqual(self.browser.headers[-1]['actors'], [])
        self.assertEqual(self.checkpoints, 1)


if __name__ == '__main__':
    unittest.main()
