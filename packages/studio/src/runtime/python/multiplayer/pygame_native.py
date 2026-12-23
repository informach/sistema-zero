"""Owner-only access to the real pygame-ce Sprites. No renderer or authority is invented here."""
import types
from weakref import ref as _weak_reference


_INVALID = 'Escolha um Sprite desta execução para participar da partida.'
_SHAPE = 'Este Sprite precisa de image (uma Surface) e rect (um Rect) para participar da partida.'
_STALE = 'Este Sprite mudou ou não está mais disponível nesta execução.'
_POSE = 'A posição confirmada deste Sprite não confere.'
_SCREEN = 'Abra a janela do jogo (pygame.display.set_mode) antes de entrar na partida.'
_RECT = 'O rect deste Sprite precisa ser um pygame.Rect ou um pygame.FRect.'
_LOCKED = 'Este personagem participa da partida. Use uma ação do Multiplayer para movê-lo.'
_CLOSED = 'Este Sprite não está mais disponível nesta partida.'
# The controller's message for a retired Sprite (the interpreter passes it on).
CLOSED_MESSAGE = _CLOSED
# The largest window the Studio opens for pygame-ce, with room to spare (_szpygame.MAX_*).
_MAX_SCREEN = 1 << 14
# Where pygame-ce 2.5.7's Sprite properties keep the image and the rect (name-mangled).
_IMAGE_SLOT = '_Sprite__image'
_RECT_SLOT = '_Sprite__rect'
# Every in-place mutator of pygame-ce 2.5.7 Rect/FRect (attribute writes go through __setattr__).
_MUTATORS = ('move_ip', 'inflate_ip', 'scale_by_ip', 'update', 'clamp_ip', 'union_ip',
             'unionall_ip', 'normalize', '__setitem__')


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


def _attribute(cls, name, kind):
    # A getset of the engine's own C type, read without the subclass or an author's override.
    member = vars(cls).get(name)
    if type(member) is not types.GetSetDescriptorType:
        raise TypeError('O motor não forneceu acesso às suas referências reais.')
    return getattr(member, kind)


class _Reference:
    __slots__ = ('object', 'owner')

    def __init__(self, owner, obj):
        self.owner = owner
        self.object = _weak_reference(obj)


class PygameNativeReferences:
    """Native identity/pose component only, not an admitted multiplayer controller.

    The owner supplies the actual installed pygame-ce modules before author code. Capturing
    exposes no Python object to JavaScript, paints no replica and authorizes no play. pygame-ce
    draws in software: the bound Sprite stays in the child's frame, drawn by the game at the
    confirmed pose that this component writes to its rect; the match layer leaves that body out.
    """
    def __init__(self, engine):
        self._engine = engine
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
        if previous is not None or len(self._claimed) >= self._engine._binding_limit:
            raise ValueError('Este Sprite não pode receber outro vínculo da partida.')
        self._claimed[identifier] = reference
        # From now on its rect is locked: local motion raises, the confirmed pose is written.
        self._engine._lock(obj)

    def release(self, reference):
        # Cleanup must work even when the Sprite changed or was collected.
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
        """A didactic guard for the public Sprite/Rect API, not a Python security boundary."""
        if self.claimed(obj):
            raise RuntimeError(_LOCKED)

    def capture(self, obj):
        if self._closed:
            raise ValueError(_INVALID)
        self._engine._read(obj)
        return _Reference(self, obj)

    def _resolve(self, reference):
        if type(reference) is not _Reference or reference.owner is not self or self._closed:
            raise ValueError(_INVALID)
        obj = reference.object()
        if obj is None:
            raise ValueError(_STALE)
        data, rect = self._engine._read(obj)
        return obj, data, rect

    def appearance(self, reference):
        """Fresh primitive values only, never a native object or a callback crossing FFI."""
        obj = self._resolve(reference)[0]
        return {'spriteId': id(obj)}

    def apply_pose(self, reference, x, y, qz, qw):
        """Write a validated confirmed pose to the rect center, without drawing or author setters.

        x/y are pygame-ce pixels from the screen center, y down (the bridge's convention). The
        kernel's z/w rotation is validated only: a pygame-ce Sprite has no angle of its own.
        """
        obj = self._resolve(reference)[0]
        engine = self._engine
        if (not _number(x, engine._limit) or not _number(y, engine._limit) or
                not _number(qz, 1) or not _number(qw, 1)):
            raise ValueError(_POSE)
        norm = qz * qz + qw * qw
        if not 1 - 1e-6 <= norm <= 1 + 1e-6:
            raise ValueError(_POSE)
        width, height = engine._screen_size()
        engine._place(obj, width / 2 + x, height / 2 + y)


