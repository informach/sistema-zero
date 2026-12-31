"""Unit contract only. The backend double is not a browser runtime or a server proof."""
import gc
import json
import pathlib
import sys
import traceback
import unittest
import weakref

SOURCE = pathlib.Path(__file__).resolve().parents[1] / 'authoring.py'
provided = {'__name__': '_multiplayer_unit_contract'}
exec(compile(SOURCE.read_text(encoding='utf-8'), str(SOURCE), 'exec'), provided)
create = provided['create_multiplayer']
LIMITS = {'json_nodes': 40000, 'text_chars': 262144, 'depth': 64,
          'handlers': 64, 'events': 10512, 'wire_chars': 1572864, 'players': 4}


def ok(value=None):
    return json.dumps({'ok': True, 'value': value}, ensure_ascii=True)


class Deferred:
    def __init__(self, reply, during=None):
        self.reply, self.during = reply, during


class Backend:
    def __init__(self):
        self.calls, self.events, self.failures = [], [], []
        self.started = False
        self.changed = False
        self.next_reply = None
        self.during_wait = None
        self.values = {'my_player': 2, 'player_count': 4, 'is_connected': True,
                       'shared_value': {'kind': 'player', 'slot': 2}, 'team_score': 7,
                       'current_player': 2, 'is_my_turn': True, 'round_result': None,
                       'for_each_player': [1, 2, 3, 4]}

    def reply(self, value=None):
        if self.next_reply is not None:
            reply, self.next_reply = self.next_reply, None
            return reply
        return ok(value)

    def query(self, operation, raw):
        self.calls.append(('query', operation, json.loads(raw)))
        return self.reply(self.values[operation])

    def rule(self, operation, raw):
        self.calls.append(('rule', operation, json.loads(raw)))
        return self.reply(None if operation in ('configure', 'action', 'define_action_rule', 'define_shared', 'define_objective') else {'kind': 'literal', 'value': 3})

    def request(self, operation, raw):
        self.calls.append(('request', operation, json.loads(raw)))
        return Deferred(self.reply(False), self.during_wait)

    def subscribe(self, operation, subject, handler):
        self.calls.append(('subscribe', operation, subject, handler))
        if operation == 'when_started' and self.started:
            self.events.append(handler)
        return self.reply()

    def poll(self):
        self.calls.append(('poll',))
        self.started = True
        events, self.events = self.events, []
        changed, self.changed = self.changed, False
        return self.reply({'events': events, 'connected': True, 'changed': changed})

    def failed(self, code):
        self.failures.append(code)

    def methods(self):
        return {name: getattr(self, name) for name in
                ('query', 'rule', 'request', 'subscribe', 'poll', 'failed')}


def wait(value):
    if not isinstance(value, Deferred):
        raise AssertionError('Unit wait expected its explicit deferred fixture')
    if value.during:
        value.during()
    return value.reply


