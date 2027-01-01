"""Real interpreter owner in CPython; FFI and native controller are explicit unit doubles.

This does not qualify a Pyodide distribution, a renderer, or a runtime admission port.
"""
import asyncio
import builtins
import inspect
import json
import os
import pathlib
import runpy
import sys
import tempfile
import types
import unittest

HERE = pathlib.Path(__file__).resolve().parent
FIXTURE = runpy.run_path(str(HERE / 'authoring_test.py'), run_name='_namespace_unit_fixture')
Backend, Deferred, wait, LIMITS = (FIXTURE[key] for key in ('Backend', 'Deferred', 'wait', 'LIMITS'))
SOURCE = (HERE.parent / 'authoring.py').read_text(encoding='utf-8')


def run_sync(value):
    if isinstance(value, Deferred):
        return wait(value)
    if inspect.isawaitable(value):
        return asyncio.run(value)
    raise TypeError('The unit FFI requires an explicit awaitable')


async def evaluate(source, namespace, *, filename, dedent):
    try:
        code = compile(source, filename, 'eval')
    except SyntaxError:
        exec(compile(source, filename, 'exec'), namespace)
        return None
    return eval(code, namespace)


# Only the foreign-runtime boundary is doubled, before loading the unchanged owner source.
pyodide = types.ModuleType('pyodide')
code, ffi = types.ModuleType('pyodide.code'), types.ModuleType('pyodide.ffi')
code.eval_code_async = evaluate
ffi.run_sync = run_sync
ffi.to_js = lambda value: value
sys.modules.update({'pyodide': pyodide, 'pyodide.code': code, 'pyodide.ffi': ffi})
owner_namespace = {'__name__': '_interpreter_owner_unit'}
owner_path = HERE.parents[1] / 'interpreter.py'
exec(compile(owner_path.read_text(encoding='utf-8'), str(owner_path), 'exec'), owner_namespace)
Owner = owner_namespace['_StudioExecution']


class Native:
    def __init__(self, log):
        self.log, self.revoked, self.prepared = log, 0, True
        self.during_checkpoint = None
        self.fail_revoke = False
        self.loop_ready = False
        self.during_synchronize = None
        self.handle = object()

    def ready(self):
        return self.prepared

    def can_dispatch(self):
        return self.loop_ready

    def token_for(self, handle):
        if handle is not self.handle:
            raise TypeError('Use um personagem desta execução.')
        return 'native_generation_1'

    def checkpoint(self):
        self.log.append('native')
        if self.during_checkpoint:
            self.during_checkpoint()

    def synchronize(self):
        self.log.append('sync')
        if self.during_synchronize:
            self.during_synchronize()

    def revoke(self):
        self.revoked += 1
        if self.fail_revoke:
            raise RuntimeError('cleanup should not hide the author error')


class Pedagogy:
    def __init__(self, log, kind):
        self.log, self.kind = log, kind

    def checkpoint(self):
        self.log.append(self.kind)


