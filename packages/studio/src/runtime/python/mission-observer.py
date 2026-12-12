"""Bounded observations in the disposable learner worker; never grades or receives answers.

The trusted host owns selectors/arguments and compares the returned observations.
This module must not be loaded in Members or used as evidence of renderer state.
"""
import inspect
import json
import math
import unicodedata


def _error(error):
    try:
        text = str(error)
    except BaseException:
        text = type(error).__name__
    # The wire counts UTF-16 code units. At most 900 code points fit even as astral pairs.
    return text[:900] or 'Erro ao observar o programa.'


def _json_value(value):
    remaining = 2000
    active = set()

    def visit(item, depth):
        nonlocal remaining
        remaining -= 1
        if remaining < 0 or depth > 16:
            raise ValueError('O valor observado excede o limite.')
        kind = type(item)
        if item is None or kind is bool:
            return item
        if kind is int:
            if abs(item) > 9007199254740991:
                raise ValueError('O inteiro observado excede a precisão do relatório.')
            return item
        if kind is float:
            if not math.isfinite(item):
                raise ValueError('O valor observado não é finito.')
            return item
        if kind is str:
            if len(item) > 2000:
                raise ValueError('O texto observado excede o limite.')
            return item
        if kind not in (list, tuple, dict):
            raise ValueError('O retorno precisa ser um valor JSON.')
        if id(item) in active:
            raise ValueError('O valor observado contém um ciclo.')
        active.add(id(item))
        try:
            if kind is dict:
                if any(type(key) is not str or len(key) > 2000 for key in item):
                    raise ValueError('As chaves do retorno precisam ser texto dentro do limite.')
                return {key: visit(child, depth + 1) for key, child in item.items()}
            return [visit(child, depth + 1) for child in item]
        finally:
            active.remove(id(item))

    result = visit(value, 0)
    encoded = json.dumps(result, ensure_ascii=False, allow_nan=False)
    if len(encoded.encode('utf-16-le')) > 4000:
        raise ValueError('O valor observado excede o limite do relatório.')
    return result


