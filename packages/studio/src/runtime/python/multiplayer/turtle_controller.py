"""Execution-owned native Turtle controller. No game domain or renderer lives in Python."""
import json
import sys
from weakref import ref


_CLOSED = 'Esta tartaruga não está mais disponível nesta partida.'
_INVALID = 'A resposta das referências desta partida não confere.'


class _Capture:
    __slots__ = ('object', 'registry', 'visual', 'pose', 'model', 'token', 'binding', 'retired')

    def __init__(self, obj, registry, reference, model, token):
        self.object = ref(obj)
        self.registry = registry
        self.visual = self.pose = reference
        self.model, self.token = model, token
        self.binding = None
        self.retired = False


class TurtleNativeController:
    """Only the interpreter owns this instance; callbacks are never invoked by the FFI.

    `request` and `status` are the primitive-only facades of the protected Worker owner.
    `wait` is its existing JSPI run_sync boundary. Readiness comes from the actual owner;
    this class neither opens a room nor derives authorization from project metadata.
    """
    def __init__(self, engine, *, request, status, wait, limits):
        keys = {'models', 'parts', 'points', 'chars', 'coordinate'}
        if (not all(callable(method) for method in (request, status, wait)) or
                type(limits) is not dict or set(limits) != keys or
                any(type(limits[key]) is not int or limits[key] <= 0 for key in keys)):
            raise TypeError('O executor não forneceu as referências desta partida.')
        self._limits = dict(limits)
        self._request, self._status, self._wait = request, status, wait
        self._screen_for = engine.screen_for
        self._execution_state = engine.execution_state
        self._constructing = engine.is_constructing
        self._references = engine.references
        self._getframe = sys._getframe
        self._decode = json.loads
        self._encode = json.JSONEncoder(ensure_ascii=False, allow_nan=False, separators=(',', ':')).encode
        self._registries = {}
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
        opened, _ = self._execution_state()
        return opened and self._snapshot()['live']

    def can_dispatch(self):
        if self._closed or self._busy:
            return False
        opened, updating = self._execution_state()
        if not opened or updating:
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
            raise RuntimeError(_CLOSED)
        if set(result) != {'ok', 'token'}:
            raise ValueError(_INVALID)
        return result['token']

    def _model(self, registry, reference):
        raw = self._encode(registry.appearance(reference,
                           point_limit=self._limits['points'], part_limit=self._limits['parts']))
        if len(raw) > self._limits['chars']:
            raise ValueError('A forma desta tartaruga passou do limite da partida.')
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
            raise ValueError(_CLOSED)
        registry = capture.registry
        reference = registry.capture(obj)
        model = self._model(registry, reference)
        if model != capture.model:
            registry.present(reference)
            if self._call({'op': 'refresh', 'token': capture.token, 'source': model}) is not None:
                raise ValueError(_INVALID)
            capture.visual, capture.model = reference, model
            if capture.binding is None:
                capture.pose = reference

    def token_for(self, obj):
        if self._busy or not self.ready():
            raise RuntimeError(_CLOSED)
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
            screen = self._screen_for(obj)
            previous = self._registries.get(id(screen))
            registry = previous[1] if previous is not None and previous[0]() is screen else None
            if registry is None:
                registry = self._references(screen)
                self._registries[id(screen)] = (ref(screen), registry)
            reference = registry.capture(obj)
            model = self._model(registry, reference)
            registry.present(reference)
            token = self._token(self._call({'op': 'capture', 'source': model}))
            if token in self._tokens or not self.ready():
                raise ValueError(_INVALID)
            capture = _Capture(obj, registry, reference, model, token)
            self._objects[id(obj)] = capture
            self._tokens[token] = capture
            return token
        finally:
            self._busy = False

    def synchronize(self):
        """Pure primitive status/pose sync after JSPI: no RPC, drawing or author callbacks."""
        if self._closed:
            raise RuntimeError(_CLOSED)
        state = self._snapshot()
        if not state['live']:
            raise RuntimeError(_CLOSED)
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
                if (set(item) != {'token', 'status', 'entityId', 'generation', 'definitionId', 'x', 'y', 'qz', 'qw'} or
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
                raise ValueError(_CLOSED)
            if capture.object() is None:
                continue
            if capture.binding is None:
                capture.registry.claim(capture.pose)
                capture.binding = binding
            capture.registry.apply_pose(capture.pose, item['x'], item['y'], item['qz'], item['qw'])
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

    def guard_local_motion(self, obj):
        capture = self._objects.get(id(obj))
        if capture is not None and capture.object() is obj:
            if capture.retired:
                raise RuntimeError(_CLOSED)
            capture.registry.guard_local_motion(obj)

    def revoke(self):
        if self._closed:
            return
        self._closed = True
        for _, registry in self._registries.values():
            registry.revoke()
        self._objects.clear()
        self._tokens.clear()
        self._registries.clear()
