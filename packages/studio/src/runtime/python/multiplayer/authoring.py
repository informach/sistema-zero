"""Execution-provided Python surface. No import hook, network or connection is created here."""
import inspect
import json
import math
import sys
import types

_SAFE_INTEGER = (1 << 53) - 1
_BACKEND_METHODS = frozenset(('query', 'rule', 'request', 'subscribe', 'poll', 'failed'))
_LIMIT_KEYS = frozenset(('json_nodes', 'text_chars', 'depth', 'handlers', 'events', 'wire_chars', 'players'))
_RULE_BUILDERS = ('my_player', 'player_count', 'current_player', 'is_my_turn', 'is_connected',
                  'shared_value', 'team_score', 'for_each_player', 'bind_player', 'spawn_shared',
                  'set_shared', 'set_team', 'set_team_score', 'confirm_point', 'use_player_controls',
                  'start_round', 'end_round', 'pass_turn', 'declare_winner')
_UNAVAILABLE = 'A partida desta execução não está disponível.'
_INVALID_REPLY = 'A resposta da partida não confere. Execute o jogo novamente.'


def _copy_json(value, limits):
    """Own bounded plain data. Never evaluate a custom container or serializer."""
    nodes, text = 0, 0
    ancestors = set()

    def count_text(item):
        nonlocal text
        if len(item) > limits['text_chars'] - text:
            raise ValueError('O texto deste bloco passou do limite da partida.')
        text += len(item.encode('utf-16-le', errors='surrogatepass')) // 2
        if text > limits['text_chars']:
            raise ValueError('O texto deste bloco passou do limite da partida.')

    def visit(item, depth):
        nonlocal nodes
        nodes += 1
        if nodes > limits['json_nodes'] or depth > limits['depth']:
            raise ValueError('Os valores deste bloco passaram do limite da partida.')
        kind = type(item)
        if item is None or kind is bool:
            return item
        if kind is str:
            count_text(item)
            return item
        if kind is int:
            if item < -_SAFE_INTEGER or item > _SAFE_INTEGER:
                raise ValueError('Use um número que a partida consiga representar com precisão.')
            return item
        if kind is float:
            if not math.isfinite(item):
                raise ValueError('Use um número finito neste bloco da partida.')
            return item
        if kind not in (list, tuple, dict):
            raise TypeError('Use apenas números, textos, valores lógicos, listas e dicionários simples.')
        if len(item) > limits['json_nodes'] - nodes:
            raise ValueError('Os valores deste bloco passaram do limite da partida.')
        identity = id(item)
        if identity in ancestors:
            raise ValueError('Uma lista ou dicionário deste bloco contém a si mesmo.')
        ancestors.add(identity)
        try:
            if kind is not dict:
                return [visit(child, depth + 1) for child in item]
            result = {}
            for key, child in item.items():
                if type(key) is not str:
                    raise TypeError('Os nomes do dicionário precisam ser textos.')
                count_text(key)
                result[key] = visit(child, depth + 1)
            return result
        finally:
            ancestors.remove(identity)

    return visit(value, 0)


