"""Derive the browser engine from pinned, licensed CPython/Tk sources.

No learner code is read or executed. Run with CPython 3.14.2 -I.
"""
import ast
import copy
import hashlib
import importlib.util
import inspect
import json
import platform
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT.parents[1] / 'src/runtime/python/turtle'
PINS = {
    'turtle.py': '6074e63c2aab6998418e55b0ebc74c8a64c2813a8c079e12a0fbee8ddf2c13c5',
    'xcolors.c': '1646a773ad5cec588c2cb63a42d125433702354b23dc2f550d16d7fa343c237a',
    'LICENSE-tk.txt': '2cde822b93ca16ae535c954b7dfe658b4ad10df2a193628d1b358f1765e8b198',
    'LICENSE-python.txt': 'b0e25a78cffb43f4d92de8b61ccfa1f1f98ecbc22330b54b5251e7b6ba010231',
}
def require(condition, message):
    if not condition:
        raise ValueError(message)

require(platform.python_version() == '3.14.2' and not sys.flags.optimize,
        'Use CPython 3.14.2 without compiler optimization flags')
for name, expected in PINS.items():
    require(hashlib.sha256((ROOT / 'vendor' / name).read_bytes()).hexdigest() == expected,
            'Vendor checksum mismatch: ' + name)
source = (ROOT / 'vendor/turtle.py').read_text(encoding='utf-8')
spec = importlib.util.spec_from_file_location('_turtle_reference', ROOT / 'vendor/turtle.py')
reference = importlib.util.module_from_spec(spec)
module = ast.parse(source)
# Upstream reads turtle.cfg at import time, including the caller's cwd. Do not
# execute that hook in a reproducible build; signatures use the literal pinned defaults.
reference_nodes = [node for node in module.body if not (
    isinstance(node, ast.Try) and len(node.body) == 1 and
    ast.unparse(node.body[0]) == 'readconfig(_CFG)')]
require(len(reference_nodes) == len(module.body) - 1, 'Upstream configuration hook changed')
exec(compile(ast.Module(body=reference_nodes, type_ignores=[]), str(ROOT / 'vendor/turtle.py'), 'exec'),
     reference.__dict__)
selected = {
    'Vec2D', 'Terminator', 'TurtleGraphicsError', 'Shape', 'Tbuffer', 'TurtleScreen',
    'TNavigator', 'TPen', '_TurtleImage', 'RawTurtle', 'Screen', 'Turtle',
}
nodes = [node for node in module.body if getattr(node, 'name', None) in selected]
require({node.name for node in nodes} == selected, 'Upstream definitions changed')
patches = {'image': 0, 'canvas': 0, 'darwin': 0}
class Port(ast.NodeTransformer):
    def visit_Attribute(self, node):
        if isinstance(node.value, ast.Name) and node.value.id == 'TK' and node.attr == 'PhotoImage':
            patches['image'] += 1
            return ast.Name(id='BrowserImage', ctx=ast.Load())
        return self.generic_visit(node)
    def visit_If(self, node):
        # RawTurtle accepts our TurtleScreen, never an external Tk canvas.
        if ast.unparse(node.test) == 'isinstance(canvas, (ScrolledCanvas, Canvas))':
            patches['canvas'] += 1
            return [self.visit(item) for item in node.orelse]
        if ast.unparse(node.test) == "sys.platform == 'darwin'":
            patches['darwin'] += 1
            return None
        return self.generic_visit(node)

engine = ast.Module(body=nodes, type_ignores=[])
engine = ast.fix_missing_locations(Port().visit(engine))
require(patches == {'image': 1, 'canvas': 1, 'darwin': 1}, 'Port edits no longer match upstream')

# Explicitly unsupported leaf operations. Internal pen/resize helpers remain
# unchanged because the contracted high-level methods use them.
unsupported = {
    'TurtleScreen': {'getcanvas', 'save', 'setworldcoordinates'},
    'RawTurtle': {'undo'},
}
quota_checks = 0
shape_checks = 0
component_checks = 0
activity_turns = 0
internal_updates = 0
class InternalScreenUpdates(ast.NodeTransformer):
    def visit_Call(self, node):
        global internal_updates
        if (isinstance(node.func, ast.Attribute) and node.func.attr == 'update'
                and isinstance(node.func.value, ast.Name) and node.func.value.id == 'self'):
            node.func.attr = '_update_screen'
            internal_updates += 1
        return self.generic_visit(node)

