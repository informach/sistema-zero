"""Owner-only access to real browser Turtle objects. No renderer or authority is invented here."""
import sys
import types
from weakref import ref as _weak_reference


_INVALID = 'Escolha uma tartaruga desta execução para participar da partida.'
_STALE = 'Esta tartaruga mudou ou não está mais disponível nesta execução.'
_POSE = 'A posição confirmada desta tartaruga não confere.'
_APPEARANCE = 'A forma desta tartaruga não está disponível para a partida.'


def _number(value, bound):
    # Bound before conversion: enormous Python integers must not overflow math.isfinite.
    return type(value) in (int, float) and -bound <= value <= bound


def _presentation_number(value, bound):
    # Turtle accepts builtin bool as 0/1. Capture its value without custom conversion;
    # the kernel pose writer deliberately keeps the stricter _number contract.
    return type(value) in (bool, int, float) and -bound <= value <= bound


def _storage_descriptor(cls):
    # Capture the trusted base descriptor, never an author's __dict__ property.
    for base in cls.__mro__:
        candidate = vars(base).get('__dict__')
        if type(candidate) is types.GetSetDescriptorType:
            return candidate.__get__
    raise TypeError('O motor não forneceu acesso às suas referências reais.')


class _Reference:
    __slots__ = ('object', 'image', 'items', 'owner')

    def __init__(self, owner, obj, image, items):
        self.owner = owner
        self.object = _weak_reference(obj)
        self.image = _weak_reference(image)
        self.items = items