class _State:
    __slots__ = ('backend', 'wait', 'token_for', 'limits', 'handlers', 'closed', 'dispatching')

    def __init__(self, backend, wait, token_for, limits):
        self.backend = dict(backend)
        self.wait, self.token_for = wait, token_for
        self.limits = dict(limits)
        self.handlers = {}
        self.closed, self.dispatching = False, False

    def live(self):
        if self.closed:
            raise RuntimeError(_UNAVAILABLE)

    def revoke(self):
        self.closed = True
        self.handlers.clear()
        self.backend.clear()
        self.wait = self.token_for = None

    def fail(self, code):
        if not self.closed:
            report = self.backend['failed']
            self.revoke()
            try:
                report(code)
            except BaseException:
                # Cleanup cannot replace the author's original exception or revive a callback.
                pass

    def protocol(self):
        self.fail('protocol')
        raise RuntimeError(_INVALID_REPLY)

    def encode(self, value):
        self.live()
        copied = _copy_json(value, self.limits)
        # ASCII escapes preserve even lone UTF-16 surrogates across the FFI. The actual game
        # budget is rechecked by Core after decoding; this transport has its own bounded size.
        result = json.dumps(copied, ensure_ascii=True, allow_nan=False, separators=(',', ':'))
        if len(result) > self.limits['wire_chars']:
            raise ValueError('Os valores deste bloco passaram do limite de envio da partida.')
        return result

    def reply(self, raw):
        self.live()
        if type(raw) is not str or len(raw) > self.limits['wire_chars']:
            self.protocol()
        try:
            result = json.loads(raw)
        except (ValueError, RecursionError):
            self.protocol()
        if type(result) is not dict or type(result.get('ok')) is not bool:
            self.protocol()
        if result['ok']:
            if set(result) != {'ok', 'value'}:
                self.protocol()
            return result['value']
        if set(result) != {'ok', 'error'} or type(result['error']) is not str:
            self.protocol()
        code = result['error']
        if code == 'invalid':
            raise ValueError('Confira os valores usados neste bloco da partida.')
        if code == 'unavailable':
            self.fail('unavailable')
            raise RuntimeError(_UNAVAILABLE)
        self.protocol()

    def call(self, kind, operation, value):
        payload = self.encode(value)
        method = self.backend[kind]
        waiter = self.wait
        try:
            raw = method(operation, payload)
            if kind == 'request':
                raw = waiter(raw)
        except Exception:
            self.protocol()
        value = self.reply(raw)
        try:
            return _copy_json(value, self.limits)
        except (ValueError, TypeError, RecursionError):
            self.protocol()

    def request(self, operation, arguments):
        self.call('request', operation, arguments)
        # Successful forwarding is not the result of the requested action.
        return None

    def token(self, handle):
        self.live()
        token = self.token_for(handle)
        if (type(token) is not str or not 1 <= len(token) <= 128 or
                any(not ('a' <= c <= 'z' or 'A' <= c <= 'Z' or '0' <= c <= '9' or c in '_-')
                    for c in token)):
            raise TypeError('Use um personagem criado nesta execução da partida.')
        return token

    def decorate(self, operation, subject=None):
        self.live()
        if subject is not None:
            if type(subject) is not str:
                raise TypeError('Use o nome do valor ou objetivo neste bloco.')
            _copy_json(subject, self.limits)

        def register(handler):
            self.live()
            if (not isinstance(handler, (types.FunctionType, types.MethodType, types.BuiltinFunctionType))
                    or inspect.iscoroutinefunction(handler)):
                raise TypeError('Use uma função comum (def) neste evento da partida.')
            if len(self.handlers) >= self.limits['handlers']:
                raise ValueError('Este jogo já acompanha o limite de eventos da partida.')
            handler_id = len(self.handlers) + 1
            try:
                raw = self.backend['subscribe'](operation, subject, handler_id)
            except Exception:
                self.protocol()
            self.reply(raw)
            self.handlers[handler_id] = handler
            return handler

        return register

    def checkpoint(self):
        """Deliver the room events; True when the room changed what the program can read.

        `changed` says a value the queries read (shared values, scores, turn, players, result)
        is new since the last poll; a delivered event may also have changed the game. An engine
        that draws only on a change (Pygame Zero) asks for a frame with it.
        """
        self.live()
        if self.dispatching:
            return False
        try:
            raw = self.backend['poll']()
        except Exception:
            self.protocol()
        value = self.reply(raw)
        if (type(value) is not dict or set(value) != {'events', 'connected', 'changed'} or
                type(value['connected']) is not bool or type(value['events']) is not list or
                type(value['changed']) is not bool):
            self.protocol()
        if not value['connected']:
            self.fail('unavailable')
            raise RuntimeError(_UNAVAILABLE)
        events = value['events']
        if len(events) > self.limits['events']:
            self.fail('events')
            raise RuntimeError('A partida recebeu mais eventos do que este programa consegue acompanhar.')
        # Validate the complete batch before calling any author callback.
        if any(type(item) is not int or item not in self.handlers for item in events):
            self.protocol()
        callbacks = [self.handlers[item] for item in events]
        if not callbacks:
            return value['changed']
        self.dispatching = True
        try:
            for callback in callbacks:
                if self.closed:
                    break
                result = callback()
                if inspect.isawaitable(result):
                    if type(result) is types.CoroutineType:
                        result.close()
                    raise TypeError('Use uma função comum (def) neste evento da partida.')
        except BaseException:
            self.fail('callback')
            raise
        finally:
            self.dispatching = False
        return True


