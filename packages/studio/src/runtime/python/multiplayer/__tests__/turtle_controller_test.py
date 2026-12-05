"""Real CPython/Turtle controller; native Worker acknowledgements are explicit FFI doubles.

This does not prove the browser bootstrap, room authority or an installed Pyodide runtime.
"""
import gc
import importlib.util
import json
from pathlib import Path
import runpy
import sys
import unittest

HERE = Path(__file__).resolve().parent
fixture = runpy.run_path(str(HERE / 'turtle_native_test.py'), run_name='_native_controller_fixture')
ROOT = fixture['ROOT']
module_spec = importlib.util.spec_from_file_location('_native_controller', HERE.parent / 'turtle_controller.py')
controller_module = importlib.util.module_from_spec(module_spec)
module_spec.loader.exec_module(controller_module)
LIMITS = {'models': 128, 'parts': 128, 'points': 4096, 'chars': 262144, 'coordinate': 100000}


class Deferred:
    def __init__(self, action):
        self.action = action


class Worker:
    def __init__(self):
        self.live = True
        self.commands = []
        self.bindings = {}
        self.before_capture = None

    def status(self):
        return json.dumps({'version': 1, 'live': self.live, 'bindings': list(self.bindings.values())})

    def request(self, raw):
        def perform():
            command = json.loads(raw)
            self.commands.append(command)
            if command['op'] == 'capture':
                if self.before_capture is not None:
                    self.before_capture(command)
                token = 'native_' + str(len(self.commands))
                self.bindings[token] = {'token': token, 'status': 'captured'}
                return json.dumps({'ok': True, 'token': token})
            if command['op'] == 'release':
                del self.bindings[command['token']]
                return json.dumps({'ok': True, 'token': None})
            if command['op'] == 'refresh':
                return json.dumps({'ok': True, 'token': None})
            raise AssertionError('Unexpected native operation')
        return Deferred(perform)

    def bind(self, token, *, entity=1, generation=1, x=40, y=-60, qz=0, qw=1):
        self.bindings[token] = {'token': token, 'status': 'bound', 'entityId': entity,
                                'generation': generation, 'definitionId': 'hero',
                                'x': x, 'y': y, 'qz': qz, 'qw': qw}


def wait(value):
    if type(value) is not Deferred:
        raise TypeError('Expected the explicit native FFI double')
    return value.action()