class _StudioMissionObserver:
    def __init__(self, namespace, load_module=None, await_result=None,
                 requested=None, publish=None, sprite_identity=None, resolve_module=None,
                 pending_module_error=()):
        self._namespace = namespace
        # The adapter resolves only a file in the immutable project snapshot.
        self._load_module = load_module
        self._await_result = await_result
        self._requested = requested
        self._publish = publish
        self._resolve_module = resolve_module
        self._pending_module_error = pending_module_error
        self._sprite_identity = sprite_identity
        self._sprite_handles = {}
        self._observing = False

    def observe(self, probe):
        if probe['type'] in ('projectValue', 'projectFunctionReturns', 'projectSprite'):
            return self.project_observation(probe)
        if probe['type'] == 'functionReturns':
            return self.function_returns(probe)
        if set(probe) != {'type', 'path'}:
            raise ValueError('A sonda de valor possui campos não permitidos.')
        if probe['type'] == 'value':
            return {'type': 'value', 'observed': self.read_value(probe['path'])}
        if probe['type'] == 'sprite':
            try:
                observed = self._sprite_value(True, self._path_value(probe['path']))
            except BaseException as error:
                observed = {'found': False, 'error': _error(error)}
            return {'type': 'sprite', 'observed': observed}
        raise ValueError('Tipo de sonda Python inválido.')

    def _sprite_value(self, found, value, retain=False):
        if self._sprite_identity is None:
            if retain: raise RuntimeError('Esta distribuição não reconhece sprites do projeto.')
            return {'found': False}
        if not found: return {'found': False}
        object_id = self._sprite_identity(value)
        if object_id is None: return {'found': False}
        if type(object_id) is not int or not 0 < object_id <= 9007199254740991:
            raise RuntimeError('O adaptador devolveu uma identidade de sprite inválida.')
        if retain:
            # Retain issued objects for this disposable execution: Python id()
            # must not be reused by another object between observations.
            if object_id in self._sprite_handles:
                if self._sprite_handles[object_id] is not value:
                    raise RuntimeError('A identidade de sprite mudou de objeto.')
            else:
                if len(self._sprite_handles) >= 512:
                    raise RuntimeError('Há identidades de sprite demais nesta execução.')
                self._sprite_handles[object_id] = value
        return {'found': True, 'objectId': object_id}

    def project_observation(self, probe):
        function_probe = probe['type'] == 'projectFunctionReturns'
        fields = {'type', 'address', 'id', 'args'} if function_probe else {'type', 'address'}
        if set(probe) != fields:
            raise ValueError('A sonda não pode conter critérios ou respostas esperadas.')
        if self._resolve_module is None:
            raise RuntimeError('Esta distribuição não confirma instâncias de módulos.')
        # Identity errors deliberately propagate as technical failures. They must
        # never become missing=False / wrong-answer observations for the learner.
        found, value, instances = self._resolve_module(probe['address'], require_callable=function_probe)
        envelope = {'type': probe['type'], 'address': probe['address'], 'instances': instances}
        if probe['type'] == 'projectSprite':
            envelope['observed'] = self._sprite_value(found, value, retain=True)
            return envelope
        if not function_probe:
            try:
                envelope['observed'] = {'found': True, 'value': _json_value(value)} if found else {'found': False}
            except BaseException as error:
                envelope['observed'] = {'found': False, 'error': _error(error)}
            return envelope
        arguments = self._arguments(probe['args'])
        envelope['id'] = probe['id']
        if not found or not callable(value):
            envelope['missing'] = True
        else:
            envelope['cases'] = self._call_cases(value, arguments)
        return envelope

    def checkpoint(self):
        if self._observing or self._requested is None or self._publish is None:
            return
        raw = self._requested()
        if not raw:
            return
        self._observing = True
        try:
            self._publish(json.dumps(self.observe(json.loads(raw)), ensure_ascii=False, allow_nan=False))
        except self._pending_module_error:
            # The trusted registry witnessed initialization, not absence. The
            # host retains this same request until a later checkpoint publishes.
            return
        finally:
            self._observing = False

    def _path_value(self, path):
        parts = path.split('.')
        if not 1 <= len(parts) <= 4 or any(not part.isidentifier() for part in parts):
            raise ValueError('O caminho da observação é inválido.')
        parts = [unicodedata.normalize('NFKC', part) for part in parts]
        value = self._namespace[parts[0]]
        for part in parts[1:]:
            value = value[part] if type(value) is dict else getattr(value, part)
        return value

    def read_value(self, path):
        try:
            return {'found': True, 'value': _json_value(self._path_value(path))}
        except (KeyError, AttributeError):
            return {'found': False}
        except BaseException as error:
            return {'found': False, 'error': _error(error)}

    def function_returns(self, probe):
        if set(probe) - {'id', 'type', 'name', 'module', 'args'}:
            raise ValueError('A sonda não pode conter critérios ou respostas esperadas.')
        name = unicodedata.normalize('NFKC', probe['name'])
        if not name.isidentifier() or len(name) > 100:
            raise ValueError('O nome da função é inválido.')
        arguments = probe['args']
        if type(arguments) is not list or not 1 <= len(arguments) <= 8:
            raise ValueError('A sonda excede o limite de casos.')
        namespace = self._namespace
        try:
            if 'module' in probe:
                if self._load_module is None:
                    raise ValueError('O adaptador não oferece módulos nesta execução.')
                namespace = self._load_module(probe['module'])
            function = namespace.get(name)
        except BaseException as error:
            return {'id': probe['id'], 'type': 'functionReturns',
                    'cases': [{'ok': False, 'error': _error(error)} for _ in arguments]}
        if not callable(function):
            return {'id': probe['id'], 'type': 'functionReturns', 'missing': True}
        return {'id': probe['id'], 'type': 'functionReturns',
                'cases': self._call_cases(function, arguments)}

    @staticmethod
    def _arguments(arguments):
        if type(arguments) is not list or not 1 <= len(arguments) <= 8:
            raise ValueError('A sonda excede o limite de casos.')
        return arguments

    def _call_cases(self, function, arguments):
        outcomes = []
        for args in arguments:
            try:
                if type(args) is not list or len(args) > 6:
                    raise ValueError('Os argumentos excedem o limite.')
                # A function cannot mutate another case or the retained host probe.
                result = function(*[_json_value(arg) for arg in args])
                if inspect.isawaitable(result):
                    if self._await_result is None:
                        if inspect.iscoroutine(result):
                            result.close()
                        raise ValueError('O adaptador não oferece funções assíncronas.')
                    result = self._await_result(result)
                outcomes.append({'ok': True, 'value': _json_value(result)})
            except BaseException as error:
                outcomes.append({'ok': False, 'error': _error(error)})
        return outcomes