class TurtleNativeReferences:
    """Native identity/pose component only, not an admitted multiplayer controller.

    The owner supplies the actual installed module and its current screen before author code.
    Capturing does not expose a Python object to JavaScript, paint a replica, or authorize play.
    Item lists describe the existing source renderer items. Their adoption belongs to its owner.
    """
    def __init__(self, module, screen, *, coordinate_limit, binding_limit):
        engine = TurtleNativeEngine(module, coordinate_limit=coordinate_limit, binding_limit=binding_limit)
        self._initialize(engine._definition, screen)

    @classmethod
    def _from_engine(cls, definition, screen):
        result = object.__new__(cls)
        result._initialize(definition, screen)
        return result

    def _initialize(self, definition, screen):
        for key, value in definition:
            object.__setattr__(self, key, value)
        if not issubclass(type(screen), self._screen_class):
            raise TypeError(_INVALID)
        self._claimed = {}
        self._screen = _weak_reference(screen)
        self._closed = False

    def revoke(self):
        self._closed = True
        self._claimed.clear()
        self._screen = lambda: None

    def claim(self, reference):
        """The owner calls this only after the real renderer has acknowledged adoption."""
        obj, _, _, _, _ = self._resolve(reference)
        for identifier, previous in tuple(self._claimed.items()):
            if previous.object() is None:
                del self._claimed[identifier]
        identifier = id(obj)
        previous = self._claimed.get(identifier)
        if previous is reference:
            return
        if previous is not None or len(self._claimed) >= self._binding_limit:
            raise ValueError('Esta tartaruga não pode receber outro vínculo da partida.')
        self._claimed[identifier] = reference

    def release(self, reference):
        # Cleanup must work even when the source appearance was deleted or replaced.
        if type(reference) is not _Reference or reference.owner is not self:
            raise ValueError(_INVALID)
        for identifier, current in tuple(self._claimed.items()):
            if current is reference:
                del self._claimed[identifier]
                return

    def guard_local_motion(self, obj):
        """A didactic guard for the public Turtle APIs, not a Python security boundary."""
        if self._closed:
            return
        reference = self._claimed.get(id(obj))
        if reference is not None and reference.object() is obj:
            raise RuntimeError(
                'Este personagem participa da partida. Use uma ação do Multiplayer para movê-lo.')

    def _read(self, obj):
        if self._closed or not issubclass(type(obj), self._raw):
            raise ValueError(_INVALID)
        screen = self._screen()
        if screen is None:
            raise ValueError(_STALE)
        # The descriptors below bypass a subclass's __getattribute__, __dict__ and __eq__.
        data = self._object_storage(obj, type(obj))
        state = self._screen_storage(screen, type(screen))
        if (type(data) is not dict or type(state) is not dict or
                state.get('_closed') is not False or data.get('screen') is not screen):
            raise ValueError(_STALE)
        turtles, renderer = state.get('_turtles'), state.get('_items')
        if (type(turtles) is not list or type(renderer) is not dict or
                not any(item is obj for item in turtles)):
            raise ValueError(_STALE)
        image = data.get('turtle')
        if type(image) is not self._image:
            raise ValueError(_STALE)
        appearance = self._image_storage(image, self._image)
        if appearance.get('screen') is not screen:
            raise ValueError(_STALE)
        items = appearance.get('_item')
        if type(items) is int:
            items = (items,)
        elif type(items) in (tuple, list):
            if (len(items) > len(renderer) or
                    (not items and appearance.get('_type') != 'compound')):
                raise ValueError(_STALE)
            items = tuple(items)
        else:
            raise ValueError(_STALE)
        if (len(items) > len(renderer) or
                any(type(item) is not int or item <= 0 or item not in renderer for item in items) or
                len(set(items)) != len(items)):
            raise ValueError(_STALE)
        position, orientation = data.get('_position'), data.get('_orient')
        if (type(position) is not self._vector or type(orientation) is not self._vector or
                self._vector_size(position) != 2 or self._vector_size(orientation) != 2):
            raise ValueError(_STALE)
        position = (self._vector_item(position, 0), self._vector_item(position, 1))
        orientation = (self._vector_item(orientation, 0), self._vector_item(orientation, 1))
        if any(not _presentation_number(value, self._limit) for value in position):
            raise ValueError(_POSE)
        if any(not _presentation_number(value, 1.000001) for value in orientation):
            raise ValueError(_STALE)
        return data, image, items, tuple(float(value) for value in position), tuple(float(value) for value in orientation)

    def capture(self, obj):
        _, image, items, _, _ = self._read(obj)
        return _Reference(self, obj, image, items)

    def _resolve(self, reference, *, appearance=True):
        if type(reference) is not _Reference or reference.owner is not self:
            raise ValueError(_INVALID)
        obj = reference.object()
        if obj is None:
            raise ValueError(_STALE)
        data, image, items, position, orientation = self._read(obj)
        if appearance and (image is not reference.image() or items != reference.items):
            raise ValueError(_STALE)
        return obj, data, items, position, orientation

    def describe(self, reference):
        obj, _, items, position, orientation = self._resolve(reference)
        # Fresh primitive values only, never a native object or a callback crossing FFI.
        return {'kind': 'turtle', 'actorId': id(obj), 'items': list(items),
                'position': [position[0], position[1]],
                'direction': [orientation[0], orientation[1]]}

    def appearance(self, reference, *, point_limit, part_limit):
        """A bounded, actor-local model of the actual shape, even when hidden or tracer(0).

        This does not authorize or adopt anything. The frame separately validates its source
        item IDs and image resources. No Python callback, object or world pose crosses FFI.
        """
        obj, data, items, _, _ = self._resolve(reference)
        if (type(point_limit) is not int or not 0 < point_limit <= self._max_source_points or
                type(part_limit) is not int or not 0 < part_limit <= self._max_source_parts or
                len(items) > part_limit):
            raise ValueError(_APPEARANCE)
        screen = self._screen()
        if screen is None:
            raise ValueError(_STALE)
        state = self._screen_storage(screen, type(screen))
        image = reference.image()
        image_data = self._image_storage(image, self._image)
        shapes = state.get('_shapes')
        name = image_data.get('shapeIndex')
        if type(shapes) is not dict or type(name) is not str:
            raise ValueError(_APPEARANCE)
        shape = shapes.get(name)
        if not issubclass(type(shape), self._shape):
            raise ValueError(_APPEARANCE)
        definition = self._shape_storage(shape, type(shape))
        kind = definition.get('_type')
        if type(kind) is not str or kind != image_data.get('_type'):
            raise ValueError(_APPEARANCE)
        visible = data.get('_shown')
        if type(visible) not in (bool, int, float) or visible not in (False, True):
            raise ValueError(_APPEARANCE)
        visible = bool(visible)
        model = {'actorId': id(obj), 'items': list(items), 'visible': visible, 'parts': []}
        if kind == 'image':
            if len(items) != 1:
                raise ValueError(_APPEARANCE)
            value = definition.get('_data')
            if value is None:
                identifier = 0  # The engine's actual blank image, not a substitute bitmap.
            elif type(value) is self._browser_image:
                identifier = self._browser_image_storage(value, self._browser_image).get('identifier')
            else:
                raise ValueError(_APPEARANCE)
            if type(identifier) is not int or not 0 <= identifier <= (1 << 53) - 1:
                raise ValueError(_APPEARANCE)
            model['parts'].append({'itemId': items[0], 'kind': 'image', 'imageId': identifier})
            return model
        resize, matrix = data.get('_resizemode'), data.get('_shapetrafo')
        pen, outline = data.get('_pensize'), data.get('_outlinewidth')
        mode = state.get('_colormode')
        if (type(resize) is not str or resize not in ('user', 'auto', 'noresize') or
                type(matrix) is not tuple or len(matrix) != 4 or
                any(not _presentation_number(value, self._limit) for value in matrix) or
                not _presentation_number(pen, 4096) or pen < 0 or
                not _presentation_number(outline, 4096) or outline < 0 or
                type(mode) not in (bool, int, float) or mode not in (1.0, 255)):
            raise ValueError(_APPEARANCE)
        pen, outline = float(pen), float(outline)
        remaining = point_limit

        def polygon(value):
            nonlocal remaining
            if type(value) not in (tuple, list) or len(value) > remaining:
                raise ValueError(_APPEARANCE)
            remaining -= len(value)
            result = []
            for point in value:
                if type(point) in (tuple, self._vector):
                    size, get = tuple.__len__, self._vector_item
                elif type(point) is list:
                    size, get = list.__len__, list.__getitem__
                else:
                    raise ValueError(_APPEARANCE)
                if size(point) != 2:
                    raise ValueError(_APPEARANCE)
                x, y = get(point, 0), get(point, 1)
                if not _presentation_number(x, 10_000_000) or not _presentation_number(y, 10_000_000):
                    raise ValueError(_APPEARANCE)
                result.append((x, y))
            return tuple(result)

        def color(value):
            if type(value) is str:
                if len(value) > 128:
                    raise ValueError(_APPEARANCE)
            elif type(value) in (tuple, list):
                if len(value) != 3 or any(not _presentation_number(channel, 256) for channel in value):
                    raise ValueError(_APPEARANCE)
                value = tuple(value)
            else:
                raise ValueError(_APPEARANCE)
            resolved = self._color(self._shape_color(value, mode, self._graphics_error))
            if type(resolved) is not str or len(resolved) > 128:
                raise ValueError(_APPEARANCE)
            return resolved

        def add(item, points, fill, edge, width, compound):
            local = self._polygon(polygon(points), resize, matrix, pen, compound)
            # Same engine geometry at model origin/east, not a fake object or a temporary
            # change of the actual turtle's pose. Turtle's backend converts y up to canvas y down.
            local = self._polygon_pose(local, (0, 0), (1, 0), 1, 1)
            canvas = []
            for x, y in local:
                if not _number(x, self._limit) or not _number(y, self._limit):
                    raise ValueError(_APPEARANCE)
                canvas.append([x, -y])
            model['parts'].append({'itemId': item, 'kind': 'polygon', 'points': canvas,
                                   'fill': color(fill), 'outline': color(edge), 'width': width})

        try:
            if kind == 'polygon' and len(items) == 1:
                width = 1 if resize == 'noresize' else pen if resize == 'auto' else outline
                add(items[0], definition.get('_data'), data.get('_fillcolor'),
                    data.get('_pencolor'), width, False)
            elif kind == 'compound':
                components = definition.get('_data')
                if type(components) not in (list, tuple) or len(components) < len(items):
                    raise ValueError(_APPEARANCE)
                for item, component in zip(items, components):
                    if type(component) not in (list, tuple) or len(component) != 3:
                        raise ValueError(_APPEARANCE)
                    add(item, component[0], component[1], component[2], outline, True)
            else:
                raise ValueError(_APPEARANCE)
        except (KeyError, TypeError, OverflowError, ZeroDivisionError, self._graphics_error):
            raise ValueError(_APPEARANCE) from None
        return model

    def present(self, reference):
        """Settle the real source frame without calling subclass getters or event handlers.

        Safe to call before the Frame asks to adopt: this is only graphics publication. The
        reference remains unclaimed until the owner receives the actual native adoption ACK.
        """
        obj, data, items, position, _ = self._resolve(reference)
        screen = self._screen()
        if screen is None:
            raise ValueError(_STALE)
        state = self._screen_storage(screen, type(screen))
        shown = data.get('_shown')
        if type(shown) not in (bool, int, float) or shown not in (False, True):
            raise ValueError(_APPEARANCE)
        self._present_native(state, id(obj), position, items, bool(shown))

    def apply_pose(self, reference, x, y, qz, qw):
        """Apply a validated native 2D pose without animation, drawing, pen or undo effects.

        Coordinates are Turtle units, y up. The caller converts from the kernel using the
        engine's presentation contract. This component deliberately owns no scale fallback.
        Renderer adoption and eventual drawing must finish before callbacks are dispatched.
        """
        # An appearance epoch is not an actor generation. A new costume invalidates
        # the old visual snapshot, but cannot stop confirmed poses of this same live object.
        _, data, _, _, _ = self._resolve(reference, appearance=False)
        if (not _number(x, self._limit) or not _number(y, self._limit) or
                not _number(qz, 1) or not _number(qw, 1)):
            raise ValueError(_POSE)
        # q and -q have the same heading. Normalize only the presentation direction;
        # never alter the authoritative state or infer physics from a picture.
        norm = qz * qz + qw * qw
        if not 1 - 1e-6 <= norm <= 1 + 1e-6:
            raise ValueError(_POSE)
        position = self._new_vector(self._vector, (x, y))
        orientation = self._new_vector(
            self._vector, ((qw * qw - qz * qz) / norm, 2 * qz * qw / norm))
        data['_position'] = position
        data['_orient'] = orientation


