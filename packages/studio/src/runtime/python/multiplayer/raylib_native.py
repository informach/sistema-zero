"""Owner-only access to the real pyray structs of the Studio's Raylib. No renderer or authority here.

Raylib has no game objects: a child keeps the character's place in a struct of the module and
draws it every frame (``draw_circle_v(pos, ...)``, ``draw_rectangle_rec(rect, ...)``,
``draw_cube(pos, ...)``). The bound character is that real struct: a ``Vector2`` or a
``Rectangle`` in the Raylib 2D extension, a ``Vector3`` in the Raylib 3D one. The game keeps
drawing it, at the confirmed pose this component writes; the match layer leaves its body out.
"""
import types


_INVALID_2D = 'Escolha um Vector2 ou um Rectangle desta execução para participar da partida.'
_INVALID_3D = 'Escolha um Vector3 desta execução para participar da partida.'
_POSE = 'A posição confirmada deste personagem não confere.'
_SCREEN = 'Abra a janela do jogo (init_window) antes de entrar na partida.'
_LOCKED = 'Este personagem participa da partida. Use uma ação do Multiplayer para movê-lo.'
_CLOSED = 'Este personagem não está mais disponível nesta partida.'
# The controller's message for a retired struct (the interpreter passes it on).
CLOSED_MESSAGE = _CLOSED
# The largest window the Studio's Raylib opens (_core.init_window), with room to spare.
_MAX_SCREEN = 1 << 14
_POSE_2D = ('x', 'y', 'qz', 'qw')
_POSE_3D = ('x', 'y', 'z', 'qx', 'qy', 'qz', 'qw')


def _number(value, bound):
    # Bound before conversion: enormous Python integers must not overflow float().
    return type(value) in (int, float) and -bound <= value <= bound


def _strong(obj):
    # pyray structs keep __slots__ without __weakref__ (as the cffi ones have no weak references):
    # the execution owner holds the captured struct itself, bounded by the binding limit.
    def current():
        return obj
    return current


class _Reference:
    __slots__ = ('object', 'owner')

    def __init__(self, owner, obj):
        self.owner = owner
        self.object = obj


