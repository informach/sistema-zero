"""Real CPython/pygame-ce 2.5.7 Sprite references and controller; Worker replies are doubles.

This does not prove the browser bootstrap, room authority or an installed Pyodide runtime.
Needs a CPython 3.14.2 with pygame-ce==2.5.7 (the CI job studio-python-extensions):

    python -I -B -X utf8 packages/studio/src/runtime/python/multiplayer/__tests__/pygame_native_test.py
"""
import gc
import importlib.util
import json
import os
from pathlib import Path
import sys
import types
import unittest

os.environ['SDL_VIDEODRIVER'] = 'dummy'
os.environ['SDL_AUDIODRIVER'] = 'dummy'
os.environ['PYGAME_HIDE_SUPPORT_PROMPT'] = '1'

import pygame  # noqa: E402

HERE = Path(__file__).resolve().parent
LIMITS = {'models': 128, 'chars': 64, 'coordinate': 100000}
LOCKED = 'Este personagem participa da partida. Use uma ação do Multiplayer para movê-lo.'
CLOSED = 'Este Sprite não está mais disponível nesta partida.'
assert pygame.version.ver == '2.5.7', pygame.version.ver


def _load(name, filename):
    spec = importlib.util.spec_from_file_location(name, HERE.parent / filename)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


native_module = _load('_pygame_native_under_test', 'pygame_native.py')
controller_module = _load('_pygame_controller_under_test', 'pgzero_controller.py')


class Deferred:
    def __init__(self, action):
        self.action = action


def wait(deferred):
    return deferred.action()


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
                token = 'pygame_' + str(len(self.commands))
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


class Ship(pygame.sprite.Sprite):
    def __init__(self, center=(10, 10), frect=False):
        super().__init__()
        self.image = pygame.Surface((40, 20))
        self.rect = (self.image.get_frect if frect else self.image.get_rect)(center=center)


# The engine patches pygame.sprite.Sprite once per process (once per execution in the browser).
ENGINE = native_module.PygameNativeEngine(
    pygame, coordinate_limit=LIMITS['coordinate'], binding_limit=LIMITS['models'])
STATE = {'owner': None}
ENGINE.install(lambda obj: 'free' if STATE['owner'] is None else STATE['owner'].motion_state(obj))


class Case(unittest.TestCase):
    def setUp(self):
        pygame.display.init()
        self.screen = pygame.display.set_mode((320, 240))
        self.engine = ENGINE
        self.worker = Worker()
        STATE['owner'] = None

    def tearDown(self):
        STATE['owner'] = None
        pygame.display.quit()

    def controller(self):
        owner = controller_module.PgzeroNativeController(
            self.engine, request=self.worker.request, status=self.worker.status,
            wait=wait, limits=dict(LIMITS), closed_message=native_module.CLOSED_MESSAGE)
        STATE['owner'] = owner
        return owner

    def bound(self, **pose):
        owner = self.controller()
        ship = Ship()
        token = owner.token_for(ship)
        self.worker.bind(token, **pose)
        owner.synchronize()
        return owner, ship, token


