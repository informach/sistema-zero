"""Owner-only access to real browser Turtle objects. No renderer or authority is invented here."""
import types
from weakref import ref as _weak_reference


_INVALID = 'Escolha uma tartaruga desta execução para participar da partida.'
_STALE = 'Esta tartaruga mudou ou não está mais disponível nesta execução.'
_POSE = 'A posição confirmada desta tartaruga não confere.'


def _number(value, bound):
    # Bound before conversion: enormous Python integers must not overflow math.isfinite.
    return type(value) in (int, float) and -bound <= value <= bound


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
        if (type(coordinate_limit) not in (int, float) or
                not 0 < coordinate_limit <= (1 << 53) - 1):
            raise ValueError(_POSE)
        if type(binding_limit) is not int or binding_limit <= 0:
            raise ValueError('O motor não forneceu o limite das suas referências.')
        self._binding_limit = binding_limit
        self._claimed = {}
        self._raw = module.RawTurtle
        self._image = module._TurtleImage
        self._vector = module.Vec2D
        self._new_vector = tuple.__new__
        self._vector_item = tuple.__getitem__
        self._vector_size = tuple.__len__
        self._object_storage = _storage_descriptor(self._raw)
        self._screen_storage = _storage_descriptor(module.TurtleScreen)
        self._image_storage = _storage_descriptor(self._image)
        if not issubclass(type(screen), module.TurtleScreen):
            raise TypeError(_INVALID)
        self._screen = _weak_reference(screen)
        self._limit = coordinate_limit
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
            if not items or len(items) > len(renderer):
                raise ValueError(_STALE)
            items = tuple(items)
        else:
            raise ValueError(_STALE)
        if (not items or len(items) > len(renderer) or
                any(type(item) is not int or item <= 0 or item not in renderer for item in items) or
                len(set(items)) != len(items)):
            raise ValueError(_STALE)
        position, orientation = data.get('_position'), data.get('_orient')
        if (type(position) is not self._vector or type(orientation) is not self._vector or
                self._vector_size(position) != 2 or self._vector_size(orientation) != 2):
            raise ValueError(_STALE)
        position = (self._vector_item(position, 0), self._vector_item(position, 1))
        orientation = (self._vector_item(orientation, 0), self._vector_item(orientation, 1))
        if any(not _number(value, self._limit) for value in position):
            raise ValueError(_POSE)
        if any(not _number(value, 1.000001) for value in orientation):
            raise ValueError(_STALE)
        return data, image, items, position, orientation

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