class RaylibNativeReferences:
    """Native identity/pose component only, not an admitted multiplayer controller.

    Capturing exposes no Python object to JavaScript, paints no replica and authorizes no play.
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
        obj = self._resolve(reference)
        identifier = id(obj)
        previous = self._claimed.get(identifier)
        if previous is reference:
            return
        if previous is not None or len(self._claimed) >= self._engine._binding_limit:
            raise ValueError('Este personagem não pode receber outro vínculo da partida.')
        self._claimed[identifier] = reference

    def release(self, reference):
        if type(reference) is not _Reference or reference.owner is not self:
            raise ValueError(self._engine._invalid)
        for identifier, current in tuple(self._claimed.items()):
            if current is reference:
                del self._claimed[identifier]
                return

    def claimed(self, obj):
        """Exact identity only: no author __eq__/__hash__ runs for an arbitrary object."""
        if self._closed:
            return False
        reference = self._claimed.get(id(obj))
        return reference is not None and reference.object is obj

    def guard_local_motion(self, obj):
        """A didactic guard for the public struct API, not a Python security boundary."""
        if self.claimed(obj):
            raise RuntimeError(_LOCKED)

    def capture(self, obj):
        if self._closed:
            raise ValueError(self._engine._invalid)
        self._engine._kind(obj)
        return _Reference(self, obj)

    def _resolve(self, reference):
        if type(reference) is not _Reference or reference.owner is not self or self._closed:
            raise ValueError(self._engine._invalid)
        obj = reference.object
        self._engine._kind(obj)
        return obj

    def appearance(self, reference):
        """Fresh primitive values only, never a native object or a callback crossing FFI."""
        return {'objectId': id(self._resolve(reference))}

    def apply_pose(self, reference, *pose):
        """Write a validated confirmed pose into the struct, without drawing or author setters.

        Raylib 2D: x/y are screen pixels from the window center, y down (the bridge's convention);
        a Rectangle keeps its size and gets its center there. Raylib 3D: x/y/z are world units, y
        up, as the kernel's. The rotation is validated only: a pyray vector has no angle.
        """
        obj = self._resolve(reference)
        self._engine._place(obj, pose)


class RaylibNativeEngine:
    """Capture the installed Studio Raylib before author code, without opening a window.

    ``rt`` and ``structs`` are the module's own ``_szraylib._rt`` and ``_szraylib._structs``;
    ``mode`` is the extension the project installed ('2d' or '3d'). A 2D execution never binds a
    3D struct and the other way round: a handle of one extension is never the other's.
    """
    def __init__(self, rt, structs, mode, *, coordinate_limit, binding_limit):
        if (type(coordinate_limit) not in (int, float) or
                not 0 < coordinate_limit <= (1 << 53) - 1):
            raise ValueError(_POSE)
        if type(binding_limit) is not int or binding_limit <= 0:
            raise ValueError('O motor não forneceu o limite das suas referências.')
        if (not isinstance(rt, types.ModuleType) or not isinstance(structs, types.ModuleType) or
                mode not in ('2d', '3d') or getattr(rt, 'mode', None) != mode):
            raise TypeError('O motor não forneceu acesso às suas referências reais.')
        self._binding_limit = binding_limit
        self._limit = coordinate_limit
        self._mode = mode
        # The module's own window state and float32 rounding, captured before the program runs.
        self._window = rt.window
        self._f32 = structs.f32
        self._set = object.__setattr__
        if mode == '2d':
            self._kinds = (structs.Vector2, structs.Rectangle)
            self._invalid = _INVALID_2D
            self.pose_fields = _POSE_2D
        else:
            self._kinds = (structs.Vector3,)
            self._invalid = _INVALID_3D
            self.pose_fields = _POSE_3D
        for kind in self._kinds:
            if (type(vars(kind).get('__setattr__')) is not types.FunctionType or
                    type(vars(kind).get('_assign')) is not types.FunctionType):
                raise TypeError('O motor não forneceu acesso às suas referências reais.')
        self._motion_state = None

    # The controller keeps the captured struct itself (no weak reference exists for it).
    reference = staticmethod(_strong)

    # -- the didactic lock -------------------------------------------------------------------

    def install(self, motion_state):
        """Once per execution, before author code: the controller says which struct is bound.

        ``motion_state(obj)`` answers 'free', 'bound' or 'retired'. Writing a field of a bound
        struct (``pos.x += 2``) or copying into it (``camera.target = ...`` on a bound view) raises
        a readable error; reading and copying it elsewhere stay free. This is a didactic lock: the
        confirmed pose is written again at the next safe point anyway.
        """
        if self._motion_state is not None or not callable(motion_state):
            raise RuntimeError('A trava desta partida não pode ser substituída.')
        engine = self
        for kind in self._kinds:
            original_set = vars(kind)['__setattr__']
            original_assign = vars(kind)['_assign']
            if (getattr(original_set, '_sz_multiplayer_lock', False) or
                    getattr(original_assign, '_sz_multiplayer_lock', False)):
                raise RuntimeError('O Raylib não pode ser preparado para a partida.')

            def __setattr__(obj, name, value, _original=original_set):
                engine._check(obj)
                _original(obj, name, value)

            def _assign(obj, value, _original=original_assign):
                engine._check(obj)
                _original(obj, value)

            __setattr__._sz_multiplayer_lock = True
            _assign._sz_multiplayer_lock = True
            kind.__setattr__ = __setattr__
            kind._assign = _assign
        self._motion_state = motion_state

    def _check(self, obj):
        motion_state = self._motion_state
        state = 'free' if motion_state is None else motion_state(obj)
        if state == 'bound':
            raise RuntimeError(_LOCKED)
        if state == 'retired':
            raise RuntimeError(_CLOSED)

    # -- reading and writing -------------------------------------------------------------------

    def _kind(self, obj):
        # Exact types only: a subclass could replace the fields the game draws from.
        kind = type(obj)
        if kind not in self._kinds:
            raise ValueError(self._invalid)
        return kind

    def _screen_center(self):
        window = self._window
        width, height = window.width, window.height
        if (not window.open or type(width) is not int or type(height) is not int or
                not 1 <= width <= _MAX_SCREEN or not 1 <= height <= _MAX_SCREEN):
            raise ValueError(_SCREEN)
        return width / 2, height / 2

    def _place(self, obj, pose):
        kind = self._kind(obj)
        limit = self._limit
        fields = self.pose_fields
        if len(pose) != len(fields):
            raise ValueError(_POSE)
        values = dict(zip(fields, pose))
        rotation = [values[name] for name in fields if name.startswith('q')]
        position = [values[name] for name in fields if not name.startswith('q')]
        if (not all(_number(value, limit) for value in position) or
                not all(_number(value, 1) for value in rotation)):
            raise ValueError(_POSE)
        norm = sum(value * value for value in rotation)
        if not 1 - 1e-6 <= norm <= 1 + 1e-6:
            raise ValueError(_POSE)
        f32, store = self._f32, self._set
        if self._mode == '3d':
            store(obj, 'x', f32(values['x']))
            store(obj, 'y', f32(values['y']))
            store(obj, 'z', f32(values['z']))
            return
        if not self._window.open and self._window.closed:
            # close_window(): the game is over, the struct stays where the match left it.
            return
        center_x, center_y = self._screen_center()
        x, y = center_x + values['x'], center_y + values['y']
        if kind is self._kinds[1]:
            # A Rectangle keeps its size; its center goes to the confirmed pose.
            x -= obj.width / 2
            y -= obj.height / 2
        store(obj, 'x', f32(x))
        store(obj, 'y', f32(y))

    def references(self):
        return RaylibNativeReferences(self)

    @staticmethod
    def is_constructing(frame):
        """A pyray struct has no author constructor in between: every checkpoint is safe."""
        return False