native_motion_checks = 0
mission_observers = 0
native_geometry_checks = 0
for cls in engine.body:
    if cls.name == 'RawTurtle':
        # circle changes speed/tracer before its first movement. Guard it before those
        # changes, while delegating all geometry/signature/doc to the pinned base method.
        navigator = next(node for node in module.body
                         if isinstance(node, ast.ClassDef) and node.name == 'TNavigator')
        original_circle = next(node for node in navigator.body
                               if isinstance(node, ast.FunctionDef) and node.name == 'circle')
        circle = copy.deepcopy(original_circle)
        circle.body = [copy.deepcopy(original_circle.body[0]),
                       ast.parse('return TNavigator.circle(self, radius, extent, steps)').body[0]]
        cls.body.append(circle)
        cls.body.extend(ast.parse('''
def _shape_polygons(self, name):
    # The same pose, resize and pen rules as CPython's _drawturtle and stamp.
    shape = self.screen._shapes[name]
    if shape._type == 'polygon':
        width = (1 if self._resizemode == 'noresize' else
                 self._pensize if self._resizemode == 'auto' else self._outlinewidth)
        coordinates = self._polytrafo(self._getshapepoly(shape._data))
        return [(coordinates, self._fillcolor, self._pencolor, width)]
    if shape._type == 'compound':
        return [(self._polytrafo(self._getshapepoly(polygon, True)),
                 self._cc(fill), self._cc(outline), self._outlinewidth)
                for polygon, fill, outline in shape._data]
    return []

def _shape_item_ids(self):
    return self.turtle._item if self.turtle._type == 'compound' else (self.turtle._item,)

def _shape_draw_plan(self, name, items, shown, hidden):
    # Called only for a draw at counter zero. Hidden shapes use three dummy
    # points per component, unless upstream already marked the actor hidden.
    if shown:
        return list(zip(items, self._shape_polygons(name)))
    if hidden or self.screen._shapes[name]._type == 'image':
        return []
    return [(item, (((0, 0),) * 3, '', '', None)) for item in items]

def _preflight_shape_operation(self, operation, name, visible=None):
    screen = self.screen
    count = screen._shape_item_count(name)
    removed = ()
    reuse_items = False
    if operation == 'construct':
        screen._check_turtle_capacity(2 + count)
    elif operation == 'clone':
        # Upstream clone allocates a temporary shape and then its final shape.
        screen._check_turtle_capacity(2 * count + 1 + (len(self.currentLine) > 1))
    elif operation == 'stamp':
        screen._check_item_capacity(count)
    else:
        previous = self._shape_item_ids()
        kind = screen._shapes[name]._type
        reuse_items = kind == self.turtle._type and kind in ('polygon', 'image')
        if not reuse_items:
            screen._check_shape_capacity(name, previous)
            removed = previous
    if reuse_items:
        items = self._shape_item_ids()
    else:
        items = tuple(object() for _ in range(count))
    polygons = self._shape_polygons(name)
    if operation == 'stamp':
        screen._check_draw_plan(zip(items, polygons))
        return
    # Validate the selected shape even if tracing postpones its first draw.
    # Capacity is based on the actual draw below, never on raw polygon length.
    for geometry in polygons:
        screen._validate_polygon(*geometry)
    draws = []
    if operation == 'clone' and len(self.currentLine) > 1:
        # _newLine closes this line before clone allocates/publishes anything.
        draws.append((self.currentLineItem, (self.currentLine, self._pencolor, None, self._pensize)))
    tracing = screen._tracing
    redraw = tracing > 0 and (screen._updatecounter + 1) % tracing == 0
    if redraw:
        if operation == 'shape' and len(self.currentLine) > 1:
            draws.append((self.currentLineItem, (self.currentLine, self._pencolor, None, self._pensize)))
        # _update_data draws only the caller's line. At tracer(N)'s boundary,
        # _update then draws every actor's shape in screen registration order.
        actors = screen.turtles() if tracing != 1 else []
        for actor in actors:
            if actor is self and operation == 'shape':
                draws.extend(self._shape_draw_plan(name, items, self._shown, self._hidden_from_screen))
            else:
                draws.extend(actor._shape_draw_plan(actor.turtle.shapeIndex,
                    actor._shape_item_ids(), actor._shown, actor._hidden_from_screen))
        if operation in ('construct', 'clone') or tracing == 1:
            shown = visible if operation == 'construct' else self._shown
            hidden = False if operation == 'construct' else self._hidden_from_screen
            draws.extend(self._shape_draw_plan(name, items, shown, hidden))
    screen._check_draw_plan(draws, removed)
''').body)
    if cls.name == 'TurtleScreen':
        cls = InternalScreenUpdates().visit(cls)
        public_update = None
        for item in cls.body:
            if isinstance(item, ast.FunctionDef) and item.name == 'update':
                item.name = '_update_screen'
                public_update = ast.parse('def update(self):\n    self._update_screen()\n    self._activity_turn()').body[0]
                activity_turns += 1
        if public_update is not None:
            cls.body.append(public_update)
    for item in getattr(cls, 'body', []):
        if cls.name == '_TurtleImage' and isinstance(item, ast.FunctionDef) and item.name == '_setshape':
            index = next(index for index, statement in enumerate(item.body)
                         if ast.unparse(statement) == 'screen = self.screen')
            item.body[index+1:index+1] = ast.parse(
                "kind = screen._shapes[shapeIndex]._type\n"
                "if self._type != kind or kind not in ('polygon', 'image'):\n"
                "    previous = ()\n"
                "    if self._type == 'compound':\n        previous = self._item\n"
                "    elif self._type in ('polygon', 'image'):\n        previous = (self._item,)\n"
                "    screen._check_shape_capacity(shapeIndex, previous)").body
            shape_checks += 1
        if isinstance(item, ast.FunctionDef) and item.name in unsupported.get(cls.name, set()):
            item.body = ast.parse(
                "raise NotImplementedError('Esta API Turtle não está disponível no navegador: "
                + item.name + "')").body
        if cls.name == 'RawTurtle' and isinstance(item, ast.FunctionDef):
            if item.name == '_drawturtle':
                # Mission identity must describe the very items the real draw just applied.
                # Keep this in the generator: hand-editing the output loses it on rebuild.
                item.body.extend(ast.parse("""
if screen._mission_observation or screen._native_observation:
    screen._observe_turtle(id(self), self._position,
                           titem if isinstance(titem, (list, tuple)) else [titem],
                           not self._hidden_from_screen)
""").body)
                mission_observers += 1
            if item.name in {'_getshapepoly', '_polytrafo', '_cc'}:
                # Keep one implementation for ordinary drawing and owner-only native snapshots.
                # The pinned documentation/signatures remain on the public engine methods.
                if item.name == '_getshapepoly':
                    body = ('return _native_shape_polygon(polygon, self._resizemode, '
                            'self._shapetrafo, self._pensize, compound)')
                elif item.name == '_polytrafo':
                    body = ('return _native_shape_pose(poly, self._position, self._orient, '
                            'self.screen.xscale, self.screen.yscale)')
                else:
                    body = ('return _native_shape_color(args, self.screen._colormode, '
                            'TurtleGraphicsError)')
                item.body = [item.body[0], *ast.parse(body).body]
                native_geometry_checks += 1
            if item.name in {'_goto', '_rotate', 'teleport', 'reset', 'undo', 'circle'}:
                index = int(bool(item.body and isinstance(item.body[0], ast.Expr) and
                                 isinstance(item.body[0].value, ast.Constant) and
                                 isinstance(item.body[0].value.value, str)))
                item.body[index:index] = ast.parse(
                    'self.screen._guard_native_turtle_motion(self)').body
                native_motion_checks += 1
            if item.name == 'clone':
                item.body[1:1] = ast.parse(
                    "self._preflight_shape_operation('clone', self.turtle.shapeIndex)").body
                quota_checks += 1
                component_checks += 1
            if item.name == '__init__':
                index = next(index for index, statement in enumerate(item.body)
                             if ast.unparse(statement) == 'screen._turtles.append(self)')
                item.body[index:index] = ast.parse("self._preflight_shape_operation('construct', shape, visible)").body
                quota_checks += 1
            if item.name == 'stamp':
                item.body[1:1] = ast.parse(
                    "self._preflight_shape_operation('stamp', self.turtle.shapeIndex)").body
                shape_checks += 1
                component_checks += 1
            if item.name == 'shape':
                index = next(index for index, statement in enumerate(item.body)
                             if ast.unparse(statement) == 'self.turtle._setshape(name)')
                item.body[index:index] = ast.parse("self._preflight_shape_operation('shape', name)").body
                component_checks += 1