class References(Case):
    def test_reads_only_real_sprites_with_image_and_rect(self):
        references = self.engine.references()
        ship = Ship()
        reference = references.capture(ship)
        self.assertEqual(references.appearance(reference), {'spriteId': id(ship)})
        for value in (object(), types.SimpleNamespace(rect=ship.rect, image=ship.image), 'nave',
                      None, ship.rect, pygame.Rect(0, 0, 1, 1)):
            with self.assertRaises(ValueError):
                references.capture(value)
        bare = pygame.sprite.Sprite()
        with self.assertRaisesRegex(ValueError, 'image'):
            references.capture(bare)
        forged = Ship()
        forged.__dict__['_Sprite__rect'] = (0, 0, 10, 10)
        with self.assertRaises(ValueError):
            references.capture(forged)
        forged.__dict__['_Sprite__rect'] = pygame.Rect(0, 0, 1, 1)
        forged.__dict__['_Sprite__image'] = types.SimpleNamespace(get_size=lambda: (1, 1))
        with self.assertRaises(ValueError):
            references.capture(forged)

        # A subclass that draws from another rect than the one this component writes.
        class Elsewhere(Ship):
            @property
            def rect(self):
                return pygame.Rect(0, 0, 1, 1)

            @rect.setter
            def rect(self, value):
                pass

        with self.assertRaisesRegex(ValueError, 'image'):
            references.capture(Elsewhere())

    def test_subclass_getattr_and_eq_never_run(self):
        events = []

        class Sneaky(Ship):
            def __getattribute__(self, name):
                if not name.startswith('_') or name == '__dict__':
                    events.append(name)
                return super().__getattribute__(name)

            def __eq__(self, other):
                events.append('eq')
                return True

            __hash__ = object.__hash__

        references = self.engine.references()
        ship = Sneaky()
        events.clear()
        reference = references.capture(ship)
        references.appearance(reference)
        references.claim(reference)
        references.apply_pose(reference, 0, 0, 0, 1)
        self.assertEqual(events, [])

    def test_confirmed_pose_is_the_rect_center_from_the_screen_center_y_down(self):
        references = self.engine.references()
        ship = Ship()
        reference = references.capture(ship)
        references.apply_pose(reference, 64, -32, 0, 1)
        self.assertEqual(ship.rect.center, (160 + 64, 120 - 32))
        self.assertEqual(ship.rect.size, (40, 20))
        # The kernel's rotation is checked, never applied: a Sprite has no angle.
        references.apply_pose(reference, 0, 0, 0.7071067811865476, 0.7071067811865476)
        self.assertEqual(ship.rect.center, (160, 120))
        self.assertEqual(ship.rect.size, (40, 20))
        # FRect keeps the exact (float) center.
        floating = Ship(frect=True)
        other = references.capture(floating)
        references.apply_pose(other, 0.5, 0.25, 0, 1)
        self.assertEqual(floating.rect.center, (160.5, 120.25))

    def test_invalid_poses_and_screens_are_refused_without_writing(self):
        references = self.engine.references()
        ship = Ship((5, 5))
        reference = references.capture(ship)
        for pose in ((float('nan'), 0, 0, 1), (10 ** 9, 0, 0, 1), (0, 0, 0.5, 0.5),
                     (True, 0, 0, 1), (0, 0, 2, 0), ('1', 0, 0, 1)):
            with self.assertRaises(ValueError):
                references.apply_pose(reference, *pose)
        self.assertEqual(ship.rect.center, (5, 5))
        pygame.display.quit()
        with self.assertRaisesRegex(ValueError, 'set_mode'):
            references.apply_pose(reference, 0, 0, 0, 1)
        self.assertEqual(ship.rect.center, (5, 5))

    def test_a_replaced_display_function_never_decides_the_screen(self):
        references = self.engine.references()
        ship = Ship()
        reference = references.capture(ship)
        original = pygame.display.get_surface
        pygame.display.get_surface = lambda: pygame.Surface((2, 2))
        try:
            references.apply_pose(reference, 0, 0, 0, 1)
        finally:
            pygame.display.get_surface = original
        self.assertEqual(ship.rect.center, (160, 120))

    def test_claims_are_limited_and_released_by_reference(self):
        engine = native_module.PygameNativeEngine(pygame, coordinate_limit=1000, binding_limit=1)
        references = engine.references()
        first, second = Ship(), Ship()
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

        class Probe(Ship):
            def __init__(self, *args, **kwargs):
                seen.append(engine.is_constructing(sys._getframe()))
                super().__init__(*args, **kwargs)

        Probe()
        self.assertEqual(seen, [True])
        self.assertFalse(engine.is_constructing(sys._getframe()))

    def test_the_lock_is_installed_once(self):
        with self.assertRaises(RuntimeError):
            ENGINE.install(lambda obj: 'free')
        fresh = native_module.PygameNativeEngine(pygame, coordinate_limit=1000, binding_limit=1)
        with self.assertRaises(RuntimeError):
            fresh.install(lambda obj: 'free')  # Sprite already carries an execution's lock


