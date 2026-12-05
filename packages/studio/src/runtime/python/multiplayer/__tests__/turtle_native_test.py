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

    def test_engine_definition_is_captured_before_a_real_screen_exists(self):
        spec = importlib.util.spec_from_file_location('_native_late_turtle', DIRECTORY / 'turtle.py')
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        self.assertIsNone(module.Turtle._screen)
        prepared = native.TurtleNativeEngine(module, coordinate_limit=20000, binding_limit=128)
        self.assertIsNone(module.Turtle._screen)
        screen = module.Screen()
        registry = None
        try:
            screen.tracer(0)
            pen = module.Turtle()
            # These names are mutable Python bindings. A later author write cannot swap the
            # engine classes or pure helpers used by the already-prepared execution owner.
            class Fake:
                pass
            def forbidden(*args, **kwargs):
                raise AssertionError('late learner helper must not be called')
            module.RawTurtle = module.TurtleScreen = module.Vec2D = Fake
            module.Shape = module.BrowserImage = Fake
            module._native_shape_polygon = module._native_shape_pose = module._native_shape_color = forbidden
            registry = prepared.references(screen)
            reference = registry.capture(pen)
            registry.claim(reference)
            registry.apply_pose(reference, 20, 30, 0, 1)
            self.assertEqual(tuple(pen.position()), (20, 30))
            self.assertEqual(registry.describe(reference)['actorId'], id(pen))
            model = registry.appearance(reference, point_limit=4096, part_limit=128)
            self.assertEqual(model['actorId'], id(pen))
            self.assertTrue(model['parts'])
        finally:
            if registry is not None:
                registry.revoke()
            screen.bye()

    def test_prepared_definition_does_not_share_claims_or_revocation_between_registries(self):
        prepared = native.TurtleNativeEngine(self.turtle, coordinate_limit=20000, binding_limit=128)
        first = prepared.references(self.screen)
        second = prepared.references(self.screen)
        try:
            pen = self.turtle.Turtle()
            a, b = first.capture(pen), second.capture(pen)
            first.claim(a)
            first.revoke()
            second.apply_pose(b, 10, 15, 0, 1)
            self.assertEqual(tuple(pen.position()), (10, 15))
            with self.assertRaises(ValueError):
                first.capture(pen)
            with self.assertRaises(ValueError):
                second.claim(a)
            second.claim(b)
        finally:
            first.revoke()
            second.revoke()

    def test_present_settles_tracer_zero_source_and_actor_without_claiming_motion(self):
        pen = self.turtle.Turtle()
        reference = self.native.capture(pen)
        before = self.native.describe(reference)
        requests.clear()
        self.native.present(reference)
        self.assertEqual(len(requests), 1)
        self.assertEqual(requests[0]['query'], {'type': 'present'})
        actor = [op for op in requests[0]['operations'] if op['op'] == 'actor']
        self.assertEqual(actor, [{'op': 'actor', 'id': id(pen), 'x': 0.0, 'y': 0.0,
                                 'items': before['items'], 'visible': True}])
        self.assertEqual(self.native.describe(reference), before)
        self.native.guard_local_motion(pen)  # Graphics publication is not the Frame's ACK.
        self.assertEqual(self.screen._operations, [])

    def test_present_never_calls_author_getters_virtual_screen_methods_or_input_handlers(self):
        reads, events = [], []
        class Observed(self.turtle.Turtle):
            def __getattribute__(self, name):
                reads.append(name)
                return object.__getattribute__(self, name)
        pen = Observed()
        reference = self.native.capture(pen)
        self.screen.onkeypress(lambda: events.append('key'), 'Right')
        self.screen._incoming.append({'type': 'keypress', 'key': 'Right'})
        def forbidden(*args, **kwargs):
            raise AssertionError('native flush called a virtual screen method')
        self.screen._queue = self.screen._flush = self.screen._update = forbidden
        reads.clear()
        try:
            self.native.present(reference)
            self.assertEqual(reads, [])
            self.assertEqual(events, [])
            self.assertEqual(len(self.screen._incoming), 1)
        finally:
            del self.screen._queue, self.screen._flush, self.screen._update

    def test_present_refuses_author_queue_containers_without_running_their_methods(self):
        pen = self.turtle.Turtle()
        reference = self.native.capture(pen)
        reads = []
        class FakeQueue(list):
            def __iter__(self):
                reads.append('iterate')
                return super().__iter__()
            def __len__(self):
                reads.append('length')
                return super().__len__()
        previous = self.screen._operations
        self.screen._operations = FakeQueue()
        try:
            with self.assertRaises(RuntimeError):
                self.native.present(reference)
            self.assertEqual(reads, [])
        finally:
            self.screen._operations = previous

    def test_empty_compound_costume_keeps_the_same_real_actor_and_confirmed_pose(self):
        pen = self.turtle.Turtle()
        reference = self.native.capture(pen)
        self.native.claim(reference)
        self.screen.register_shape('vazia', self.turtle.Shape('compound'))
        pen.shape('vazia')
        self.native.apply_pose(reference, 20, 30, 0, 1)
        self.assertEqual(tuple(pen.position()), (20, 30))
        with self.assertRaises(ValueError):
            self.native.describe(reference)
        current = self.native.capture(pen)
        model = self.native.appearance(current, point_limit=4096, part_limit=128)
        self.assertEqual(model, {'actorId': id(pen), 'items': [], 'visible': True, 'parts': []})
        self.screen.update()
        annotations = [op for request in requests for op in request.get('operations', [])
                       if op['op'] == 'actor']
        self.assertEqual(annotations[-1]['items'], [])
        self.assertEqual(annotations[-1]['id'], id(pen))

    def test_real_native_engine_publishes_actor_metadata_without_enabling_mission_grading(self):
        pen = self.turtle.Turtle()
        pen.penup()
        pen.goto(20, 30)
        self.screen.update()
        annotations = [op for request in requests for op in request.get('operations', [])
                       if op['op'] == 'actor']
        self.assertFalse(self.screen._mission_observation)
        self.assertTrue(self.screen._native_observation)
        self.assertEqual(annotations[-1]['id'], id(pen))
        self.assertEqual(annotations[-1]['items'], [pen.turtle._item])
        self.assertEqual((annotations[-1]['x'], annotations[-1]['y']), (20, 30))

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

    def test_real_shape_is_available_while_hidden_or_tracer_zero_without_drawing_or_pose_dependence(self):
        pen = self.turtle.Turtle()
        reference = self.native.capture(pen)
        before = list(requests)
        model = self.native.appearance(reference, point_limit=4096, part_limit=128)
        self.assertTrue(model['visible'])
        self.assertEqual(model['parts'][0]['points'], [[0, 0], [-9, -5], [-7, 0], [-9, 5]])
        self.assertEqual(model['parts'][0]['fill'], '#000000')
        self.assertEqual(model['items'], [pen.turtle._item])
        self.assertEqual(requests, before)
        pen.hideturtle()
        hidden = self.native.appearance(reference, point_limit=4096, part_limit=128)
        self.assertFalse(hidden['visible'])
        self.assertEqual(hidden['parts'], model['parts'])
        self.native.apply_pose(reference, 100, -50, math.sqrt(0.5), math.sqrt(0.5))
        self.assertEqual(self.native.appearance(reference, point_limit=4096, part_limit=128), hidden)

    def test_compound_model_uses_real_vector_points_resize_and_canonical_colors_as_fresh_data(self):
        shape = self.turtle.Shape('compound')
        shape.addcomponent(tuple(self.turtle.Vec2D(x, y) for x, y in ((0, 0), (4, 0), (0, 4))),
                           (0.5, 0, 1), (1, 1, 0))
        shape.addcomponent(((0, 0), (-4, 0), (0, -4)), 'blue')
        self.screen.register_shape('native-compound', shape)
        pen = self.turtle.Turtle('native-compound')
        pen.shapesize(2, 3, 2)
        reference = self.native.capture(pen)
        model = self.native.appearance(reference, point_limit=6, part_limit=2)
        self.assertEqual([part['itemId'] for part in model['parts']], pen.turtle._item)
        self.assertEqual(model['parts'][0]['fill'], '#8000ff')
        self.assertEqual(model['parts'][0]['outline'], '#ffff00')
        self.assertEqual(model['parts'][0]['width'], 2)
        self.assertEqual(model['parts'][1]['fill'], '#0000ff')
        self.assertIsInstance(json.dumps(model), str)
        expected = list(model['parts'][0]['points'][0])
        model['parts'][0]['points'][0][0] = 999
        model['items'].clear()
        fresh = self.native.appearance(reference, point_limit=6, part_limit=2)
        self.assertEqual(fresh['parts'][0]['points'][0], expected)
        self.assertEqual(fresh['items'], pen.turtle._item)

    def test_actual_blank_and_browser_image_metadata_do_not_pretend_the_frame_admitted_an_asset(self):
        pen = self.turtle.Turtle('blank')
        reference = self.native.capture(pen)
        blank = self.native.appearance(reference, point_limit=1, part_limit=1)
        self.assertEqual(blank['parts'], [{'itemId': pen.turtle._item, 'kind': 'image', 'imageId': 0}])
        # This is only real engine-class metadata. The frame must still reject an unloaded 17.
        self.screen.register_shape('candidate-image', self.turtle.Shape('image', self.turtle.BrowserImage(17)))
        pen.shape('candidate-image')
        current = self.native.capture(pen)
        image = self.native.appearance(current, point_limit=1, part_limit=1)
        self.assertEqual(image['parts'][0]['imageId'], 17)
        self.assertEqual(set(image), {'actorId', 'items', 'visible', 'parts'})

    def test_appearance_never_calls_author_turtle_getters_or_replaced_module_helpers(self):
        active, reads = False, []
        class Child(self.turtle.Turtle):
            def __getattribute__(self, name):
                if active:
                    reads.append(name)
                    raise AssertionError('author getter ran')
                return super().__getattribute__(name)
        pen = Child()
        reference = self.native.capture(pen)
        old = self.turtle._native_shape_polygon
        def trap(*args):
            reads.append('helper')
            raise AssertionError('author helper ran')
        self.turtle._native_shape_polygon = trap
        active = True
        try:
            model = self.native.appearance(reference, point_limit=4096, part_limit=128)
            self.assertEqual(len(model['parts'][0]['points']), 4)
            self.assertEqual(reads, [])
        finally:
            active = False
            self.turtle._native_shape_polygon = old

    def test_custom_shape_iterators_and_numeric_corruption_are_refused_before_callbacks_or_transport(self):
        pen = self.turtle.Turtle()
        reference = self.native.capture(pen)
        definition = self.screen._shapes['classic']
        original, reads = definition._data, []
        class Poison(list):
            def __iter__(self):
                reads.append('iterator')
                raise AssertionError('author iterator ran')
        before = list(requests)
        try:
            definition._data = Poison(original)
            with self.assertRaises(ValueError):
                self.native.appearance(reference, point_limit=4096, part_limit=128)
            self.assertEqual(reads, [])
            definition._data = original
            pen._shapetrafo = (float('nan'), 0, 0, 1)
            with self.assertRaises(ValueError):
                self.native.appearance(reference, point_limit=4096, part_limit=128)
            self.assertEqual(requests, before)
        finally:
            definition._data = original

    def test_appearance_budgets_are_explicit_and_fail_without_mutating_the_actor_or_drawing(self):
        pen = self.turtle.Turtle()
        reference = self.native.capture(pen)
        before, pose = list(requests), self.native.describe(reference)
        for points, parts in [(0, 1), (3, 1), (4, 0), (True, 1), (4, 1_000_000)]:
            with self.subTest(points=points, parts=parts), self.assertRaises(ValueError):
                self.native.appearance(reference, point_limit=points, part_limit=parts)
        self.assertEqual(self.native.describe(reference), pose)
        self.assertEqual(requests, before)

    def test_registered_compound_append_matches_only_the_parts_the_real_turtle_has_allocated(self):
        shape = self.turtle.Shape('compound')
        triangle = ((0, 0), (4, 0), (0, 4))
        shape.addcomponent(triangle, 'red')
        shape.addcomponent(triangle, 'blue')
        self.screen.register_shape('growing', shape)
        pen = self.turtle.Turtle('growing')
        reference = self.native.capture(pen)
        before = self.native.appearance(reference, point_limit=9, part_limit=3)
        shape.addcomponent(triangle, 'green')
        # CPython zip(items, components) still draws two until the shape is selected again.
        self.assertEqual(self.native.appearance(reference, point_limit=9, part_limit=3), before)
        pen.shape('growing')
        with self.assertRaises(ValueError):
            self.native.appearance(reference, point_limit=9, part_limit=3)
        current = self.native.capture(pen)
        self.assertEqual(len(self.native.appearance(current, point_limit=9, part_limit=3)['parts']), 3)

    def test_vector_points_are_captured_without_overridden_vector_iteration(self):
        shape = self.turtle.Shape('polygon', tuple(self.turtle.Vec2D(x, y)
                                                  for x, y in ((0, 0), (4, 0), (0, 4))))
        self.screen.register_shape('vectors', shape)
        pen = self.turtle.Turtle('vectors')
        reference = self.native.capture(pen)
        vector, reads = self.turtle.Vec2D, []
        original = {name: vector.__dict__.get(name) for name in ('__iter__', '__getitem__')}
        def trap(*args):
            reads.append('vector')
            raise AssertionError('author vector operation ran')
        vector.__iter__ = vector.__getitem__ = trap
        try:
            model = self.native.appearance(reference, point_limit=3, part_limit=1)
            self.assertEqual(len(model['parts'][0]['points']), 3)
            self.assertEqual(reads, [])
        finally:
            for name, value in original.items():
                if value is None:
                    delattr(vector, name)
                else:
                    setattr(vector, name, value)

    def test_builtin_numeric_native_coercions_are_captured_but_kernel_pose_stays_strict(self):
        shape = self.turtle.Shape('compound')
        shape.addcomponent(((False, False), (True, False), (False, True)), (True, False, False))
        self.screen.register_shape('builtin-numbers', shape)
        pen = self.turtle.Turtle('builtin-numbers')
        pen.goto(True, False)
        pen.pen(shown=1, pensize=True)
        reference = self.native.capture(pen)
        model = self.native.appearance(reference, point_limit=3, part_limit=1)
        self.assertIs(model['visible'], True)
        self.assertEqual(model['parts'][0]['fill'], '#ff0000')
        self.assertEqual(self.native.describe(reference)['position'], [1, 0])
        with self.assertRaises(ValueError):
            self.native.apply_pose(reference, True, 0, 0, 1)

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
    if sys.argv[1:] == ['--appearances']:
        case = NativeTurtleTest()
        case.setUp()
        try:
            pen = case.turtle.Turtle('square')
            pen.color('red', 'blue')
            pen.shapesize(2, 3, 0)
            shape = case.turtle.Shape('compound')
            shape.addcomponent(((0, 0), (8, 0), (0, 12)), 'red', 'black')
            shape.addcomponent(((0, 0), (-8, 0), (0, -12)), 'blue', 'green')
            case.screen.register_shape('dupla', shape)
            compound = case.turtle.Turtle('dupla')
            blank = case.turtle.Turtle('blank')
            case.screen.register_shape('vazia', case.turtle.Shape('compound'))
            empty = case.turtle.Turtle('vazia')
            print(json.dumps([case.native.appearance(case.native.capture(actor),
                point_limit=4096, part_limit=128) for actor in (pen, compound, blank, empty)],
                allow_nan=False))
        finally:
            case.tearDown()
    else:
        unittest.main()