class TurtleNativeEngine:
    """Capture the installed engine before author code, without creating a screen.

    A real screen can appear later in the program. Each references() call owns an independent
    claim lifetime, while its classes/helpers remain the ones captured by the execution owner.
    This snapshot is not room admission and never resolves an object by an author's id field.
    """
    def __init__(self, module, *, coordinate_limit, binding_limit):
        if (type(coordinate_limit) not in (int, float) or
                not 0 < coordinate_limit <= (1 << 53) - 1):
            raise ValueError(_POSE)
        if type(binding_limit) is not int or binding_limit <= 0:
            raise ValueError('O motor não forneceu o limite das suas referências.')
        self._binding_limit = binding_limit
        self._raw = module.RawTurtle
        self._class_mro = type.__dict__['__mro__'].__get__
        self._class_dict = type.__dict__['__dict__'].__get__
        self._function = types.FunctionType
        self._method_wrappers = (staticmethod, classmethod)
        self._image = module._TurtleImage
        self._vector = module.Vec2D
        self._new_vector = tuple.__new__
        self._vector_item = tuple.__getitem__
        self._vector_size = tuple.__len__
        self._object_storage = _storage_descriptor(self._raw)
        self._screen_storage = _storage_descriptor(module.TurtleScreen)
        self._image_storage = _storage_descriptor(self._image)
        self._shape = module.Shape
        self._shape_storage = _storage_descriptor(self._shape)
        self._browser_image = module.BrowserImage
        self._browser_image_storage = _storage_descriptor(self._browser_image)
        self._polygon = module._native_shape_polygon
        self._polygon_pose = module._native_shape_pose
        self._shape_color = module._native_shape_color
        self._graphics_error = module.TurtleGraphicsError
        provided_backend = sys.modules[module.TurtleScreenBase.__module__]
        self._present_native = provided_backend._present_native_turtle
        self._screens = provided_backend._screens.__iter__
        self._seen_screen = False
        self._color = provided_backend.color
        self._max_source_points = provided_backend.LIMITS['points']
        self._max_source_parts = provided_backend.LIMITS['operations']
        self._screen_class = module.TurtleScreen
        self._limit = coordinate_limit
        # Capture the constructor now as well; later writes to the learner module cannot
        # replace the owner factory. The tuple only contains the owner's private definitions.
        self._definition = tuple(vars(self).items())
        self._new_references = TurtleNativeReferences._from_engine

    def references(self, screen):
        return self._new_references(self._definition, screen)


    def screen_for(self, obj):
        """Resolve the actual engine screen without executing subclass accessors."""
        if not issubclass(type(obj), self._raw):
            raise ValueError(_INVALID)
        data = self._object_storage(obj, type(obj))
        if type(data) is not dict:
            raise ValueError(_STALE)
        screen = data.get('screen')
        if not issubclass(type(screen), self._screen_class):
            raise ValueError(_STALE)
        state = self._screen_storage(screen, type(screen))
        if type(state) is not dict or state.get('_closed') is not False:
            raise ValueError(_STALE)
        return screen

    def execution_state(self):
        """Actual screen lifetime/update scope, never an author's virtual method."""
        opened, seen, updating = False, False, False
        for screen in self._screens():
            if not issubclass(type(screen), self._screen_class):
                continue
            state = self._screen_storage(screen, type(screen))
            if type(state) is not dict or type(state.get('_closed')) is not bool:
                raise ValueError(_STALE)
            depth = state.get('_activity_update_depth')
            if type(depth) is not int or depth < 0:
                raise ValueError(_STALE)
            seen = True
            if not state['_closed']:
                opened = True
                updating = updating or depth > 0
        self._seen_screen = self._seen_screen or seen
        return (not self._seen_screen or opened), updating


    def is_constructing(self, frame):
        code = frame.f_code
        if code.co_argcount:
            receiver = frame.f_locals.get(code.co_varnames[0])
        elif code.co_flags & 4:  # CO_VARARGS: __init__(*args) is also a real constructor.
            arguments = frame.f_locals.get(code.co_varnames[code.co_kwonlyargcount])
            receiver = arguments[0] if type(arguments) is tuple and arguments else None
        else:
            return False
        cls = receiver if issubclass(type(receiver), type) else type(receiver)
        if not any(issubclass(cls, base) for base in (self._raw, self._screen_class, self._image)):
            return False
        for base in self._class_mro(cls, type(cls)):
            definition = self._class_dict(base, type(base))
            for name in ('__init__', '__new__'):
                method = definition.get(name)
                if type(method) in self._method_wrappers:
                    method = method.__func__
                if type(method) is self._function and method.__code__ is code:
                    return True
        return False
