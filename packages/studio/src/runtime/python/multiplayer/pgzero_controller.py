"""Execution-owned native controller of the Python canvas engines (Pygame Zero, pygame-ce, Raylib).

No game domain or renderer lives in Python.
"""
import json
import sys
from weakref import ref


_CLOSED = 'Este Actor não está mais disponível nesta partida.'
_INVALID = 'A resposta das referências desta partida não confere.'
# The confirmed pose of a 2D engine (pixels and the z/w rotation); Raylib 3D adds z and qx/qy.
_POSE_2D = ('x', 'y', 'qz', 'qw')
_BINDING = frozenset(('token', 'status', 'entityId', 'generation', 'definitionId'))


class _Capture:
    __slots__ = ('object', 'visual', 'pose', 'model', 'token', 'binding', 'retired')

    def __init__(self, obj, reference, model, token, hold=ref):
        self.object = hold(obj)
        self.visual = self.pose = reference
        self.model, self.token = model, token
        self.binding = None
        self.retired = False


class PgzeroNativeController:
    """Only the interpreter owns this instance; callbacks are never invoked by the FFI.

    `request` and `status` are the primitive-only facades of the protected Worker owner.
    `wait` is its existing JSPI run_sync boundary. Readiness comes from the actual owner;
    this class neither opens a room nor derives authorization from project metadata.
    The engine calls `guard_local_motion` and `suppresses_draw` from the real Actor code
    (Pygame Zero) or `motion_state` from the real Sprite/Rect code (pygame-ce, whose engine
    is `pygame_native.PygameNativeEngine`; `closed_message` names its Sprite) or struct code
    (Raylib, `raylib_native.RaylibNativeEngine`). An engine may declare its own confirmed-pose
    fields (`pose_fields`) and how a capture holds its object (`reference`, weak by default).
    """
    def __init__(self, engine, *, request, status, wait, limits, closed_message=_CLOSED):
        keys = {'models', 'chars', 'coordinate'}
        if (not all(callable(method) for method in (request, status, wait)) or
                type(limits) is not dict or set(limits) != keys or
                any(type(limits[key]) is not int or limits[key] <= 0 for key in keys)):
            raise TypeError('O executor não forneceu as referências desta partida.')
        if type(closed_message) is not str or not 0 < len(closed_message) <= 200:
            raise TypeError('O executor não forneceu as referências desta partida.')
        self._closed_message = closed_message
        self._limits = dict(limits)
        self._request, self._status, self._wait = request, status, wait
        self._constructing = engine.is_constructing
        self._registry = engine.references()
        pose_fields = getattr(engine, 'pose_fields', _POSE_2D)
        if (type(pose_fields) is not tuple or not 4 <= len(pose_fields) <= 7 or
                any(type(name) is not str for name in pose_fields) or
                len(set(pose_fields)) != len(pose_fields) or _BINDING & set(pose_fields)):
            raise TypeError('O executor não forneceu as referências desta partida.')
        self._pose_fields = pose_fields
        self._bound_keys = _BINDING | set(pose_fields)
        self._hold = getattr(engine, 'reference', ref)
        if not callable(self._hold):
            raise TypeError('O executor não forneceu as referências desta partida.')
        self._getframe = sys._getframe
        self._decode = json.loads
        self._encode = json.JSONEncoder(ensure_ascii=False, allow_nan=False, separators=(',', ':')).encode
        self._objects = {}
        self._tokens = {}
        self._busy = self._closed = False

    def _snapshot(self):
        raw = self._status()
        if type(raw) is not str or len(raw) > 1024 + self._limits['models'] * 1024:
            raise ValueError(_INVALID)
        state = self._decode(raw)
        if (type(state) is not dict or set(state) != {'version', 'live', 'bindings'} or
                type(state['version']) is not int or state['version'] != 1 or
                type(state['live']) is not bool or type(state['bindings']) is not list or
                len(state['bindings']) > self._limits['models']):
            raise ValueError(_INVALID)
        return state

    def ready(self):
        if self._closed:
            return False
        return self._snapshot()['live']

    def can_dispatch(self):
        if self._closed or self._busy:
            return False
        frame = self._getframe()
        try:
            for _ in range(256):
                if frame is None:
                    return True
                if self._constructing(frame):
                    return False
                frame = frame.f_back
            return False
        finally:
            del frame

    def _call(self, command):
        raw = self._wait(self._request(self._encode(command)))
        if type(raw) is not str or len(raw) > 512:
            raise ValueError(_INVALID)
        result = self._decode(raw)
        if type(result) is not dict or type(result.get('ok')) is not bool:
            raise ValueError(_INVALID)
        if result['ok'] is not True:
            if set(result) != {'ok', 'reason'} or result['reason'] not in ('invalid', 'unavailable'):
                raise ValueError(_INVALID)
            raise RuntimeError(self._closed_message)
        if set(result) != {'ok', 'token'}:
            raise ValueError(_INVALID)
        return result['token']

    def _model(self, reference):
        raw = self._encode(self._registry.appearance(reference))
        if len(raw) > self._limits['chars']:
            raise ValueError('O modelo deste Actor passou do limite da partida.')
        return raw

    @staticmethod
    def _token(value):
        if (type(value) is not str or not 1 <= len(value) <= 128 or
                any(not ('a' <= char <= 'z' or 'A' <= char <= 'Z' or
                         '0' <= char <= '9' or char in '_-') for char in value)):
            raise ValueError(_INVALID)
        return value

    def _refresh(self, capture):
        obj = capture.object()
        if obj is None or capture.retired:
            raise ValueError(self._closed_message)
        reference = self._registry.capture(obj)
        model = self._model(reference)
        if model != capture.model:
            if self._call({'op': 'refresh', 'token': capture.token, 'source': model}) is not None:
                raise ValueError(_INVALID)
            capture.visual, capture.model = reference, model
            if capture.binding is None:
                capture.pose = reference

    def token_for(self, obj):
        if self._busy or not self.ready():
            raise RuntimeError(self._closed_message)
        self._busy = True
        try:
            self.synchronize()
            capture = self._objects.get(id(obj))
            if capture is not None and capture.object() is obj:
                self._refresh(capture)
                return capture.token
            self._prune()
            if len(self._tokens) >= self._limits['models']:
                raise ValueError('Esta partida chegou ao limite de personagens.')
            reference = self._registry.capture(obj)
            model = self._model(reference)
            token = self._token(self._call({'op': 'capture', 'source': model}))
            if token in self._tokens or not self.ready():
                raise ValueError(_INVALID)
            capture = _Capture(obj, reference, model, token, self._hold)
            self._objects[id(obj)] = capture
            self._tokens[token] = capture
            return token
        finally:
            self._busy = False

    def synchronize(self):
        """Pure primitive status/pose sync after JSPI: no RPC, drawing or author callbacks."""
        if self._closed:
            raise RuntimeError(self._closed_message)
        state = self._snapshot()
        if not state['live']:
            raise RuntimeError(self._closed_message)
        seen = set()
        for item in state['bindings']:
            if type(item) is not dict:
                raise ValueError(_INVALID)
            token = self._token(item.get('token'))
            if token in seen:
                raise ValueError(_INVALID)
            seen.add(token)
            kind = item.get('status')
            if kind in ('captured', 'revoked'):
                if set(item) != {'token', 'status'}:
                    raise ValueError(_INVALID)
            elif kind == 'bound':
                if (set(item) != self._bound_keys or
                        any(type(item[key]) is not int or not 0 < item[key] <= (1 << 53) - 1
                            for key in ('entityId', 'generation')) or
                        type(item['definitionId']) is not str or not 1 <= len(item['definitionId']) <= 128):
                    raise ValueError(_INVALID)
            else:
                raise ValueError(_INVALID)
            capture = self._tokens.get(token)
            if capture is None:
                raise ValueError(_INVALID)
            if kind != 'bound':
                if kind == 'revoked' or capture.binding is not None:
                    capture.retired = True
                continue
            binding = (item['entityId'], item['generation'], item['definitionId'])
            if capture.retired or capture.binding is not None and capture.binding != binding:
                raise ValueError(self._closed_message)
            if capture.object() is None:
                continue
            if capture.binding is None:
                self._registry.claim(capture.pose)
                capture.binding = binding
            self._registry.apply_pose(capture.pose, *(item[name] for name in self._pose_fields))
        for token, capture in self._tokens.items():
            if token not in seen:
                capture.retired = True
        return None

    def _prune(self):
        for token, capture in tuple(self._tokens.items()):
            if capture.object() is None and capture.binding is None:
                if self._call({'op': 'release', 'token': token}) is not None:
                    raise ValueError(_INVALID)
                del self._tokens[token]
                for identifier, current in tuple(self._objects.items()):
                    if current is capture:
                        del self._objects[identifier]

    def checkpoint(self):
        if not self.ready():
            return
        self.synchronize()
        if not self.can_dispatch():
            return
        self._busy = True
        try:
            self._prune()
            for capture in tuple(self._tokens.values()):
                if capture.object() is not None and not capture.retired:
                    self._refresh(capture)
            self.synchronize()
        finally:
            self._busy = False

    def _bound(self, obj):
        capture = self._objects.get(id(obj))
        if capture is not None and capture.object() is obj and capture.binding is not None:
            return capture
        return None

    def guard_local_motion(self, obj):
        capture = self._bound(obj)
        if capture is None:
            return
        if capture.retired:
            raise RuntimeError(self._closed_message)
        self._registry.guard_local_motion(obj)

    def motion_state(self, obj):
        """'free', 'bound' or 'retired', for an engine whose lock lives outside the object."""
        capture = self._bound(obj)
        if capture is None:
            return 'free'
        return 'retired' if capture.retired else 'bound'

    def suppresses_draw(self, obj):
        """A bound Actor is shown by the match layer; a retired one never returns to local drawing."""
        return self._bound(obj) is not None

    def revoke(self):
        if self._closed:
            return
        self._closed = True
        self._registry.revoke()
        # Terminal, like the adopted Turtle items: a bound Actor never returns to local drawing
        # and cannot move again in this execution. Unbound captures are simply forgotten.
        for identifier, capture in tuple(self._objects.items()):
            if capture.binding is None:
                del self._objects[identifier]
            else:
                capture.retired = True
        self._tokens.clear()