require(mission_observers == 1, 'Mission observation insertion point changed')
require(native_geometry_checks == 3, 'Native geometry extraction points changed')
require(native_motion_checks == 6, 'Native motion guard insertion points changed')
require(quota_checks == 2, 'Turtle quota insertion points changed')
require(shape_checks == 2, 'Shape quota insertion points changed')
require(component_checks == 3, 'Compound validation insertion points changed')
require(activity_turns == 1, 'Activity turn insertion point changed')
require(internal_updates == 2, 'Internal screen update insertion points changed')

# The formulas are the pinned RawTurtle methods, with scalar parameters instead of
# receiver lookups. Native snapshots supply strictly captured data, never a fake Turtle.
# Drawing calls the same helpers; no second presentation geometry drifts from it.
engine.body[:0] = ast.parse("""
def _native_shape_polygon(polygon, resizemode, shapetrafo, pensize, compound=False,
                          _max=max, _tuple=tuple):
    if resizemode == 'user' or compound:
        t11, t12, t21, t22 = shapetrafo
    elif resizemode == 'auto':
        length = _max(1, pensize / 5.0)
        t11, t12, t21, t22 = length, 0, 0, length
    elif resizemode == 'noresize':
        return polygon
    return _tuple((t11*x + t12*y, t21*x + t22*y) for x, y in polygon)

def _native_shape_pose(poly, position, orient, xscale, yscale, _hypot=math.hypot):
    p0, p1 = position
    e0, e1 = orient
    e1 = e1 * yscale / xscale
    factor = 1.0 / _hypot(e0, e1)
    e0, e1 = e0 * factor, e1 * factor
    return [(p0 + (e1*x + e0*y) / xscale,
             p1 + (-e0*x + e1*y) / yscale) for x, y in poly]

def _native_shape_color(args, colormode, error, _isinstance=isinstance, _str=str, _round=round):
    if _isinstance(args, _str):
        return args
    try:
        r, g, b = args
    except (TypeError, ValueError):
        raise error('bad color arguments: %s' % _str(args))
    if colormode == 1.0:
        r, g, b = [_round(255.0 * x) for x in (r, g, b)]
    if not (0 <= r <= 255 and 0 <= g <= 255 and 0 <= b <= 255):
        raise error('bad color sequence: %s' % _str(args))
    return '#%02x%02x%02x' % (r, g, b)
""").body