class PygameNativeEngine:
    """Capture the installed engine before author code, without creating a screen.

    Each references() call owns an independent claim lifetime, while its classes/helpers remain
    the ones captured by the execution owner. This snapshot is not room admission and never
    resolves an object by an author's id field or name.
    """
    def __init__(self, pygame_module, *, coordinate_limit, binding_limit):
        if (type(coordinate_limit) not in (int, float) or
                not 0 < coordinate_limit <= (1 << 53) - 1):
            raise ValueError(_POSE)
        if type(binding_limit) is not int or binding_limit <= 0:
            raise ValueError('O motor não forneceu o limite das suas referências.')
        if not isinstance(pygame_module, types.ModuleType):
            raise TypeError('O motor não forneceu acesso às suas referências reais.')
        self._binding_limit = binding_limit
        self._limit = coordinate_limit
        self._sprite = pygame_module.sprite.Sprite
        # pygame-ce 2.5.7 keeps a Sprite's image and rect behind its own properties, in the
        # name-mangled slots of the instance dict. A subclass that replaces either property is
        # not read here: what the game draws would not be what this component writes.
        self._image_property = vars(self._sprite).get('image')
        self._rect_property = vars(self._sprite).get('rect')
        if (type(self._image_property) is not property or
                type(self._rect_property) is not property):
            raise TypeError('O motor não forneceu acesso às suas referências reais.')
        self._surface = pygame_module.Surface
        self._surface_size = self._surface.get_size
        # The display module's own function, captured before a program can replace the name.
        self._get_surface = pygame_module.display.get_surface
        self._object_storage = _storage_descriptor(self._sprite)
        self._class_mro = type.__dict__['__mro__'].__get__
        self._class_dict = type.__dict__['__dict__'].__get__
        self._function = types.FunctionType
        self._method_wrappers = (staticmethod, classmethod)
        # Locked rects: same C type, mutators guarded. base -> (locked class, center setter).
        self._kinds = {}
        # pygame.Rect stores integers; pygame.FRect keeps floats.
        self._integer = pygame_module.Rect
        for base in (pygame_module.Rect, pygame_module.FRect):
            setter = _attribute(base, 'center', '__set__')
            self._kinds[base] = (self._locked_class(base), setter)
        self._rect_types = {}
        for base, (locked, _) in self._kinds.items():
            self._rect_types[base] = base
            self._rect_types[locked] = base
        # id(locked rect) -> (rect, weak sprite); id(sprite) -> confirmed center.
        self._locked = {}
        self._centers = {}
        self._motion_state = None

    # -- the didactic lock -------------------------------------------------------------------

    def _locked_class(self, base):
        engine = self
        set_base = base.__setattr__

        def __setattr__(rect, name, value):
            engine._check(rect)
            set_base(rect, name, value)

        namespace = {'__slots__': (), '__module__': base.__module__,
                     '__qualname__': base.__qualname__, '__setattr__': __setattr__}
        for name in _MUTATORS:
            method = getattr(base, name, None)
            if method is None:
                continue

            def guarded(rect, *args, _method=method, **kwargs):
                engine._check(rect)
                return _method(rect, *args, **kwargs)

            guarded.__name__ = name
            namespace[name] = guarded
        return type(base.__name__, (base,), namespace)

    def install(self, motion_state):
        """Once per execution, before author code: the controller says which Sprite is bound.

        ``motion_state(sprite)`` answers 'free', 'bound' or 'retired'. Assigning a new rect to a
        bound Sprite keeps the confirmed center (the size may change, like a new image); a
        retired one refuses. This is a didactic lock: the confirmed pose is written again
        before the next frame anyway.
        """
        if self._motion_state is not None or not callable(motion_state):
            raise RuntimeError('A trava desta partida não pode ser substituída.')
        sprite = self._sprite
        original = self._rect_property
        if (vars(sprite).get('rect') is not original or original.fset is None or
                getattr(original.fset, '_sz_multiplayer_lock', False)):
            raise RuntimeError('O Sprite do pygame-ce não pode ser preparado para a partida.')
        self._motion_state = motion_state
        engine = self
        store = original.fset

        def rect(obj, value):
            store(obj, engine._assigned(obj, value))

        rect._sz_multiplayer_lock = True

        guarded = property(original.fget, rect, original.fdel, original.__doc__)
        sprite.rect = guarded
        self._rect_property = guarded

    def _state(self, obj):
        motion_state = self._motion_state
        return 'free' if motion_state is None else motion_state(obj)

    def _check(self, rect):
        entry = self._locked.get(id(rect))
        if entry is None or entry[0] is not rect:
            return
        obj = entry[1]()
        if obj is None:
            return
        data = self._object_storage(obj, type(obj))
        if type(data) is not dict or data.get(_RECT_SLOT) is not rect:
            return  # an old rect of this Sprite (or a copy): plain data now
        state = self._state(obj)
        if state == 'bound':
            raise RuntimeError(_LOCKED)
        if state == 'retired':
            raise RuntimeError(_CLOSED)

    def _assigned(self, obj, value):
        state = self._state(obj)
        if state == 'retired':
            raise RuntimeError(_CLOSED)
        if state != 'bound':
            return value
        return self._locked_copy(obj, value)

    def _locked_copy(self, obj, value):
        base = self._rect_types.get(type(value))
        if base is None:
            raise TypeError(_RECT)
        locked, setter = self._kinds[base]
        rect = locked(value)
        center = self._centers.get(id(obj))
        if center is not None:
            setter(rect, self._center(base, *center))
        for key, (_, owner) in tuple(self._locked.items()):
            if owner() is None or owner() is obj:
                del self._locked[key]
        self._locked[id(rect)] = (rect, _weak_reference(obj))
        return rect

    def _center(self, base, x, y):
        return (round(x), round(y)) if base is self._integer else (x, y)

    def _lock(self, obj):
        data, rect = self._read(obj)
        entry = self._locked.get(id(rect))
        if entry is not None and entry[0] is rect and entry[1]() is obj:
            return rect
        rect = self._locked_copy(obj, rect)
        data[_RECT_SLOT] = rect
        return rect

    def _place(self, obj, x, y):
        rect = self._lock(obj)
        base = self._rect_types[type(rect)]
        setter = self._kinds[base][1]
        self._centers[id(obj)] = (x, y)
        setter(rect, self._center(base, x, y))

    # -- reading ----------------------------------------------------------------------------

    def _read(self, obj):
        cls = type(obj)
        if not issubclass(cls, self._sprite):
            raise ValueError(_INVALID)
        if (self._class_attribute(cls, 'rect') is not self._rect_property or
                self._class_attribute(cls, 'image') is not self._image_property):
            raise ValueError(_SHAPE)
        # The descriptor below bypasses a subclass's __getattr__, __dict__ and __eq__.
        data = self._object_storage(obj, cls)
        if type(data) is not dict:
            raise ValueError(_STALE)
        rect, image = data.get(_RECT_SLOT), data.get(_IMAGE_SLOT)
        if type(rect) not in self._rect_types or not issubclass(type(image), self._surface):
            raise ValueError(_SHAPE)
        return data, rect

    def _class_attribute(self, cls, name):
        # The class attribute Python would find, read without a metaclass or an author getattr.
        for base in self._class_mro(cls, type(cls)):
            definition = self._class_dict(base, type(base))
            if name in definition:
                return definition[name]
        return None

    def _screen_size(self):
        screen = self._get_surface()
        if screen is None or type(screen) is not self._surface:
            raise ValueError(_SCREEN)
        width, height = self._surface_size(screen)
        if (not _number(width, _MAX_SCREEN) or not _number(height, _MAX_SCREEN) or
                width < 1 or height < 1):
            raise ValueError(_SCREEN)
        return width, height

    def references(self):
        return PygameNativeReferences(self)

    def is_constructing(self, frame):
        """A Sprite still in its own constructor (or a subclass's) is not a safe point."""
        code = frame.f_code
        if code.co_argcount:
            receiver = frame.f_locals.get(code.co_varnames[0])
        elif code.co_flags & 4:  # CO_VARARGS: __init__(*args) is also a real constructor.
            arguments = frame.f_locals.get(code.co_varnames[code.co_kwonlyargcount])
            receiver = arguments[0] if type(arguments) is tuple and arguments else None
        else:
            return False
        cls = receiver if issubclass(type(receiver), type) else type(receiver)
        if not issubclass(cls, self._sprite):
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
