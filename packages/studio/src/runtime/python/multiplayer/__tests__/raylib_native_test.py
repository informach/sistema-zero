"""Real CPython/Studio Raylib structs (pyray) references and controller; Worker replies are doubles.

This does not prove the browser bootstrap, room authority or an installed Pyodide runtime. The
Studio's Raylib is pure Python (`raylib/py`), so any CPython 3.14.2 runs it:

    python -I -B -X utf8 packages/studio/src/runtime/python/multiplayer/__tests__/raylib_native_test.py
"""
import importlib.util
import json
from pathlib import Path
import sys
import unittest

HERE = Path(__file__).resolve().parent
RAYLIB = HERE.parents[1] / 'raylib' / 'py'
LIMITS = {'models': 128, 'chars': 64, 'coordinate': 100000}
LOCKED = 'Este personagem participa da partida. Use uma ação do Multiplayer para movê-lo.'
CLOSED = 'Este personagem não está mais disponível nesta partida.'

sys.path.insert(0, str(RAYLIB))
from _szraylib import _rt, _structs  # noqa: E402


def _load(name, filename):
    spec = importlib.util.spec_from_file_location(name, HERE.parent / filename)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


native_module = _load('_raylib_native_under_test', 'raylib_native.py')
controller_module = _load('_raylib_controller_under_test', 'pgzero_controller.py')


class Deferred:
    def __init__(self, action):
        self.action = action


def wait(deferred):
    return deferred.action()


class Worker:
    def __init__(self):
        self.live = True
        self.version = 1
        self.commands = []
        self.bindings = {}

    def status(self):
        return json.dumps({'version': self.version, 'live': self.live,
                           'bindings': list(self.bindings.values())})

    def request(self, raw):
        def perform():
            command = json.loads(raw)
            self.commands.append(command)
            if command['op'] == 'capture':
                token = 'raylib_' + str(len(self.commands))
                self.bindings[token] = {'token': token, 'status': 'captured'}
                return json.dumps({'ok': True, 'token': token})
            if command['op'] == 'release':
                del self.bindings[command['token']]
                return json.dumps({'ok': True, 'token': None})
            if command['op'] == 'refresh':
                return json.dumps({'ok': True, 'token': None})
            raise AssertionError('Unexpected native operation')
        return Deferred(perform)

    def bind2d(self, token, *, entity=1, generation=1, x=64, y=-32, qz=0, qw=1):
        self.bindings[token] = {'token': token, 'status': 'bound', 'entityId': entity,
                                'generation': generation, 'definitionId': 'nave',
                                'x': x, 'y': y, 'qz': qz, 'qw': qw}

    def bind3d(self, token, *, entity=1, generation=1, x=1.5, y=0.5, z=-2.25,
               qx=0, qy=0, qz=0, qw=1):
        self.bindings[token] = {'token': token, 'status': 'bound', 'entityId': entity,
                                'generation': generation, 'definitionId': 'nave',
                                'x': x, 'y': y, 'z': z, 'qx': qx, 'qy': qy, 'qz': qz, 'qw': qw}


def engine(mode):
    _rt.mode = mode
    return native_module.RaylibNativeEngine(_rt, _structs, mode,
                                            coordinate_limit=LIMITS['coordinate'],
                                            binding_limit=LIMITS['models'])


# The engines patch the pyray structs once per process (once per execution in the browser): the
# 2D lock guards Vector2/Rectangle, the 3D lock Vector3, each with its own controller.
STATES = {}


def motion_state(obj):
    controller = STATES.get(type(obj).__name__)
    return 'free' if controller is None else controller.motion_state(obj)


ENGINE_2D = engine('2d')
ENGINE_2D.install(motion_state)
ENGINE_3D = engine('3d')
ENGINE_3D.install(motion_state)


def open_window(width=320, height=240):
    window = _rt.window
    window.open, window.width, window.height = True, width, height


class Base(unittest.TestCase):
    mode = '2d'

    def setUp(self):
        open_window()
        self.worker = Worker()
        self.engine = ENGINE_2D if self.mode == '2d' else ENGINE_3D
        _rt.mode = self.mode
        self.controller = controller_module.PgzeroNativeController(
            self.engine, request=self.worker.request, status=self.worker.status, wait=wait,
            limits=LIMITS, closed_message=native_module.CLOSED_MESSAGE)
        kinds = ('Vector2', 'Rectangle') if self.mode == '2d' else ('Vector3',)
        for kind in kinds:
            STATES[kind] = self.controller

    def tearDown(self):
        STATES.clear()
        self.controller.revoke()

    def bind(self, obj, **pose):
        token = self.controller.token_for(obj)
        (self.worker.bind2d if self.mode == '2d' else self.worker.bind3d)(token, **pose)
        self.controller.synchronize()
        return token