screen_names = set('bgcolor bgpic colormode delay getshapes listen mainloop onkey onkeypress '
                   'onkeyrelease onclick ontimer register_shape addshape tracer turtles update '
                   'clear clearscreen reset resetscreen onscreenclick window_width window_height '
                   'screensize mode textinput numinput no_animation getcanvas setworldcoordinates '
                   'save'.split())
window_names = set('setup title bye exitonclick'.split())
turtle_names = set('forward fd backward back bk left lt right rt goto setpos setposition setx sety '
                  'home setheading seth position pos xcor ycor heading distance towards penup pu up '
                  'pendown pd down isdown pensize width pencolor fillcolor color circle dot '
                  'begin_fill end_fill filling write shape shapesize turtlesize showturtle st '
                  'hideturtle ht isvisible speed clone stamp clearstamp clearstamps clear reset '
                  'getscreen onclick onrelease ondrag teleport pen degrees radians begin_poly '
                  'end_poly get_poly getturtle getpen get_shapepoly resizemode setundobuffer '
                  'undobufferentries undo tilt tiltangle shapetransform shearfactor'.split())
entries = []
for owner, cls, names in [('Screen', reference._Screen, screen_names | window_names),
                           ('Turtle', reference.Turtle, turtle_names),
                           ('Shape', reference.Shape, {'addcomponent'})]:
    for name in sorted(names):
        method = getattr(cls, name)
        signature = inspect.signature(method)
        signature = signature.replace(parameters=list(signature.parameters.values())[1:])
        entries.append({'owner': owner, 'name': name, 'signature': str(signature),
                        'canonical': method.__name__, 'fixtureFamily': None})

functions = []
for owner, names, upstream in [('Screen', screen_names | window_names, reference._tg_screen_functions),
                               ('Turtle', turtle_names, reference._tg_turtle_functions)]:
    for name in upstream:
        if name not in names:
            continue
        signature = inspect.signature(getattr(reference, name))
        parameters = list(signature.parameters.values())
        arguments = ', '.join(('*' if p.kind == p.VAR_POSITIONAL else
                               '**' if p.kind == p.VAR_KEYWORD else
                               p.name + '=' if p.kind == p.KEYWORD_ONLY else '') + p.name
                              for p in parameters)
        obj, constructor = ('_screen', 'Screen') if owner == 'Screen' else ('_pen', 'Turtle')
        functions.append(f'''def {name}{signature}:
    if Turtle.{obj} is None:
        if not TurtleScreen._RUNNING:
            TurtleScreen._RUNNING = True
            raise Terminator
        Turtle.{obj} = {constructor}()
    return Turtle.{obj}.{name}({arguments})
''')
        original_class = reference._Screen if owner == 'Screen' else reference.Turtle
        entries.append({'owner': 'turtle', 'name': name, 'signature': str(signature),
                        'canonical': getattr(original_class, name).__name__,
                        'receiver': owner, 'fixtureFamily': None})

