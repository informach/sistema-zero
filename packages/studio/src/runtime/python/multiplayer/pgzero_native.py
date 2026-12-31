"""Owner-only access to the real Pygame Zero Actors. No renderer or authority is invented here."""
import types
from math import atan2, pi
from weakref import ref as _weak_reference


_INVALID = 'Escolha um Actor desta execução para participar da partida.'
_STALE = 'Este Actor mudou ou não está mais disponível nesta execução.'
_POSE = 'A posição confirmada deste Actor não confere.'
_SCREEN = 'O tamanho da tela do jogo não confere (WIDTH e HEIGHT).'
_LOCKED = 'Este personagem participa da partida. Use uma ação do Multiplayer para movê-lo.'
# The largest window Pygame Zero opens in the Studio (pgzero.game.MAX_SIZE).
_MAX_SCREEN = (1920, 1080)


def _number(value, bound):
    # Bound before conversion: enormous Python integers must not overflow float().
    return type(value) in (int, float) and -bound <= value <= bound


def _storage_descriptor(cls):
    # Capture the trusted base descriptor, never an author's __dict__ property.
    for base in cls.__mro__:
        candidate = vars(base).get('__dict__')
        if type(candidate) is types.GetSetDescriptorType:
            return candidate.__get__
    raise TypeError('O motor não forneceu acesso às suas referências reais.')


def _slot(cls, name):
    # A __slots__ member of the engine's own class, read without __getattr__.
    member = vars(cls).get(name)
    if type(member) is not types.MemberDescriptorType:
        raise TypeError('O motor não forneceu acesso às suas referências reais.')
    return member.__get__


class _Reference:
    __slots__ = ('object', 'image', 'owner')

    def __init__(self, owner, obj, image):
        self.owner = owner
        self.object = _weak_reference(obj)
        self.image = image