class Contract(unittest.TestCase):
    def setUp(self):
        self.previous = (os.getcwd(), list(sys.argv), list(sys.path), sys.stdin,
                         sys.modules.get('__main__'),
                         sys.modules.get('_sz_turtle_runtime._sz_turtle_backend'))
        self.directory = tempfile.TemporaryDirectory()
        self.path = pathlib.Path(self.directory.name) / 'jogo_da_familia.py'
        self.path.write_text('observed = []', encoding='utf-8')
        self.owner = Owner()
        self.owner.prepare(self.directory.name, self.path.name, lambda: '{"line":null}')
        self.log, self.closes = [], 0
        self.backend, self.native = Backend(), Native(self.log)
        self.backend.started = True
        self.owner._main.__dict__['log'] = self.log

    def tearDown(self):
        try:
            self.owner.release_multiplayer()
        except BaseException:
            pass
        cwd, argv, paths, stdin, main, backend = self.previous
        os.chdir(cwd)
        sys.argv, sys.path, sys.stdin = argv, paths, stdin
        for name, value in [('__main__', main), ('_sz_turtle_runtime._sz_turtle_backend', backend)]:
            if value is None:
                sys.modules.pop(name, None)
            else:
                sys.modules[name] = value
        self.directory.cleanup()

    def close(self):
        self.closes += 1

    def program(self, source):
        self.path.write_text(source, encoding='utf-8')

    def install(self):
        self.owner.prepare_multiplayer()
        self.owner._multiplayer_native = self.native
        self.owner.install_multiplayer(SOURCE, self.backend, json.dumps(LIMITS), self.close)
        return self.owner._main.__dict__['sz']

    def test_native_status_and_pose_are_synchronized_after_wait_before_resuming_callback(self):
        self.install()
        self.owner._main.__dict__['hero'] = self.native.handle
        self.owner._main.__dict__['pose'] = 'old'
        self.native.during_synchronize = lambda: self.owner._main.__dict__.__setitem__('pose', 'confirmed')
        self.program('observed = []\n@sz.when_started()\ndef started():\n    sz.bind_player(hero, 2)\n    observed.append(pose)')
        result = json.loads(self.owner.execute())
        self.assertTrue(result['ok'], result)
        self.assertEqual(self.owner._main.observed, ['confirmed'])
        self.assertEqual(self.log, ['native', 'sync'])
        # This request happened inside the outer checkpoint. Pure synchronization must not
        # dispatch another callback or recursively invoke the graphics checkpoint.
        self.assertFalse(self.owner._multiplayer_checkpointing)

    def test_revocation_while_waiting_never_returns_to_author_or_synchronizes_stale_objects(self):
        self.install()
        self.backend.during_wait = lambda: setattr(self.native, 'prepared', False)
        self.program('observed = []\nsz.request_action("move", [1, 0])\nobserved.append("stale")')
        result = json.loads(self.owner.execute())
        self.assertFalse(result['ok'])
        self.assertEqual(self.owner._main.observed, [])
        self.assertNotIn('sync', self.log)
        self.assertEqual((self.closes, self.native.revoked), (1, 1))

    def test_normal_engine_bye_revokes_without_running_end_of_module_callbacks(self):
        self.install()
        self.owner._main.__dict__['bye'] = lambda: setattr(self.native, 'prepared', False)
        self.program('observed = []\n@sz.when_started()\ndef started():\n    observed.append("closed")\nbye()')
        result = json.loads(self.owner.execute())
        self.assertTrue(result['ok'], result)
        self.assertEqual(self.owner._main.observed, [])
        self.assertEqual((self.closes, self.native.revoked), (1, 1))

    def test_engine_closing_during_checkpoint_keeps_pedagogy_but_skips_author_dispatch(self):
        self.install()
        self.native.during_checkpoint = lambda: setattr(self.native, 'prepared', False)
        self.owner._mission = Pedagogy(self.log, 'mission')
        self.program('observed = []\n@sz.when_started()\ndef started():\n    observed.append("closed")')
        result = json.loads(self.owner.execute())
        self.assertTrue(result['ok'], result)
        self.assertEqual(self.owner._main.observed, [])
        self.assertEqual(self.log, ['native', 'mission'])
        self.assertEqual(self.closes, 1)

    def test_request_alone_is_inert_and_does_not_register_an_importable_module(self):
        self.owner.prepare_multiplayer()
        self.assertNotIn('sz', self.owner._main.__dict__)
        self.assertFalse(hasattr(builtins, 'sz'))
        self.assertNotIn('sz', sys.modules)
        self.assertNotIn('_sz_multiplayer_execution', sys.modules)
        self.assertEqual(self.backend.calls, [])

    def test_missing_native_controller_is_refused_before_evaluating_the_module(self):
        self.owner.prepare_multiplayer()
        with self.assertRaisesRegex(RuntimeError, 'referências reais'):
            self.owner.install_multiplayer('raise AssertionError("must not execute")', self.backend,
                                          json.dumps(LIMITS), self.close)
        self.assertEqual(self.closes, 1)
        self.assertNotIn('sz', self.owner._main.__dict__)

    def test_native_controller_not_ready_and_bad_limits_release_the_claimed_capability(self):
        for native_ready, limits in [(False, LIMITS), (True, {})]:
            owner, native = Owner(), Native([])
            owner._main = types.ModuleType('__main__')
            owner.prepare_multiplayer()
            owner._multiplayer_native = native
            native.prepared = native_ready
            closes = []
            with self.assertRaises((ValueError, RuntimeError)):
                owner.install_multiplayer(SOURCE, self.backend, json.dumps(limits), lambda: closes.append(1))
            self.assertEqual(closes, [1])
            self.assertEqual(native.revoked, 1)
            self.assertNotIn('sz', owner._main.__dict__)

    def test_namespace_has_no_owner_start_close_or_native_capability(self):
        sz = self.install()
        self.assertEqual(sz.my_player(), 2)
        for name in ['start', 'dispose', 'namespace', 'context', 'port', 'native']:
            self.assertFalse(hasattr(sz, name))
        self.assertNotIn('sz', sys.modules)
        self.assertFalse(hasattr(builtins, 'sz'))

    def test_startup_after_top_level_and_before_engine_loop_keeps_pedagogy_order_without_reentry(self):
        self.install()
        self.owner._main.__dict__['draw'] = self.owner._checkpoint
        self.owner._grader, self.owner._mission = Pedagogy(self.log, 'grader'), Pedagogy(self.log, 'mission')
        self.owner._after_main = lambda: self.log.append('loop')
        self.program('log.append("top")\n@sz.when_started()\ndef started():\n    log.append("event")\n    draw()')
        result = json.loads(self.owner.execute())
        self.assertTrue(result['ok'], result)
        self.assertEqual(self.log, ['top', 'native', 'event', 'grader', 'mission', 'loop'])
        self.assertEqual(self.closes, 0)

    def test_native_pose_checkpoint_happens_before_author_callbacks_and_nested_native_update_is_guarded(self):
        self.install()
        self.native.during_checkpoint = self.owner._checkpoint
        self.program('observed = []\n@sz.when_started()\ndef started():\n    observed.append(len(log))')
        result = json.loads(self.owner.execute())
        self.assertTrue(result['ok'], result)
        self.assertEqual(self.owner._main.observed, [1])
        self.assertEqual(self.log, ['native'])

    def test_module_initialization_does_not_run_start_handlers_before_variables_are_assigned(self):
        self.install()
        self.owner._main.__dict__['draw_during_setup'] = self.owner._checkpoint
        self.program('observed = []\n@sz.when_started()\ndef started():\n    observed.append(hero)\ndraw_during_setup()\nhero = "ready"')
        result = json.loads(self.owner.execute())
        self.assertTrue(result['ok'], result)
        self.assertEqual(self.owner._main.observed, ['ready'])

    def test_an_engine_run_loop_can_dispatch_without_waiting_for_main_to_return(self):
        self.install()
        def frame():
            self.native.loop_ready = True
            self.owner._checkpoint()
        self.owner._main.__dict__['first_engine_frame'] = frame
        self.program('observed = []\n@sz.when_started()\ndef started():\n    observed.append("event")\nfirst_engine_frame()\nobserved.append("after frame")')
        result = json.loads(self.owner.execute())
        self.assertTrue(result['ok'], result)
        self.assertEqual(self.owner._main.observed, ['event', 'after frame'])

    def test_idle_poll_delivers_new_events_without_reexecuting_the_main_program(self):
        self.install()
        self.backend.values['shared_value'] = 0
        self.program('observed = []\n@sz.when_shared_changed("counter")\ndef changed():\n    observed.append(sz.shared_value("counter"))')
        self.assertTrue(json.loads(self.owner.execute())['ok'])
        self.backend.values['shared_value'] = 9
        self.backend.events.append(1)
        self.assertTrue(json.loads(self.owner.poll_multiplayer())['ok'])
        self.assertTrue(json.loads(self.owner.poll_multiplayer())['ok'])
        self.assertEqual(self.owner._main.observed, [9])

    def test_what_the_room_changes_asks_the_engine_for_a_frame(self):
        # Pygame Zero's installer gives its redraw request and the native owner's change flag.
        self.install()
        changes = []
        self.owner._multiplayer_room_changed = lambda: changes.pop(0) if changes else False
        self.owner._multiplayer_redraw = lambda: self.log.append('redraw')
        self.assertTrue(json.loads(self.owner.execute())['ok'])
        self.log.clear()
        self.owner._checkpoint()
        self.assertNotIn('redraw', self.log)
        changes.append(True)
        self.owner._checkpoint()
        self.assertEqual(self.log.count('redraw'), 1)
        self.owner._checkpoint()
        self.assertEqual(self.log.count('redraw'), 1)
        # A flag that is not a bool is a broken owner: the match ends, like other owner faults.
        changes.append('sim')
        with self.assertRaises(RuntimeError):
            self.owner._checkpoint()
        self.assertEqual(self.closes, 1)

    def test_author_callback_error_keeps_its_filename_and_line_and_releases_once(self):
        sz = self.install()
        self.program('@sz.when_shared_changed("counter")\ndef changed():\n    1 / 0')
        self.assertTrue(json.loads(self.owner.execute())['ok'])
        self.backend.events.append(1)
        result = json.loads(self.owner.poll_multiplayer())
        self.assertFalse(result['ok'])
        self.assertIn('jogo_da_familia.py', result['traceback'])
        self.assertIn('line 3', result['traceback'])
        self.assertEqual((self.closes, self.native.revoked), (1, 1))
        with self.assertRaisesRegex(RuntimeError, 'não está disponível'):
            sz.my_player()
        self.owner.release_multiplayer()
        self.assertEqual(self.closes, 1)

    def test_cleanup_failure_cannot_hide_the_original_author_error_or_keep_the_port(self):
        self.install()
        self.native.fail_revoke = True
        self.program('raise ValueError("erro do autor")')
        result = json.loads(self.owner.execute())
        self.assertFalse(result['ok'])
        self.assertEqual(result['text'], 'erro do autor')
        self.assertNotIn('cleanup should not', result['traceback'])
        self.assertEqual(self.closes, 1)

    def test_system_exit_closes_multiplayer_and_preserves_clean_cpython_exit(self):
        self.install()
        self.program('raise SystemExit(0)')
        result = json.loads(self.owner.execute())
        self.assertEqual(result, {'ok': True, 'text': ''})
        self.assertEqual((self.closes, self.native.revoked), (1, 1))

    def test_a_second_capability_is_released_without_replacing_the_existing_namespace(self):
        sz = self.install()
        second_closes = []
        with self.assertRaisesRegex(RuntimeError, 'substituída'):
            self.owner.install_multiplayer(SOURCE, self.backend, json.dumps(LIMITS), lambda: second_closes.append(1))
        self.assertIs(self.owner._main.sz, sz)
        self.assertEqual(sz.my_player(), 2)
        self.assertEqual(second_closes, [1])
        self.assertEqual(self.closes, 0)

    def test_ordinary_program_and_pedagogical_checkpoints_stay_unchanged_without_multiplayer(self):
        self.owner._grader, self.owner._mission = Pedagogy(self.log, 'grader'), Pedagogy(self.log, 'mission')
        self.owner._checkpoint()
        self.assertEqual(self.log, ['grader', 'mission'])
        self.program('observed = ["solo"]')
        self.assertTrue(json.loads(self.owner.execute())['ok'])
        self.assertEqual(self.log, ['grader', 'mission'])
        self.assertEqual(self.owner._main.observed, ['solo'])
        self.assertNotIn('sz', self.owner._main.__dict__)
        with self.assertRaises(RuntimeError):
            self.owner.prepare_multiplayer()

    def test_program_using_sz_without_the_complement_fails_clearly_and_opens_nothing(self):
        # MP-22: sem o complemento instalado, `sz` não existe: o erro é o do Python, com a linha
        # da criança, e nenhuma porta, fila ou fechamento da partida é tocado.
        self.program('jogador = sz.my_player()')
        result = json.loads(self.owner.execute())
        self.assertFalse(result['ok'])
        self.assertIn("name 'sz' is not defined", json.dumps(result, ensure_ascii=False))
        self.assertNotIn('sz', self.owner._main.__dict__)
        self.assertFalse(hasattr(builtins, 'sz'))
        self.assertNotIn('sz', sys.modules)
        self.assertEqual(self.backend.calls, [])
        self.assertEqual(self.closes, 0)

    def test_end_flush_does_not_swallow_multiplayer_callback_failure_but_preserves_legacy_behavior(self):
        def fail():
            raise ValueError('callback no desenho final')
        sys.modules['_sz_turtle_runtime._sz_turtle_backend'] = types.SimpleNamespace(present_pending=fail)
        # Legacy drawing cleanup has always been best effort.
        self.assertTrue(json.loads(self.owner.execute())['ok'])
        other = Owner()
        other._main, other._entrypoint = types.ModuleType('__main__'), str(self.path)
        other.prepare_multiplayer()
        other._multiplayer_native = Native([])
        closes = []
        other.install_multiplayer(SOURCE, self.backend, json.dumps(LIMITS), lambda: closes.append(1))
        result = json.loads(other.execute())
        self.assertFalse(result['ok'])
        self.assertEqual(result['text'], 'callback no desenho final')
        self.assertEqual(closes, [1])


if __name__ == '__main__':
    assert sys.version_info[:3] == (3, 14, 2), 'Pinned CPython toolchain required'
    unittest.main()