# Public constructors and mainloop's official module alias are part of the same
# contract. Constructor signatures come from CPython, never a hand-written copy.
for name in ['Screen', 'Turtle', 'Shape', 'done']:
    entries.append({'owner': 'turtle', 'name': name,
                    'signature': str(inspect.signature(getattr(reference, name))),
                    'canonical': 'mainloop' if name == 'done' else name,
                    'receiver': 'Screen' if name == 'done' else None,
                    'fixtureFamily': None})

header = source[:source.index('"""')]
header += '\n# ALTERED VERSION: Sistema Zero browser port, derived from CPython 3.14.2.\n'
header += '# Generated by scripts/turtle/derive.py. Do not edit this file.\n'
header += 'import math\nfrom copy import deepcopy\nfrom contextlib import contextmanager\n'
header += 'from _sz_turtle_runtime._sz_turtle_backend import TurtleScreenBase, BrowserImage\n'
header += '_CFG = ' + repr(reference._CFG) + '\n\n'
suffix = (ROOT / 'screen.py.inc').read_text(encoding='utf-8')
output = header + ast.unparse(engine) + '\n\n' + suffix + '\n' + '\n'.join(functions)
output += '\ndone = mainloop\nPen = Turtle\nRawPen = RawTurtle\n'
output += '__all__ = ' + repr(sorted(set(e['name'] for e in entries if e['owner'] == 'turtle') |
                                   {'Screen', 'Turtle', 'Vec2D', 'Terminator', 'done', 'Pen',
                                    'RawTurtle', 'RawPen', 'TurtleScreen'})) + '\n'
compile(output, 'turtle.py', 'exec')
require(not re.search(r'\bTK\.|\btkinter\b', ast.unparse(engine)), 'Unexpected Tk dependency')
OUTPUT.mkdir(parents=True, exist_ok=True)
limits = json.loads((OUTPUT / 'limits.json').read_text(encoding='utf-8'))
(OUTPUT / '_sz_turtle_limits.py').write_text(
    '# Generated from limits.json by scripts/turtle/derive.py. Do not edit.\n'
    + 'LIMITS = ' + repr(limits) + '\n', encoding='utf-8', newline='\n')

# Decode Tk's 32-byte table, preserving its named-color values and word boundaries.
# CSS's gray/green/purple definitions do not match Tk, so CSS name lookup is not used.
color_source = (ROOT / 'vendor/xcolors.c').read_text(encoding='utf-8')
table = color_source.split('static const elem xColors[] = {', 1)[1].split('};', 1)[0]
colors = {}
initial = None
count = 0
table = re.sub(r'"\s*\n\s*"', '', table)  # Adjacent C string literals form one entry.
for line in table.splitlines():
    match = re.search("Colors starting with '([a-z])'", line)
    if match:
        initial = match[1]
    if not line.strip().startswith('"'):
        continue
    count += 1
    if '/* placeholder */' in line:
        continue
    literal = line.strip().rstrip(',')
    value = ast.literal_eval('b' + literal).ljust(32, b'\0')
    require(len(value) == 32 and initial is not None, 'Invalid Tk color record')
    name = initial + value.split(b'\0', 1)[0].decode('ascii')
    variants = range(101) if value[31] == 8 else range(value[31] + 1)
    for number in variants:
        if number > 8:
            gray = (number * 255 + 50) // 100
            if gray in (230, 128):
                gray -= 1
            rgb = bytes([gray] * 3)
        else:
            rgb = value[28-number*3:31-number*3]
        expanded = ['']
        for char in name:
            expanded = [prefix + gap + char.lower() for prefix in expanded
                        for gap in (('', ' ') if char.isupper() else ('',))]
        for spelling in expanded:
            colors[spelling + (str(number) if number else '')] = '#' + rgb.hex()
require(count == 158, 'Tk color table changed')
(OUTPUT / '_sz_turtle_colors.py').write_text(
    '# Derived from Tk 8.6.15 xlib/xcolors.c; see LICENSE-tk.txt.\nCOLORS = ' +
    repr(dict(sorted(colors.items()))) + '\n', encoding='utf-8', newline='\n')
(OUTPUT / 'turtle.py').write_text(output, encoding='utf-8', newline='\n')
(OUTPUT / 'api-reference.json').write_text(json.dumps({
    'version': 1, 'python': '3.14.2', 'tk': '8.6.15', 'upstreamSha256': PINS['turtle.py'],
    'status': 'contract-under-conformance', 'entries': entries,
}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
print(json.dumps({'sha256': hashlib.sha256(output.encode()).hexdigest(), 'entries': len(entries),
                  'patches': patches}))