class PgzeroNativeReferences:
    """Native identity/pose component only, not an admitted multiplayer controller.

    The owner supplies the actual installed Pygame Zero modules before author code. Capturing
    exposes no Python object to JavaScript, paints no replica and authorizes no play. Pygame
    Zero draws in immediate mode: the bound Actor leaves the child's frame through the engine's
    own draw guard, and the match layer shows its image at the confirmed pose. Pygame Zero calls
    draw() only when something may have changed, so a new claim or a confirmed pose that moves
    the Actor asks the game loop for a frame (what the child draws at the pose follows it).
    """
    def __init__(self, engine):
        for key, value in engine._definition:
            object.__setattr__(self, key, value)
        self._claimed = {}
        self._closed = False

    def revoke(self):
        self._closed = True
        self._claimed.clear()

    def claim(self, reference):
        """The owner calls this only after the real renderer has acknowledged adoption."""
        obj = self._resolve(reference)[0]
        for identifier, previous in tuple(self._claimed.items()):
            if previous.object() is None:
                del self._claimed[identifier]
        identifier = id(obj)
        previous = self._claimed.get(identifier)
        if previous is reference:
            return
        if previous is not None or len(self._claimed) >= self._binding_limit:
            raise ValueError('Este Actor não pode receber outro vínculo da partida.')
        self._claimed[identifier] = reference
        # The Actor leaves the child's drawing from now on: the screen must be drawn again.
        self._request_redraw()

    def release(self, reference):
        # Cleanup must work even when the Actor changed its image or was collected.
        if type(reference) is not _Reference or reference.owner is not self:
            raise ValueError(_INVALID)
        for identifier, current in tuple(self._claimed.items()):
            if current is reference:
                del self._claimed[identifier]
                return

    def claimed(self, obj):
        """Exact identity only: no author __eq__/__hash__ runs for an arbitrary drawn object."""
        if self._closed:
            return False
        reference = self._claimed.get(id(obj))
        return reference is not None and reference.object() is obj

    def guard_local_motion(self, obj):
        """A didactic guard for the public Actor API, not a Python security boundary."""
        if self.claimed(obj):
            raise RuntimeError(_LOCKED)

    def _read(self, obj):
        if self._closed or not issubclass(type(obj), self._actor):
            raise ValueError(_INVALID)
        # The descriptors below bypass a subclass's __getattr__, __dict__ and __eq__.
        data = self._object_storage(obj, type(obj))
        if type(data) is not dict:
            raise ValueError(_STALE)
        rect = data.get('_rect')
        original = data.get('_orig_surf')
        if type(rect) is not self._rect or type(original) is not self._surface:
            raise ValueError(_STALE)
        identifier, path = self._surface_id(original), self._surface_path(original)
        if (type(identifier) is not int or not 1 <= identifier <= self._max_images or
                type(path) is not str or self._registered.get(path) != identifier):
            raise ValueError(_STALE)
        return data, rect, original, identifier

    def capture(self, obj):
        _, _, original, _ = self._read(obj)
        return _Reference(self, obj, original)

    def _resolve(self, reference, *, appearance=True):
        if type(reference) is not _Reference or reference.owner is not self:
            raise ValueError(_INVALID)
        obj = reference.object()
        if obj is None:
            raise ValueError(_STALE)
        data, rect, original, identifier = self._read(obj)
        if appearance and original is not reference.image:
            raise ValueError(_STALE)
        return obj, data, rect, original, identifier

    def appearance(self, reference):
        """Fresh primitive values only, never a native object or a callback crossing FFI."""
        obj, _, _, _, identifier = self._resolve(reference)
        return {'actorId': id(obj), 'imageId': identifier}

    def _screen_size(self):
        # The open screen once the game loop started, else the program's WIDTH/HEIGHT like
        # Pygame Zero reads them. Plain dict lookups: no author property or getter runs.
        screen = self._game_values.get('screen')
        if screen is not None:
            if type(screen) is not self._screen:
                raise ValueError(_SCREEN)
            state = self._screen_storage(screen, type(screen))
            width, height = state.get('width'), state.get('height')
        else:
            width = self._main_values.get('WIDTH', 800)
            height = self._main_values.get('HEIGHT', 600)
        if (not _number(width, 1 << 20) or not _number(height, 1 << 20) or
                not 1 <= width <= _MAX_SCREEN[0] or not 1 <= height <= _MAX_SCREEN[1]):
            raise ValueError(_SCREEN)
        return int(width), int(height)

    def apply_pose(self, reference, x, y, qz, qw):
        """Write a validated confirmed pose without animation, drawing or author setters.

        x/y are Pygame Zero pixels from the screen center, y down (the bridge's convention);
        the rotation is the kernel's z/w quaternion, counter-clockwise like ``Actor.angle``.
        A new image invalidates the visual snapshot only, never the confirmed pose.
        """
        _, data, rect, original, _ = self._resolve(reference, appearance=False)
        if (not _number(x, self._limit) or not _number(y, self._limit) or
                not _number(qz, 1) or not _number(qw, 1)):
            raise ValueError(_POSE)
        norm = qz * qz + qw * qw
        if not 1 - 1e-6 <= norm <= 1 + 1e-6:
            raise ValueError(_POSE)
        # The same presentation angle the match layer draws (-180 to 180, two decimals).
        if qz == 0:
            angle = 0.0
        else:
            degrees = 2 * atan2(qz, qw) * 180 / pi
            angle = round((((degrees + 180) % 360) + 360) % 360 - 180, 2) + 0.0
        width, height = self._screen_size()
        anchor = data.get('_untransformed_anchor')
        if (type(anchor) is not tuple or len(anchor) != 2 or
                any(not _number(value, 1 << 20) for value in anchor)):
            raise ValueError(_STALE)
        surface = self._rotate(original, angle)
        if type(surface) not in (self._surface, self._rotated):
            raise ValueError(_STALE)
        size_w, size_h = surface.get_size()
        base_w, base_h = original.get_size()
        rotated = self._transform_anchor(anchor[0], anchor[1], base_w, base_h, angle)
        rect_data = self._rect_storage(rect, type(rect))
        if type(rect_data) is not dict:
            raise ValueError(_STALE)
        center_x, center_y = width / 2 + x, height / 2 + y
        left, top = center_x - rotated[0], center_y - rotated[1]
        before = (data.get('_angle'), rect_data.get('x'), rect_data.get('y'),
                  rect_data.get('w'), rect_data.get('h'))
        # Exact numbers only: a value the author planted never runs its own __ne__ here.
        moved = any(type(old) not in (int, float) or old != new
                    for old, new in zip(before, (angle, left, top, size_w, size_h)))
        data['_angle'] = angle
        data['_surf'] = surface
        data['_anchor'] = (rotated[0], rotated[1])
        rect_data['w'], rect_data['h'] = size_w, size_h
        rect_data['x'], rect_data['y'] = left, top
        if moved:
            # Like an input event: Pygame Zero calls draw() again, with the Actor at the pose.
            self._request_redraw()