class Refusals2d(Base):
    def test_only_vector2_and_rectangle_of_this_execution_are_characters(self):
        for value in (object(), (1, 2), {'x': 1, 'y': 2}, _structs.Vector3(1, 2, 3),
                      _structs.Color(1, 2, 3, 4), _structs.Camera2D()):
            with self.subTest(value=type(value).__name__):
                with self.assertRaisesRegex(ValueError, 'Vector2 ou um Rectangle'):
                    self.controller.token_for(value)

        class Outro(_structs.Vector2):
            __slots__ = ()
        with self.assertRaisesRegex(ValueError, 'Vector2 ou um Rectangle'):
            self.controller.token_for(Outro(1, 2))
        self.assertEqual(self.worker.commands, [])

    def test_forged_status_old_generation_and_bad_pose_are_refused(self):
        pos = _structs.Vector2(10, 20)
        token = self.bind(pos)
        # A 3D pose for a 2D binding: extra keys.
        self.worker.bind3d(token)
        with self.assertRaisesRegex(ValueError, 'não confere'):
            self.controller.synchronize()
        # Another generation of the same token is not this binding anymore.
        self.worker.bind2d(token, generation=2)
        with self.assertRaisesRegex(ValueError, CLOSED):
            self.controller.synchronize()

    def test_invalid_pose_values_never_reach_the_struct(self):
        pos = _structs.Vector2(10, 20)
        token = self.controller.token_for(pos)
        for bad in ({'x': float('nan')}, {'x': 10 ** 400}, {'qz': 0.5, 'qw': 0.5},
                    {'x': True}, {'y': '3'}):
            with self.subTest(bad=bad):
                self.worker.bind2d(token, **bad)
                with self.assertRaises(ValueError):
                    self.controller.synchronize()
                self.assertEqual((pos.x, pos.y), (10.0, 20.0))

    def test_a_foreign_token_and_a_wrong_status_version_are_refused(self):
        self.worker.bindings['raylib_99'] = {'token': 'raylib_99', 'status': 'captured'}
        with self.assertRaisesRegex(ValueError, 'não confere'):
            self.controller.synchronize()
        self.worker.bindings.clear()
        self.worker.version = 2
        with self.assertRaisesRegex(ValueError, 'não confere'):
            self.controller.synchronize()

    def test_no_window_means_no_pose(self):
        _rt.window.open = False
        pos = _structs.Vector2(10, 20)
        token = self.controller.token_for(pos)
        self.worker.bind2d(token)
        with self.assertRaisesRegex(ValueError, 'init_window'):
            self.controller.synchronize()


class Binding2d(Base):
    def test_vector2_takes_the_confirmed_pose_from_the_window_center(self):
        pos = _structs.Vector2(10, 20)
        pos.x += 1  # free before the binding
        self.assertEqual(pos.x, 11.0)
        self.bind(pos)
        self.assertEqual((pos.x, pos.y), (160 + 64, 120 - 32))
        model = json.loads(self.worker.commands[0]['source'])
        self.assertEqual(model, {'objectId': id(pos)})
        self.assertLessEqual(len(self.worker.commands[0]['source']), LIMITS['chars'])

    def test_rectangle_keeps_its_size_with_the_center_at_the_confirmed_pose(self):
        rect = _structs.Rectangle(0, 0, 40, 20)
        self.bind(rect, x=0.1, y=0)
        self.assertEqual((rect.width, rect.height), (40.0, 20.0))
        self.assertEqual(rect.x, _structs.f32(160 + 0.1 - 20))
        self.assertEqual(rect.y, 120 - 10)

    def test_local_motion_of_a_bound_struct_is_refused_and_the_confirmed_pose_wins(self):
        pos = _structs.Vector2(10, 20)
        self.bind(pos)
        with self.assertRaisesRegex(RuntimeError, LOCKED):
            pos.x += 5
        with self.assertRaisesRegex(RuntimeError, LOCKED):
            pos._assign((1, 2))
        self.assertEqual((pos.x, pos.y), (224.0, 88.0))
        # A copy is plain data.
        copy = _structs.Vector2(pos.x, pos.y)
        copy.x += 5
        self.assertEqual(copy.x, 229.0)
        # A new confirmed pose arrives at the next safe point.
        self.worker.bind2d(self.controller._objects[id(pos)].token, x=-10, y=10)
        self.controller.checkpoint()
        self.assertEqual((pos.x, pos.y), (150.0, 130.0))

    def test_a_bound_camera_target_view_refuses_assignment_into_it(self):
        camera = _structs.Camera2D()
        target = camera.target
        self.bind(target)
        with self.assertRaisesRegex(RuntimeError, LOCKED):
            camera.target = _structs.Vector2(1, 1)
        self.assertEqual((camera.target.x, camera.target.y), (224.0, 88.0))

    def test_revocation_is_terminal_for_bound_structs_and_forgets_unbound_ones(self):
        bound, loose = _structs.Vector2(1, 1), _structs.Vector2(2, 2)
        self.bind(bound)
        self.controller.token_for(loose)
        self.controller.revoke()
        with self.assertRaisesRegex(RuntimeError, CLOSED):
            bound.x = 3
        loose.x = 3
        self.assertEqual(loose.x, 3.0)
        with self.assertRaisesRegex(RuntimeError, CLOSED):
            self.controller.token_for(bound)

    def test_after_close_window_the_struct_stays_where_the_match_left_it(self):
        pos = _structs.Vector2(10, 20)
        token = self.bind(pos)
        _rt.window.open, _rt.window.closed = False, True
        try:
            self.worker.bind2d(token, x=-100, y=100)
            self.controller.synchronize()
        finally:
            _rt.window.closed = False
        self.assertEqual((pos.x, pos.y), (224.0, 88.0))

    def test_a_struct_cannot_receive_a_second_binding(self):
        pos = _structs.Vector2(1, 1)
        token = self.bind(pos)
        self.assertEqual(self.controller.token_for(pos), token)
        self.assertEqual([command['op'] for command in self.worker.commands], ['capture'])


