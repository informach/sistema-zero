"""Canonical pure geometry compared to the pinned CPython methods on real Turtle objects.

No Tk, fake receiver or learner code. Graphics transport only records a bounded viewport.
"""
import ast
import hashlib
import importlib.util
import inspect
import json
import math
from pathlib import Path
import random
import sys
import types
import unittest

ROOT = Path(__file__).resolve().parents[2]
DIRECTORY = ROOT / 'src/runtime/python/turtle'
VENDOR = Path(__file__).resolve().parent / 'vendor/turtle.py'
source = VENDOR.read_bytes()
assert hashlib.sha256(source).hexdigest() == '6074e63c2aab6998418e55b0ebc74c8a64c2813a8c079e12a0fbee8ddf2c13c5'
original = ast.parse(source)
vector = next(n for n in original.body if isinstance(n, ast.ClassDef) and n.name == 'Vec2D')
raw = next(n for n in original.body if isinstance(n, ast.ClassDef) and n.name == 'RawTurtle')
methods = [n for n in raw.body if isinstance(n, ast.FunctionDef) and
           n.name in ('_getshapepoly', '_polytrafo', '_cc')]
reference = {'math': math, '__name__': '_pinned_turtle_geometry'}
error_type = next(n for n in original.body if isinstance(n, ast.ClassDef) and n.name == 'TurtleGraphicsError')
exec(compile(ast.Module(body=[vector, error_type, *methods], type_ignores=[]), str(VENDOR), 'exec'), reference)
package = types.ModuleType('_sz_turtle_runtime')
package.__path__ = [str(DIRECTORY)]
sys.modules[package.__name__] = package
from _sz_turtle_runtime import _sz_turtle_backend as backend


def transport(raw):
    request = json.loads(raw)
    value = [800, 600] if (request.get('query') or {}).get('type') == 'viewport' else None
    return json.dumps({'events': [], 'value': value})


backend.configure(transport, ROOT)


class NativeGeometryTest(unittest.TestCase):
    def setUp(self):
        spec = importlib.util.spec_from_file_location('_geometry_turtle', DIRECTORY / 'turtle.py')
        self.module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.module)
        self.screen = self.module.Screen()
        self.screen.tracer(0)
        self.pen = self.module.Turtle()

    def tearDown(self):
        if not self.screen._closed:
            self.screen.bye()

    def test_two_thousand_seeded_states_match_original_methods_byte_for_byte(self):
        rng = random.Random(3142)
        pen = self.pen
        polygons = [self.screen._shapes[name]._data for name in ('classic', 'turtle', 'square', 'circle')]
        for case in range(2000):
            polygon = polygons[case % len(polygons)]
            pen._resizemode = ('noresize', 'auto', 'user')[case % 3]
            pen._pensize = (0, 1, 2, 9, 64)[case % 5]
            pen._shapetrafo = tuple(rng.uniform(-4, 4) for _ in range(4))
            pen._position = self.module.Vec2D(rng.uniform(-300, 300), rng.uniform(-300, 300))
            angle = rng.uniform(-math.pi, math.pi)
            pen._orient = self.module.Vec2D(math.cos(angle), math.sin(angle))
            # setworldcoordinates is deliberately unsupported in the browser. These are
            # underlying finite aspect states, proving the scalar helper, not a new API.
            self.screen.xscale = (0.5, 1, 3, -2)[case % 4]
            self.screen.yscale = (2, -1, 0.75, 1)[case % 4]
            for compound in (False, True):
                expected = reference['_getshapepoly'](pen, polygon, compound)
                actual = pen._getshapepoly(polygon, compound)
                self.assertEqual(json.dumps(actual), json.dumps(expected), (case, compound, 'resize'))
                expected = reference['_polytrafo'](pen, expected)
                actual = pen._polytrafo(actual)
                self.assertEqual(json.dumps(actual), json.dumps(expected), (case, compound, 'pose'))

    def test_noresize_keeps_polygon_identity_and_original_signature_and_help_are_preserved(self):
        polygon = ((0, 0), (1, 2), (-2, 3))
        self.pen._resizemode = 'noresize'
        self.assertIs(self.pen._getshapepoly(polygon), polygon)
        for name in ('_getshapepoly', '_polytrafo', '_cc'):
            generated = getattr(self.module.RawTurtle, name)
            self.assertEqual(str(inspect.signature(generated)), str(inspect.signature(reference[name])))
            self.assertEqual(inspect.getdoc(generated), inspect.getdoc(reference[name]))
        self.assertNotIn('_native_shape_polygon', self.module.__all__)
        self.assertNotIn('_native_shape_pose', self.module.__all__)

    def test_compound_color_matches_pinned_rounding_and_errors(self):
        rng = random.Random(3142)
        for mode in (1.0, 255):
            self.screen._colormode = mode
            colors = ['red', '#aabbcc', '', (), (1, 2), (-1, 0, 0), (256, 0, 0)]
            colors += [tuple(rng.random() for _ in range(3)) if mode == 1.0 else
                       tuple(rng.randint(0, 255) for _ in range(3)) for _ in range(1000)]
            for color in colors:
                try:
                    expected = reference['_cc'](self.pen, color)
                except Exception as error:
                    expected_type = (self.module.TurtleGraphicsError if
                                     type(error).__name__ == 'TurtleGraphicsError' else type(error))
                    with self.assertRaises(expected_type) as raised:
                        self.pen._cc(color)
                    self.assertEqual(str(raised.exception), str(error))
                else:
                    self.assertEqual(self.pen._cc(color), expected)

    def test_native_scalar_geometry_does_not_call_replaced_vector_or_math_attributes(self):
        original_hypot, original_vector = math.hypot, self.module.Vec2D
        reads = []
        def trap(*args):
            reads.append('author replacement')
            raise AssertionError('author replacement ran')
        math.hypot = trap
        self.module.Vec2D = trap
        try:
            actual = self.module._native_shape_pose(((0, 0), (1, 2)), (0, 0), (1, 0), 1, 1)
            self.assertEqual(actual, [(0, 0), (2, -1)])
            self.assertEqual(reads, [])
        finally:
            math.hypot = original_hypot
            self.module.Vec2D = original_vector


if __name__ == '__main__':
    unittest.main()