class Contract(unittest.TestCase):
    def setUp(self):
        self.backend = Backend()
        self.handles = {}
        self.runtime = create(self.backend.methods(), wait, self.resolve_handle, LIMITS)
        self.sz = self.runtime.namespace

    def resolve_handle(self, value):
        record = self.handles.get(id(value))
        if record is None or record[0] is not value:
            raise TypeError('Use um personagem criado nesta execução.')
        return record[1]

    def test_install_is_inert_and_public_surface_has_no_owner_capabilities(self):
        self.assertEqual(self.backend.calls, [])
        import builtins
        self.assertFalse(hasattr(builtins, 'sz'))
        self.assertNotIn('sz', sys.modules)
        for key in ('context', 'port', 'sink', 'connection', 'initial', 'accept',
                    'start', 'dispose', 'kernel_hash', 'rules_hash'):
            self.assertFalse(hasattr(self.sz, key), key)
        self.assertEqual(str(self.sz), 'Multiplayer')

    def test_queries_use_the_backend_and_return_owned_values(self):
        self.assertEqual(self.sz.my_player(), 2)
        self.assertEqual(self.sz.player_count(), 4)
        self.assertTrue(self.sz.is_connected(3))
        self.assertEqual(self.sz.shared_value('placar'), {'kind': 'player', 'slot': 2})
        self.assertEqual(self.sz.team_score('familia'), 7)
        self.assertEqual(self.sz.current_player(), 2)
        self.assertTrue(self.sz.is_my_turn())
        self.assertIsNone(self.sz.round_result())
        self.assertEqual(tuple(self.sz.for_each_player()), (1, 2, 3, 4))
        value = self.sz.shared_value('placar')
        value['slot'] = 4
        self.assertEqual(self.sz.shared_value('placar')['slot'], 2)

    def test_action_reply_is_forwarding_and_never_an_award(self):
        self.assertIsNone(self.sz.request_action('coletar', [True, 7]))
        self.assertIsNone(self.sz.submit_turn('jogar', []))
        self.assertEqual(self.backend.calls[-2:], [
            ('request', 'request_action', ['coletar', [True, 7]]),
            ('request', 'submit_turn', ['jogar', []]),
        ])

    def test_native_binding_requires_an_explicit_current_engine_reference(self):
        handle = object()
        self.handles[id(handle)] = (handle, 'native_2')
        self.sz.bind_player(handle, 2)
        self.sz.use_player_controls(handle)
        self.sz.follow_player(handle)
        self.assertEqual(self.backend.calls, [
            ('request', 'bind_player', ['native_2', 2]),
            ('request', 'use_player_controls', ['native_2']),
            ('request', 'follow_player', ['native_2']),
        ])
        with self.assertRaises(TypeError):
            self.sz.bind_player(object(), 2)
        self.assertEqual(len(self.backend.calls), 3)

    def test_rules_delegate_data_without_installing_rules_in_python(self):
        config = {'mode': 'cooperative', 'label': 'ação 🧩', 'raw': chr(0xd800)}
        self.sz.rules.configure(config)
        self.sz.rules.define_shared(id='placar', scope='public')
        self.sz.rules.action(id='a', effects=[])
        self.sz.rules.define_action_rule(id='b', effects=[])
        self.sz.rules.define_objective(id='tesouro', target=3)
        self.assertEqual(self.backend.calls[0], ('rule', 'configure', config))
        for name in provided['_RULE_BUILDERS']:
            self.assertEqual(getattr(self.sz.rules, name)(value=3), {'kind': 'literal', 'value': 3})
            self.assertEqual(self.backend.calls[-1], ('rule', name, {'value': 3}))

    def test_five_decorators_return_the_function_and_wait_for_checkpoint(self):
        observed = []
        decorators = [self.sz.when_started(), self.sz.when_player_joined(),
                      self.sz.when_player_left(), self.sz.when_shared_changed('placar'),
                      self.sz.when_objective_completed('tesouro')]
        for i, decorate in enumerate(decorators):
            def handler(i=i):
                observed.append(i)
            self.assertIs(decorate(handler), handler)
        self.assertEqual(observed, [])
        self.backend.events = [1, 2, 3, 4, 5]
        self.runtime.checkpoint()
        self.assertEqual(observed, [0, 1, 2, 3, 4])
        self.runtime.checkpoint()
        self.assertEqual(observed, [0, 1, 2, 3, 4])

    def test_checkpoint_says_when_the_room_changed_what_the_program_reads(self):
        # Pygame Zero draws only on a change: a new confirmed value or a delivered room event.
        self.assertIs(self.runtime.checkpoint(), False)
        self.backend.changed = True
        self.assertIs(self.runtime.checkpoint(), True)
        self.assertIs(self.runtime.checkpoint(), False)
        @self.sz.when_started()
        def started():
            pass
        self.backend.events = [1]
        self.assertIs(self.runtime.checkpoint(), True)
        self.assertIs(self.runtime.checkpoint(), False)
        for reply in ({'events': [], 'connected': True},
                      {'events': [], 'connected': True, 'changed': 1},
                      {'events': [], 'connected': True, 'changed': False, 'extra': 0}):
            self.backend.next_reply = ok(reply)
            with self.assertRaises(RuntimeError):
                self.runtime.checkpoint()
            self.setUp()

    def test_nested_drawing_and_late_registration_do_not_reenter_dispatch(self):
        observed = []
        @self.sz.when_started()
        def first():
            observed.append('first')
            @self.sz.when_started()
            def later():
                observed.append('later')
            self.runtime.checkpoint()
            observed.append('returned')
        self.backend.events = [1]
        self.runtime.checkpoint()
        self.assertEqual(observed, ['first', 'returned'])
        self.runtime.checkpoint()
        self.assertEqual(observed, ['first', 'returned', 'later'])

    def test_async_functions_are_rejected_without_leaking_a_coroutine(self):
        async def handler():
            pass
        with self.assertRaises(TypeError):
            self.sz.when_started()(handler)
        self.assertEqual(self.backend.calls, [])

    def test_json_limits_reject_cycles_executable_containers_and_unsafe_numbers(self):
        cycle = []; cycle.append(cycle)
        class Executable(list):
            def __iter__(self):
                raise AssertionError('author iterator executed')
        for value in [cycle, Executable(), set(), float('nan'), float('inf'), 2**53]:
            with self.subTest(value_type=type(value).__name__), self.assertRaises((ValueError, TypeError)):
                self.sz.request_action('a', [value])
        self.assertEqual(self.backend.calls, [])

    def test_text_budget_counts_utf16_and_unicode_is_not_replaced(self):
        limits = dict(LIMITS, text_chars=8)
        runtime = create(self.backend.methods(), wait, self.resolve_handle, limits)
        runtime.namespace.request_action('a', ['🧩🧩🧩'])
        with self.assertRaises(ValueError):
            runtime.namespace.request_action('a', ['🧩🧩🧩🧩'])
        self.assertEqual(self.backend.calls[-1][2], ['a', ['🧩🧩🧩']])

    def test_node_and_depth_budgets_are_checked_before_dispatch(self):
        for limits, value in [(dict(LIMITS, json_nodes=4), [1, 2, 3, 4]),
                              (dict(LIMITS, depth=2), [[[]]])]:
            runtime = create(self.backend.methods(), wait, self.resolve_handle, limits)
            with self.assertRaises(ValueError):
                runtime.namespace.request_action('a', value)
        self.assertEqual(self.backend.calls, [])

    def test_bad_backend_replies_close_the_namespace_once(self):
        for reply in [None, '{}', '{', '{"ok":1,"value":null}',
                      '{"ok":true,"value":null,"port":"hidden"}',
                      '{"ok":false,"error":"unknown"}']:
            backend = Backend(); runtime = create(backend.methods(), wait, self.resolve_handle, LIMITS)
            backend.next_reply = reply if reply is not None else 7
            with self.assertRaises(RuntimeError):
                runtime.namespace.my_player()
            calls = len(backend.calls)
            with self.assertRaises(RuntimeError):
                runtime.namespace.my_player()
            self.assertEqual(len(backend.calls), calls)
            self.assertEqual(backend.failures, ['protocol'])

    def test_invalid_argument_error_can_be_handled_but_unavailable_revokes(self):
        self.backend.next_reply = json.dumps({'ok': False, 'error': 'invalid'})
        with self.assertRaises(ValueError):
            self.sz.shared_value('privado')
        self.assertEqual(self.sz.my_player(), 2)
        self.backend.next_reply = json.dumps({'ok': False, 'error': 'unavailable'})
        with self.assertRaises(RuntimeError):
            self.sz.my_player()
        with self.assertRaises(RuntimeError):
            self.sz.request_action('a', [])

    def test_revoking_during_a_wait_refuses_its_late_reply(self):
        self.backend.during_wait = self.runtime.revoke
        with self.assertRaises(RuntimeError):
            self.sz.request_action('coletar', [])
        self.assertEqual(self.backend.failures, [])
        with self.assertRaises(RuntimeError):
            self.runtime.checkpoint()

    def test_callback_failure_preserves_the_author_location_and_revokes(self):
        error = ValueError('erro do meu jogo')
        scope = {'error': error}
        exec(compile('def handler():\n    raise error\n', '/studio/project/main.py', 'exec'), scope)
        self.sz.when_started()(scope['handler'])
        self.backend.events = [1]
        try:
            self.runtime.checkpoint()
        except ValueError as actual:
            self.assertIs(actual, error)
            last = traceback.extract_tb(actual.__traceback__)[-1]
            self.assertEqual((last.filename, last.lineno), ('/studio/project/main.py', 2))
        else:
            self.fail('author error was swallowed')
        self.assertEqual(self.backend.failures, ['callback'])
        with self.assertRaises(RuntimeError):
            self.sz.my_player()

    def test_handler_capacity_is_bounded_without_partial_subscription(self):
        runtime = create(self.backend.methods(), wait, self.resolve_handle, dict(LIMITS, handlers=1))
        runtime.namespace.when_started()(lambda: None)
        with self.assertRaises(ValueError):
            runtime.namespace.when_player_left()(lambda: None)
        self.assertEqual(len(self.backend.calls), 1)

    def test_bad_or_overflowed_event_batches_do_not_run_any_callback(self):
        for events in [[999], [True], ['1'], [1, 1, 1]]:
            observed=[]; backend=Backend()
            runtime=create(backend.methods(), wait, self.resolve_handle, dict(LIMITS, events=2))
            runtime.namespace.when_started()(lambda: observed.append(1));backend.events=events
            with self.assertRaises(RuntimeError):
                runtime.checkpoint()
            self.assertEqual(observed, [])
            self.assertEqual(len(backend.failures), 1)

    def test_revocation_releases_callbacks_and_never_polls_the_old_backend(self):
        def handler():
            pass
        ref=weakref.ref(handler)
        self.sz.when_started()(handler)
        del handler
        self.runtime.revoke();gc.collect()
        self.assertIsNone(ref())
        calls=len(self.backend.calls)
        with self.assertRaises(RuntimeError):
            self.runtime.checkpoint()
        self.assertEqual(len(self.backend.calls),calls)

    def test_missing_capability_or_invalid_limits_fail_before_execution(self):
        for backend in [{}, dict(self.backend.methods(), port=object())]:
            with self.assertRaises((TypeError, ValueError)):
                create(backend, wait, self.resolve_handle, LIMITS)
        with self.assertRaises((TypeError, ValueError)):
            create(self.backend.methods(), wait, self.resolve_handle, dict(LIMITS, handlers=True))
        self.assertEqual(self.backend.calls, [])


if __name__ == '__main__':
    assert sys.version_info[:3] == (3, 14, 2), 'Pinned CPython toolchain required'
    if '--ledger' in sys.argv:
        names = {name for cls in (provided['_Namespace'], provided['_Rules'])
                 for name in vars(cls) if not name.startswith('_')}
        print(json.dumps(sorted(names - {'configure', 'action', 'rules'})))
    else:
        unittest.main()