class PgzeroNativeEngine:
    """Capture the installed engine before author code, without creating a screen.

    Each references() call owns an independent claim lifetime, while its classes/helpers remain
    the ones captured by the execution owner. This snapshot is not room admission and never
    resolves an object by an author's id field or name.
    """
    def __init__(self, actor_module, sz_module, game_module, screen_module, main, *,
                 coordinate_limit, binding_limit):
        if (type(coordinate_limit) not in (int, float) or
                not 0 < coordinate_limit <= (1 << 53) - 1):
            raise ValueError(_POSE)
        if type(binding_limit) is not int or binding_limit <= 0:
            raise ValueError('O motor não forneceu o limite das suas referências.')
        self._binding_limit = binding_limit
        self._limit = coordinate_limit
        self._actor = actor_module.Actor
        self._rect = actor_module.rect.ZRect
        self._transform_anchor = actor_module.transform_anchor
        self._object_storage = _storage_descriptor(self._actor)
        self._rect_storage = _storage_descriptor(self._rect)
        self._surface = sz_module.Surface
        self._rotated = sz_module._Rotated
        self._surface_id = _slot(self._surface, '_id')
        self._surface_path = _slot(self._surface, '_path')
        self._rotate = sz_module.rotate
        # The game loop's own request, captured before author code (no author callable runs).
        self._request_redraw = sz_module.request_redraw
        # The registry object itself (path -> id), not whatever the module attribute names later.
        self._registered = sz_module._images.ids
        self._max_images = sz_module.MAX_IMAGES
        if (not isinstance(main, types.ModuleType) or
                not isinstance(game_module, types.ModuleType)):
            raise TypeError('O motor não forneceu acesso às suas referências reais.')
        # A module keeps the same namespace dict for its whole life: read it, never attributes.
        self._game_values = types.ModuleType.__dict__['__dict__'].__get__(game_module)
        self._main_values = types.ModuleType.__dict__['__dict__'].__get__(main)
        self._screen = screen_module.Screen
        self._screen_storage = _storage_descriptor(self._screen)
        self._class_mro = type.__dict__['__mro__'].__get__
        self._class_dict = type.__dict__['__dict__'].__get__
        self._function = types.FunctionType
        self._method_wrappers = (staticmethod, classmethod)
        if (type(self._registered) is not dict or type(self._max_images) is not int or
                type(self._game_values) is not dict or type(self._main_values) is not dict):
            raise TypeError('O motor não forneceu acesso às suas referências reais.')
        # Capture the constructor now as well; later writes to the learner modules cannot
        # replace the owner factory. The tuple only contains the owner's private definitions.
        self._definition = tuple(vars(self).items())

    def references(self):
        return PgzeroNativeReferences(self)

    def is_constructing(self, frame):
        """An Actor still in its own constructor (or a subclass's) is not a safe point."""
        code = frame.f_code
        if code.co_argcount:
            receiver = frame.f_locals.get(code.co_varnames[0])
        elif code.co_flags & 4:  # CO_VARARGS: __init__(*args) is also a real constructor.
            arguments = frame.f_locals.get(code.co_varnames[code.co_kwonlyargcount])
            receiver = arguments[0] if type(arguments) is tuple and arguments else None
        else:
            return False
        cls = receiver if issubclass(type(receiver), type) else type(receiver)
        if not issubclass(cls, self._actor):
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