class Refusals3d(Base):
    mode = '3d'

    def test_only_vector3_of_this_execution_is_a_character(self):
        for value in (_structs.Vector2(1, 2), _structs.Rectangle(1, 2, 3, 4),
                      _structs.Camera3D(), (1, 2, 3)):
            with self.subTest(value=type(value).__name__):
                with self.assertRaisesRegex(ValueError, 'Vector3'):
                    self.controller.token_for(value)

    def test_a_2d_pose_and_a_bad_quaternion_are_refused(self):
        pos = _structs.Vector3(1, 2, 3)
        token = self.controller.token_for(pos)
        self.worker.bind2d(token)
        with self.assertRaisesRegex(ValueError, 'não confere'):
            self.controller.synchronize()
        self.worker.bind3d(token, qx=1, qw=1)
        with self.assertRaisesRegex(ValueError, 'não confere'):
            self.controller.synchronize()
        self.assertEqual((pos.x, pos.y, pos.z), (1.0, 2.0, 3.0))


class Binding3d(Base):
    mode = '3d'

    def test_vector3_takes_the_confirmed_world_pose(self):
        pos = _structs.Vector3(0, 0, 0)
        self.bind(pos, x=0.1, y=2, z=-3, qy=0.7071067811865476, qw=0.7071067811865476)
        self.assertEqual((pos.x, pos.y, pos.z), (_structs.f32(0.1), 2.0, -3.0))
        with self.assertRaisesRegex(RuntimeError, LOCKED):
            pos.z -= 1
        # Without a window the world pose still applies (3D needs no screen center).
        _rt.window.open = False
        self.worker.bind3d(self.controller._objects[id(pos)].token, x=4, y=5, z=6)
        self.controller.synchronize()
        self.assertEqual((pos.x, pos.y, pos.z), (4.0, 5.0, 6.0))

    def test_the_2d_lock_never_guards_a_3d_struct(self):
        pos = _structs.Vector3(0, 0, 0)
        self.bind(pos)
        free = _structs.Vector2(0, 0)
        free.x = 1
        self.assertEqual(free.x, 1.0)


class Engine(unittest.TestCase):
    def test_the_engine_refuses_another_mode_and_a_second_lock(self):
        _rt.mode = '2d'
        with self.assertRaises(TypeError):
            native_module.RaylibNativeEngine(_rt, _structs, '3d', coordinate_limit=1,
                                             binding_limit=1)
        with self.assertRaisesRegex(RuntimeError, 'não pode ser preparado'):
            engine('2d').install(motion_state)
        with self.assertRaisesRegex(RuntimeError, 'não pode ser substituída'):
            ENGINE_2D.install(motion_state)

    def test_the_controller_refuses_an_engine_with_forged_pose_fields(self):
        class Forged:
            pose_fields = ('x', 'token', 'qz', 'qw')
            is_constructing = staticmethod(lambda frame: False)

            def references(self):
                return None
        with self.assertRaises(TypeError):
            controller_module.PgzeroNativeController(
                Forged(), request=Worker().request, status=Worker().status, wait=wait,
                limits=LIMITS)


if __name__ == '__main__':
    unittest.main()