class ControllerTest(unittest.TestCase):
    def setUp(self):
        self.fixture = fixture['NativeTurtleTest']()
        self.fixture.setUp()
        self.turtle = self.fixture.turtle
        self.worker = Worker()
        self.engine = fixture['native'].TurtleNativeEngine(self.turtle, coordinate_limit=100000, binding_limit=128)
        self.controller = controller_module.TurtleNativeController(self.engine,
                    request=self.worker.request, status=self.worker.status, wait=wait, limits=LIMITS)
        fixture['native_motion_guard'].__globals__['current_native'] = self.controller

    def tearDown(self):
        self.controller.revoke()
        self.fixture.tearDown()

    def test_readiness_comes_from_actual_worker_and_real_screen_lifetime(self):
        self.assertTrue(self.controller.ready())
        self.worker.live = False
        self.assertFalse(self.controller.ready())
        self.worker.live = True
        self.fixture.screen.bye()
        self.assertFalse(self.controller.ready())

    def test_engine_can_be_captured_before_any_screen_without_creating_one(self):
        spec = importlib.util.spec_from_file_location('_native_controller_late', ROOT / 'turtle/turtle.py')
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        engine = fixture['native'].TurtleNativeEngine(module, coordinate_limit=100000, binding_limit=128)
        controller = controller_module.TurtleNativeController(engine,
                    request=self.worker.request, status=self.worker.status, wait=wait, limits=LIMITS)
        try:
            self.assertIsNone(module.Turtle._screen)
            self.assertTrue(controller.ready())
            self.assertTrue(controller.can_dispatch())
            self.assertIsNone(module.Turtle._screen)
        finally:
            controller.revoke()

    def test_capture_flushes_actual_source_even_tracer_zero_but_does_not_claim(self):
        pen = self.turtle.Turtle()
        def published(command):
            model = json.loads(command['source'])
            self.assertEqual(model['actorId'], id(pen))
            operations = [operation for request in fixture['requests'] for operation in request['operations']]
            self.assertTrue(any(operation['op'] == 'actor' and operation['id'] == id(pen) for operation in operations))
        self.worker.before_capture = published
        token = self.controller.token_for(pen)
        self.assertTrue(token.startswith('native_'))
        pen.forward(1)
        self.assertEqual(pen.position(), (1, 0))
        self.assertEqual(self.controller.token_for(pen), token)
        self.assertEqual([command['op'] for command in self.worker.commands], ['capture'])

    def test_only_acknowledged_binding_claims_and_applies_real_pose_without_drawing(self):
        pen = self.turtle.Turtle()
        token = self.controller.token_for(pen)
        self.worker.bind(token)
        before = len(fixture['requests'])
        self.assertIsNone(self.controller.synchronize())
        self.assertEqual(len(fixture['requests']), before)
        self.assertEqual(pen.position(), (40, -60))
        self.assertEqual(pen.heading(), 0)
        with self.assertRaisesRegex(RuntimeError, 'Use uma ação'):
            pen.forward(10)
        self.worker.bind(token, x=80, y=100, qz=1, qw=0)
        self.controller.synchronize()
        self.assertEqual(pen.position(), (80, 100))
        self.assertEqual(pen.heading(), 180)

    def test_four_real_turtles_keep_independent_objects_tokens_and_confirmed_poses(self):
        pens = [self.turtle.Turtle() for _ in range(4)]
        tokens = [self.controller.token_for(pen) for pen in pens]
        self.assertEqual(len(set(tokens)), 4)
        for index, token in enumerate(tokens):
            self.worker.bind(token, entity=index + 1, x=index * 20, y=-index * 40)
        self.controller.synchronize()
        self.assertEqual([pen.position() for pen in pens], [(0, 0), (20, -40), (40, -80), (60, -120)])
        pens[2].color('red')
        self.controller.checkpoint()
        refresh = [command for command in self.worker.commands if command['op'] == 'refresh']
        self.assertEqual(len(refresh), 1)
        self.assertEqual(refresh[0]['token'], tokens[2])
        for pen in pens:
            with self.assertRaises(RuntimeError):
                pen.forward(1)

    def test_a_new_costume_refreshes_actual_items_without_losing_claim_or_pose_reference(self):
        pen = self.turtle.Turtle()
        token = self.controller.token_for(pen)
        self.worker.bind(token)
        self.controller.synchronize()
        pen.shape('square')
        pen.color('red')
        self.controller.checkpoint()
        self.assertEqual([command['op'] for command in self.worker.commands], ['capture', 'refresh'])
        self.assertEqual(self.worker.commands[-1]['token'], token)
        self.assertNotEqual(self.worker.commands[0]['source'], self.worker.commands[-1]['source'])
        self.worker.bind(token, x=120, y=140)
        self.controller.synchronize()
        self.assertEqual(pen.position(), (120, 140))
        with self.assertRaises(RuntimeError):
            pen.goto(0, 0)
        self.assertEqual(self.controller.token_for(pen), token)

    def test_pose_changes_do_not_resend_unchanged_source_geometry(self):
        pen = self.turtle.Turtle()
        token = self.controller.token_for(pen)
        self.worker.bind(token)
        self.controller.synchronize()
        for index in range(10):
            self.worker.bind(token, x=index * 2, y=-index * 2)
            self.controller.checkpoint()
        self.assertEqual([command['op'] for command in self.worker.commands], ['capture'])

    def test_constructor_and_nested_graphics_scopes_defer_callbacks_but_normal_main_loop_can_dispatch(self):
        controller = self.controller
        observed = []
        class Pen(self.turtle.Turtle):
            def __init__(self):
                super().__init__()
                observed.append(controller.can_dispatch())
        pen = Pen()
        self.assertEqual(observed, [False])
        self.assertTrue(controller.can_dispatch())
        self.fixture.screen._activity_update_depth += 1
        try:
            self.assertFalse(controller.can_dispatch())
        finally:
            self.fixture.screen._activity_update_depth -= 1
        for _ in range(3):
            pen.forward(1)
            self.assertTrue(controller.can_dispatch())

    def test_constructor_alias_and_varargs_still_defer_even_when_code_name_is_not_init(self):
        controller, turtle = self.controller, self.turtle
        observed = []
        def build(*arguments):
            turtle.Turtle.__init__(arguments[0])
            observed.append(controller.can_dispatch())
        class Pen(turtle.Turtle):
            __init__ = build
        pen = Pen()
        self.assertEqual(observed, [False])
        self.assertTrue(controller.can_dispatch())
        self.assertTrue(controller.token_for(pen).startswith('native_'))

    def test_synchronization_is_pure_even_during_a_guarded_native_operation(self):
        pen = self.turtle.Turtle()
        token = self.controller.token_for(pen)
        self.worker.bind(token)
        self.controller._busy = True
        try:
            before = len(self.worker.commands), len(fixture['requests'])
            self.controller.synchronize()
            self.assertEqual((len(self.worker.commands), len(fixture['requests'])), before)
            self.assertFalse(self.controller.can_dispatch())
            self.assertEqual(pen.position(), (40, -60))
        finally:
            self.controller._busy = False

    def test_retired_token_cannot_rebind_or_restore_local_movement(self):
        pen = self.turtle.Turtle()
        token = self.controller.token_for(pen)
        self.worker.bind(token)
        self.controller.synchronize()
        self.worker.bindings[token] = {'token': token, 'status': 'revoked'}
        self.controller.synchronize()
        with self.assertRaises(RuntimeError):
            pen.forward(1)
        with self.assertRaises(ValueError):
            self.controller.token_for(pen)
        self.worker.bind(token, generation=2)
        with self.assertRaises(ValueError):
            self.controller.synchronize()

    def test_native_resolution_does_not_execute_author_screen_or_dict_getters(self):
        armed = False
        class Pen(self.turtle.Turtle):
            def __getattribute__(self, name):
                if armed and name in ('screen', '__dict__'):
                    raise AssertionError('author getter executed')
                return super().__getattribute__(name)
        pen = Pen()
        armed = True
        try:
            self.assertTrue(self.controller.token_for(pen).startswith('native_'))
        finally:
            armed = False

    def test_foreign_objects_and_forged_status_fail_before_any_pose_or_callback(self):
        for obj in ({'actorId': 123}, object(), None):
            with self.assertRaises(ValueError):
                self.controller.token_for(obj)
        pen = self.turtle.Turtle()
        token = self.controller.token_for(pen)
        self.worker.bindings[token] = {'token': token, 'status': 'bound'}
        with self.assertRaises(ValueError):
            self.controller.synchronize()
        self.assertEqual(pen.position(), (0, 0))

    def test_unclaimed_object_gone_after_screen_clear_releases_only_its_native_capture(self):
        pen = self.turtle.Turtle()
        token = self.controller.token_for(pen)
        self.fixture.screen.clear()
        del pen
        gc.collect()
        self.controller.checkpoint()
        self.assertEqual([command['op'] for command in self.worker.commands], ['capture', 'release'])
        self.assertNotIn(token, self.worker.bindings)
        self.assertTrue(self.controller.token_for(self.turtle.Turtle()).startswith('native_'))

    def test_revoke_is_terminal_and_does_not_issue_renderer_or_game_commands(self):
        pen = self.turtle.Turtle()
        self.controller.token_for(pen)
        before = len(self.worker.commands), len(fixture['requests'])
        self.controller.revoke()
        self.controller.revoke()
        self.assertFalse(self.controller.ready())
        self.assertFalse(self.controller.can_dispatch())
        with self.assertRaises(RuntimeError):
            self.controller.synchronize()
        self.assertEqual((len(self.worker.commands), len(fixture['requests'])), before)
        with self.assertRaises(RuntimeError):
            self.controller.token_for(pen)


if __name__ == '__main__':
    unittest.main()