class _Rules:
    __slots__ = ('_state',)

    def __init__(self, state):
        self._state = state

    def __str__(self):
        return 'Regras da partida'

    def configure(self, configuration):
        return self._state.call('rule', 'configure', configuration)

    def action(self, **fields):
        return self._state.call('rule', 'action', fields)

    def define_action_rule(self, **fields):
        return self._state.call('rule', 'define_action_rule', fields)

    def define_shared(self, **fields):
        return self._state.call('rule', 'define_shared', fields)

    def define_objective(self, **fields):
        return self._state.call('rule', 'define_objective', fields)

    def my_player(self, **fields):
        return self._state.call('rule', 'my_player', fields)

    def player_count(self, **fields):
        return self._state.call('rule', 'player_count', fields)

    def current_player(self, **fields):
        return self._state.call('rule', 'current_player', fields)

    def is_my_turn(self, **fields):
        return self._state.call('rule', 'is_my_turn', fields)

    def is_connected(self, **fields):
        return self._state.call('rule', 'is_connected', fields)

    def shared_value(self, **fields):
        return self._state.call('rule', 'shared_value', fields)

    def team_score(self, **fields):
        return self._state.call('rule', 'team_score', fields)

    def for_each_player(self, **fields):
        return self._state.call('rule', 'for_each_player', fields)

    def bind_player(self, **fields):
        return self._state.call('rule', 'bind_player', fields)

    def spawn_shared(self, **fields):
        return self._state.call('rule', 'spawn_shared', fields)

    def set_shared(self, **fields):
        return self._state.call('rule', 'set_shared', fields)

    def set_team(self, **fields):
        return self._state.call('rule', 'set_team', fields)

    def set_team_score(self, **fields):
        return self._state.call('rule', 'set_team_score', fields)

    def confirm_point(self, **fields):
        return self._state.call('rule', 'confirm_point', fields)

    def use_player_controls(self, **fields):
        return self._state.call('rule', 'use_player_controls', fields)

    def start_round(self, **fields):
        return self._state.call('rule', 'start_round', fields)

    def end_round(self, **fields):
        return self._state.call('rule', 'end_round', fields)

    def pass_turn(self, **fields):
        return self._state.call('rule', 'pass_turn', fields)

    def declare_winner(self, **fields):
        return self._state.call('rule', 'declare_winner', fields)


class _Namespace:
    __slots__ = ('_state', '_rules')

    def __init__(self, state):
        self._state, self._rules = state, _Rules(state)

    def __str__(self):
        return 'Multiplayer'

    @property
    def rules(self):
        self._state.live()
        return self._rules

    def my_player(self):
        return self._state.call('query', 'my_player', [])

    def player_count(self):
        return self._state.call('query', 'player_count', [])

    def is_connected(self, player):
        return self._state.call('query', 'is_connected', [player])

    def shared_value(self, field):
        return self._state.call('query', 'shared_value', [field])

    def team_score(self, team):
        return self._state.call('query', 'team_score', [team])

    def current_player(self):
        return self._state.call('query', 'current_player', [])

    def is_my_turn(self):
        return self._state.call('query', 'is_my_turn', [])

    def round_result(self):
        return self._state.call('query', 'round_result', [])

    def for_each_player(self):
        players = self._state.call('query', 'for_each_player', [])
        if (type(players) is not list or len(players) > self._state.limits['players'] or
                any(type(slot) is not int or not 1 <= slot <= self._state.limits['players']
                    for slot in players) or len(set(players)) != len(players)):
            self._state.protocol()
        return tuple(players)

    def request_action(self, action, values):
        return self._state.request('request_action', [action, values])

    def submit_turn(self, action, values):
        return self._state.request('submit_turn', [action, values])

    def bind_player(self, target, player):
        return self._state.request('bind_player', [self._state.token(target), player])

    def use_player_controls(self, target):
        return self._state.request('use_player_controls', [self._state.token(target)])

    def follow_player(self, target):
        return self._state.request('follow_player', [self._state.token(target)])

    def when_started(self):
        return self._state.decorate('when_started')

    def when_player_joined(self):
        return self._state.decorate('when_player_joined')

    def when_player_left(self):
        return self._state.decorate('when_player_left')

    def when_shared_changed(self, field):
        return self._state.decorate('when_shared_changed', field)

    def when_objective_completed(self, objective):
        return self._state.decorate('when_objective_completed', objective)


class _Runtime:
    __slots__ = ('namespace', '_state')

    def __init__(self, state):
        self._state = state
        self.namespace = _Namespace(state)

    def checkpoint(self):
        return self._state.checkpoint()

    def revoke(self):
        self._state.revoke()


def create_multiplayer(backend, wait, token_for, limits):
    """Only the execution owner receives the runtime; the program receives namespace alone.

    A backend double belongs only in unit tests. This factory is never a substitute for the
    admitted SDK, an engine's real reference resolver, or an approved runtime distribution.
    """
    if (type(backend) is not dict or set(backend) != _BACKEND_METHODS or
            any(not callable(method) for method in backend.values()) or
            not callable(wait) or not callable(token_for)):
        raise TypeError('O executor não forneceu a ponte completa da partida.')
    if (type(limits) is not dict or set(limits) != _LIMIT_KEYS or
            any(type(value) is not int or value <= 0 for value in limits.values()) or
            limits['depth'] > sys.getrecursionlimit() // 4):
        raise ValueError('Os limites da partida não conferem.')
    return _Runtime(_State(backend, wait, token_for, limits))