class Controller(Case):
    def test_captured_but_unbound_sprites_still_move_locally(self):
        owner = self.controller()
        ship = Ship()
        owner.token_for(ship)
        self.assertEqual(self.worker.commands[-1]['op'], 'capture')
        self.assertEqual(json.loads(self.worker.commands[-1]['source']), {'spriteId': id(ship)})
        ship.rect.x += 5
        ship.rect = ship.rect.move(1, 0)
        self.assertEqual(owner.motion_state(ship), 'free')

    def test_binding_writes_the_confirmed_pose_and_locks_local_motion(self):
        owner, ship, _ = self.bound()
        self.assertEqual(ship.rect.center, (224, 88))
        self.assertEqual(owner.motion_state(ship), 'bound')
        moves = (lambda: setattr(ship.rect, 'x', 1), lambda: setattr(ship.rect, 'center', (1, 1)),
                 lambda: setattr(ship.rect, 'left', 1), lambda: setattr(ship.rect, 'size', (3, 3)),
                 lambda: ship.rect.move_ip(5, 0), lambda: ship.rect.inflate_ip(2, 2),
                 lambda: ship.rect.update(0, 0, 1, 1), lambda: ship.rect.clamp_ip(self.screen.get_rect()),
                 lambda: ship.rect.union_ip(pygame.Rect(0, 0, 1, 1)),
                 lambda: ship.rect.__setitem__(0, 1))
        for move in moves:
            with self.assertRaisesRegex(RuntimeError, 'participa da partida'):
                move()
        self.assertEqual(ship.rect.center, (224, 88))
        # Copies of the locked rect are plain data: the child may compute with them.
        copy = ship.rect.copy()
        copy.x += 30
        moved = ship.rect.move(10, 0)
        moved.x += 1
        self.assertEqual(ship.rect.center, (224, 88))
        # Drawing still happens in the child's own pixels, at the confirmed pose.
        group = pygame.sprite.Group(ship)
        ship.image.fill((200, 10, 10))
        self.screen.fill((0, 0, 0))
        group.draw(self.screen)
        self.assertEqual(self.screen.get_at((224, 88))[:3], (200, 10, 10))
        self.assertEqual(self.screen.get_at((5, 5))[:3], (0, 0, 0))

    def test_confirmed_pose_wins_over_local_motion(self):
        owner, ship, token = self.bound()
        # Around the didactic lock: the C base method itself moves the rect.
        pygame.Rect.move_ip(ship.rect, 50, 7)
        self.assertEqual(ship.rect.center, (274, 95))
        owner.synchronize()
        self.assertEqual(ship.rect.center, (224, 88))
        # A new rect (a new costume of another size) keeps the confirmed center at once.
        ship.rect = pygame.Rect(0, 0, 10, 30)
        self.assertEqual((ship.rect.center, ship.rect.size), ((224, 88), (10, 30)))
        with self.assertRaisesRegex(RuntimeError, 'participa da partida'):
            ship.rect.x = 3
        # Even an assignment around the Sprite's setattr is locked again at the next sync.
        object.__setattr__(ship, 'rect', pygame.Rect(0, 0, 8, 8))
        self.worker.bind(token, x=0, y=0)
        owner.synchronize()
        self.assertEqual((ship.rect.center, ship.rect.size), ((160, 120), (8, 8)))
        with self.assertRaisesRegex(RuntimeError, 'participa da partida'):
            ship.rect.y += 1
        with self.assertRaises(TypeError):
            ship.rect = (0, 0, 4, 4)

    def test_forged_status_and_replies_are_refused(self):
        owner = self.controller()
        ship = Ship()
        token = owner.token_for(ship)
        for item in ({'token': token, 'status': 'bound'},
                     {'token': 'outro', 'status': 'captured'},
                     {'token': token, 'status': 'bound', 'entityId': 0, 'generation': 1,
                      'definitionId': 'nave', 'x': 0, 'y': 0, 'qz': 0, 'qw': 1},
                     {'token': token, 'status': 'bound', 'entityId': 1, 'generation': 1,
                      'definitionId': 'nave', 'x': 0, 'y': 0, 'qz': 0, 'qw': 1, 'extra': 1},
                     {'token': '../x', 'status': 'captured'}):
            self.worker.bindings = {'x': item}
            with self.assertRaises(ValueError):
                owner.synchronize()
        self.assertEqual(ship.rect.center, (10, 10))
        self.worker.status = lambda: json.dumps({'version': 2, 'live': True, 'bindings': []})
        owner._status = self.worker.status
        with self.assertRaises(ValueError):
            owner.synchronize()
        self.worker.status = lambda: json.dumps({'version': 1, 'live': 'sim', 'bindings': []})
        owner._status = self.worker.status
        with self.assertRaises(ValueError):
            owner.synchronize()
        worker = Worker()
        owner._status, owner._request = worker.status, worker.request
        worker.bindings = {token: {'token': token, 'status': 'captured'}}
        owner.synchronize()
        owner._request = lambda raw: Deferred(lambda: json.dumps({'ok': True, 'token': '!!'}))
        with self.assertRaises(ValueError):
            owner.token_for(Ship())

    def test_old_generation_is_refused_and_revocation_is_terminal(self):
        owner, ship, token = self.bound()
        self.worker.bind(token, generation=2)
        with self.assertRaises(ValueError):
            owner.synchronize()
        self.worker.bindings[token] = {'token': token, 'status': 'revoked'}
        owner.synchronize()
        self.assertEqual(owner.motion_state(ship), 'retired')
        with self.assertRaisesRegex(RuntimeError, CLOSED):
            ship.rect.x = 1
        with self.assertRaisesRegex(RuntimeError, CLOSED):
            ship.rect = pygame.Rect(0, 0, 1, 1)
        owner.revoke()
        with self.assertRaisesRegex(RuntimeError, CLOSED):
            ship.rect.move_ip(1, 1)
        with self.assertRaisesRegex(RuntimeError, CLOSED):
            owner.synchronize()
        with self.assertRaisesRegex(RuntimeError, CLOSED):
            owner.token_for(Ship())
        # The retired Sprite stays where the match left it, drawn by the game.
        self.assertEqual(ship.rect.center, (224, 88))

    def test_unavailable_owner_refuses_new_references(self):
        owner = self.controller()
        self.worker.live = False
        self.assertFalse(owner.ready())
        with self.assertRaises(RuntimeError):
            owner.token_for(Ship())

    def test_collected_unbound_captures_are_released(self):
        owner = self.controller()
        token = owner.token_for(Ship())
        gc.collect()
        owner.checkpoint()
        self.assertEqual(self.worker.commands[-1], {'op': 'release', 'token': token})

    def test_closed_message_must_be_a_short_text(self):
        for message in (None, '', 'x' * 201):
            with self.assertRaises(TypeError):
                controller_module.PgzeroNativeController(
                    self.engine, request=self.worker.request, status=self.worker.status,
                    wait=wait, limits=dict(LIMITS), closed_message=message)


if __name__ == '__main__':
    unittest.main()
