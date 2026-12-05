"""Real bundled Turtle/CPython identity and pose proof. Graphics exchange is a recording double."""
import gc
import importlib.util
import json
import math
from pathlib import Path
import sys
import types
import unittest
import weakref

ROOT = Path(__file__).resolve().parents[2]
DIRECTORY = ROOT / 'turtle'
package = types.ModuleType('_sz_turtle_runtime')
package.__path__ = [str(DIRECTORY)]
sys.modules[package.__name__] = package
from _sz_turtle_runtime import _sz_turtle_backend as backend

spec = importlib.util.spec_from_file_location('_native_references', ROOT / 'multiplayer/turtle_native.py')
native = importlib.util.module_from_spec(spec)
spec.loader.exec_module(native)
requests = []


def transport(raw):
    request = json.loads(raw)
    requests.append(request)
    query = request.get('query') or {}
    value = [800, 600] if query.get('type') == 'viewport' else None
    return json.dumps({'events': [], 'value': value})


current_native = None


def native_motion_guard(obj):
    if current_native is not None:
        current_native.guard_local_motion(obj)


backend.configure(transport, ROOT, native_motion_guard=native_motion_guard)


class NativeTurtleTest(unittest.TestCase):
    def setUp(self):
        global current_native
        spec = importlib.util.spec_from_file_location('_native_turtle', DIRECTORY / 'turtle.py')
        self.turtle = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.turtle)
        self.screen = self.turtle.Screen()
        self.screen.tracer(0)
        self.native = native.TurtleNativeReferences(self.turtle, self.screen, coordinate_limit=20000, binding_limit=128)
        current_native = self.native
        requests.clear()

    def tearDown(self):
        global current_native
        current_native = None
        self.native.revoke()
        if not self.screen._closed:
            self.screen.bye()

    def test_captures_actual_identity_items_pose_and_fresh_primitive_data(self):
        pen = self.turtle.Turtle()
        pen.goto(20, -15)
        pen.setheading(30)
        reference = self.native.capture(pen)
        description = self.native.describe(reference)
        self.assertEqual(description['actorId'], id(pen))
        self.assertEqual(description['items'], [pen.turtle._item])
        self.assertEqual(description['position'], [20, -15])
        self.assertAlmostEqual(description['direction'][0], math.cos(math.pi / 6))
        description['items'].clear()
        description['position'][0] = -999
        self.assertEqual(self.native.describe(reference)['position'], [20, -15])
        self.assertEqual(self.native.describe(reference)['items'], [pen.turtle._item])

    def test_applies_native_pose_without_drawing_animation_pen_or_undo_side_effect(self):
        pen = self.turtle.Turtle()
        pen.forward(15)
        reference = self.native.capture(pen)
        lines, undo = list(pen.currentLine), pen.undobufferentries()
        before = list(requests)
        self.native.apply_pose(reference, -40, 80, math.sqrt(0.5), math.sqrt(0.5))
        self.assertEqual(tuple(pen.position()), (-40, 80))
        self.assertAlmostEqual(pen.heading(), 90)
        self.assertEqual(pen.currentLine, lines)
        self.assertEqual(pen.undobufferentries(), undo)
        self.assertEqual(requests, before)
        self.native.apply_pose(reference, 10, 20, -math.sqrt(0.5), -math.sqrt(0.5))
        self.assertAlmostEqual(pen.heading(), 90)

    def test_rejects_lookalikes_without_reading_author_attributes(self):
        reads = []
        class Fake:
            def __getattribute__(self, name):
                reads.append(name)
                raise AssertionError('author getter ran')
        with self.assertRaises(ValueError):
            self.native.capture(Fake())
        self.assertEqual(reads, [])
        with self.assertRaises(ValueError):
            self.native.capture(object.__new__(self.turtle.Turtle))

    def test_real_subclass_does_not_run_author_getters_equality_or_dict_property(self):
        active, reads = False, []
        class ChildTurtle(self.turtle.Turtle):
            def __getattribute__(self, name):
                if active:
                    reads.append(name)
                    raise AssertionError('author getter ran')
                return super().__getattribute__(name)
            @property
            def __dict__(self):
                raise AssertionError('author dict property ran')
            def __eq__(self, other):
                raise AssertionError('author equality ran')
        pen = ChildTurtle()
        active = True
        reference = self.native.capture(pen)
        self.native.apply_pose(reference, 10, 20, 0, 1)
        self.assertEqual(self.native.describe(reference)['position'], [10, 20])
        self.assertEqual(reads, [])
        active = False

    def test_other_screen_other_registry_and_foreign_reference_are_refused(self):
        pen = self.turtle.Turtle()
        reference = self.native.capture(pen)
        other = native.TurtleNativeReferences(self.turtle, self.screen, coordinate_limit=20000, binding_limit=128)
        with self.assertRaises(ValueError):
            other.describe(reference)
        other_screen = self.turtle.TurtleScreen(None)
        other_pen = self.turtle.RawTurtle(other_screen)
        with self.assertRaises(ValueError):
            self.native.capture(other_pen)
        other_screen._close()

    def test_deleted_items_screen_clear_and_closed_screen_retire_references(self):
        pen = self.turtle.Turtle()
        reference = self.native.capture(pen)
        self.screen._delete(pen.turtle._item)
        with self.assertRaises(ValueError):
            self.native.describe(reference)
        self.screen.clear()
        fresh = self.turtle.Turtle()
        fresh_ref = self.native.capture(fresh)
        self.assertNotEqual(self.native.describe(fresh_ref)['actorId'], id(pen))
        with self.assertRaises(ValueError):
            self.native.apply_pose(reference, 0, 0, 0, 1)
        self.screen.bye()
        with self.assertRaises(ValueError):
            self.native.describe(fresh_ref)

    def test_compound_and_image_use_real_items_and_replacement_retires_old_handle(self):
        shape = self.turtle.Shape('compound')
        shape.addcomponent(((0, 0), (10, 0), (0, 10)), 'red')
        shape.addcomponent(((0, 0), (-10, 0), (0, -10)), 'blue')
        self.screen.register_shape('two', shape)
        pen = self.turtle.Turtle('two')
        old = self.native.capture(pen)
        self.assertEqual(self.native.describe(old)['items'], pen.turtle._item)
        self.assertEqual(len(pen.turtle._item), 2)
        pen.shape('blank')
        image = self.native.capture(pen)
        self.assertEqual(self.native.describe(image)['items'], [pen.turtle._item])
        with self.assertRaises(ValueError):
            self.native.describe(old)

    def test_pose_does_not_call_replaced_vector_constructor_or_author_methods(self):
        pen = self.turtle.Turtle()
        reference = self.native.capture(pen)
        vector = self.turtle.Vec2D
        original = {name: vector.__dict__.get(name) for name in
                    ('__new__', '__iter__', '__getitem__')}
        reads = []
        def trap(*args):
            reads.append('constructor')
            raise AssertionError('author constructor ran')
        vector.__new__ = staticmethod(trap)
        vector.__iter__ = trap
        vector.__getitem__ = trap
        try:
            self.native.apply_pose(reference, 11, 12, 0, 1)
            self.assertEqual(self.native.describe(reference)['position'], [11, 12])
            self.assertEqual(reads, [])
        finally:
            for name, value in original.items():
                if value is None:
                    delattr(vector, name)
                else:
                    setattr(vector, name, value)

    def test_reference_creation_does_not_call_replaced_stdlib_ref(self):
        pen = self.turtle.Turtle()
        original, reads = weakref.ref, []
        def trap(*args):
            reads.append('weakref')
            raise AssertionError('author replacement ran')
        weakref.ref = trap
        try:
            reference = self.native.capture(pen)
            self.assertEqual(self.native.describe(reference)['actorId'], id(pen))
            self.assertEqual(reads, [])
        finally:
            weakref.ref = original

    def test_confirmed_claim_blocks_all_public_local_motion_before_any_pen_or_pose_effect(self):
        pen = self.turtle.Turtle()
        pen.forward(30)
        reference = self.native.capture(pen)
        self.native.claim(reference)
        before = self.native.describe(reference)
        drawings, undo = list(pen.currentLine), pen.undobufferentries()
        speed, tracing = pen.speed(), self.screen.tracer()
        before_requests = list(requests)
        for name, args in [('forward', (20,)), ('backward', (20,)), ('goto', (10, 20)),
                           ('setx', (10,)), ('sety', (20,)), ('left', (90,)),
                           ('right', (90,)), ('setheading', (45,)), ('home', ()),
                           ('teleport', (10, 20)), ('reset', ()), ('undo', ()), ('circle', (30,))]:
            with self.subTest(name=name), self.assertRaisesRegex(RuntimeError, 'ação do Multiplayer'):
                getattr(pen, name)(*args)
            self.assertEqual(self.native.describe(reference), before)
            self.assertEqual(pen.currentLine, drawings)
            self.assertEqual(pen.undobufferentries(), undo)
            self.assertEqual(pen.speed(), speed)
            self.assertEqual(self.screen.tracer(), tracing)
        self.assertEqual(requests, before_requests)
        # Kernel pose application bypasses public movement, without running any child command.
        self.native.apply_pose(reference, 50, 60, 0, 1)
        self.assertEqual(tuple(pen.position()), (50, 60))
        self.native.release(reference)
        pen.forward(10)
        self.assertEqual(tuple(pen.position()), (60, 60))

    def test_claim_is_bounded_owned_idempotent_and_release_survives_appearance_change(self):
        pen, other = self.turtle.Turtle(), self.turtle.Turtle()
        limited = native.TurtleNativeReferences(self.turtle, self.screen,
                                                coordinate_limit=20000, binding_limit=1)
        reference, another = limited.capture(pen), limited.capture(other)
        limited.claim(reference)
        limited.claim(reference)
        with self.assertRaises(ValueError):
            limited.claim(another)
        with self.assertRaises(ValueError):
            limited.claim(limited.capture(pen))
        pen.shape('blank')
        limited.release(reference)
        limited.claim(another)
        limited.revoke()
        limited.guard_local_motion(other)
        with self.assertRaises(ValueError):
            limited.claim(another)

    def test_costume_change_retires_visual_capture_but_keeps_the_same_claimed_actor_pose(self):
        pen = self.turtle.Turtle()
        reference = self.native.capture(pen)
        self.native.claim(reference)
        pen.shape('blank')
        with self.assertRaises(ValueError):
            self.native.describe(reference)
        self.native.apply_pose(reference, 80, 90, 0, 1)
        self.assertEqual(tuple(pen.position()), (80, 90))
        with self.assertRaisesRegex(RuntimeError, 'ação do Multiplayer'):
            pen.forward(10)
        self.native.release(reference)
        pen.forward(10)
        self.assertEqual(tuple(pen.position()), (90, 90))

    def test_invalid_pose_is_atomic_and_has_no_transport_side_effect(self):
        pen = self.turtle.Turtle()
        reference = self.native.capture(pen)
        original = self.native.describe(reference)
        before = list(requests)
        for pose in [(float('nan'), 0, 0, 1), (0, float('inf'), 0, 1),
                     (0, 0, 0, 0), (0, 0, 1, 1), (20001, 0, 0, 1),
                     (True, 0, 0, 1), (10 ** 1000, 0, 0, 1), (0, 0, 10 ** 1000, 1)]:
            with self.subTest(pose=str(pose)[:100]), self.assertRaises(ValueError):
                self.native.apply_pose(reference, *pose)
            self.assertEqual(self.native.describe(reference), original)
        self.assertEqual(requests, before)

    def test_weak_identity_cannot_resurrect_detached_object_and_revoke_is_final(self):
        pen = self.turtle.Turtle()
        reference = self.native.capture(pen)
        self.screen._turtles.remove(pen)
        del pen
        gc.collect()
        self.assertIsNone(reference.object())
        with self.assertRaises(ValueError):
            self.native.describe(reference)
        self.native.revoke()
        self.native.revoke()
        with self.assertRaises(ValueError):
            self.native.capture(self.turtle.Turtle())


if __name__ == '__main__':
    unittest.main()
