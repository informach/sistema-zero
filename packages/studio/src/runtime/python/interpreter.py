"""Trusted execution adapter. Learner files remain unchanged in a temporary FS."""
import io
import json
import os
import sys
import time
import traceback
import types
import weakref
from importlib.machinery import SourceFileLoader
from pathlib import Path

from pyodide.code import eval_code_async
from pyodide.ffi import run_sync, to_js


def _bounded_text(value, limit):
    # Wire limits count UTF-16 units, not Python Unicode code points. Slice
    # before encoding so even a huge exception creates only a bounded copy.
    encoded = value[:limit + 1].encode("utf-16-le", errors="surrogatepass")
    if len(encoded) <= limit * 2:
        return value
    prefix = encoded[:(limit - 1) * 2].decode("utf-16-le", errors="surrogatepass")
    if prefix and 0xD800 <= ord(prefix[-1]) <= 0xDBFF:
        prefix = prefix[:-1]
    return prefix + "…"


def _bounded_ends(value, head, tail):
    # A long traceback (deep recursion) keeps its start and its end: the end has the line of
    # the error and its kind, as a terminal shows.
    if len(value) <= head + tail:
        return _bounded_text(value, 16000)
    return _bounded_text(value[:head] + "\n…\n" + value[-tail:], 16000)


class _ConsoleInput(io.TextIOBase):
    def __init__(self, request_line):
        self._request_line = request_line
        self._remaining = ""
        self._eof = False

    @property
    def encoding(self):
        return "utf-8"

    def readable(self):
        return True

    def readline(self, size=-1):
        self._checkClosed()
        if size == 0:
            return ""
        if not self._remaining and not self._eof:
            line = json.loads(run_sync(self._request_line()))["line"]
            if line is None:
                self._eof = True
            else:
                self._remaining = line + "\n"
        count = len(self._remaining) if size < 0 else size
        result, self._remaining = self._remaining[:count], self._remaining[count:]
        return result

    def read(self, size=-1):
        self._checkClosed()
        if size == 0:
            return ""
        parts = []
        remaining = size
        while remaining != 0:
            part = self.readline(remaining)
            if not part:
                break
            parts.append(part)
            if remaining > 0:
                remaining -= len(part)
        return "".join(parts)


# The part of pygame the Pygame Zero extension brings (packages/studio/.../pgzero/py/pygame).
_PROVIDED_PYGAME = frozenset(
    {'pygame', 'pygame.draw', 'pygame.image', 'pygame.math', 'pygame.mixer'}
)


class _NoPygameFinder:
    """Only a part of pygame exists in the browser; anything else says what to use instead."""

    def find_spec(self, name, path=None, target=None):
        if name in _PROVIDED_PYGAME:
            return None
        if name == 'pygame' or name.startswith('pygame.'):
            raise ModuleNotFoundError(
                f"No Estúdio existe só uma parte do pygame (pygame.draw, pygame.mixer, "
                f"pygame.Rect, pygame.Color, pygame.math.Vector2 e pygame.image.load); "
                f"'{name}' não está nela. Quase sempre o Pygame Zero tem um jeito próprio: "
                f"screen, Actor, keyboard e clock.",
                name=name,
            )
        return None


# Files the program saves with open() go back to the host (savedFiles.ts) and return in the
# next run, as they would stay on a computer. The same limits as the host's.
_SAVED_FILE_LIMITS = {'files': 16, 'file_bytes': 64 * 1024, 'total_bytes': 256 * 1024}
_WRITE_MODE_LETTERS = frozenset('wax+')


class _SavedFiles:
    def __init__(self, root, protected, sizes, report, original_open, folders=()):
        self._root = os.path.realpath(root)
        self._protected = frozenset(path.lower() for path in protected)
        # The project's folders, by their name in lower case: a game writing into `Fases/` when
        # the project has `fases/` would make two folders that differ only by letter case.
        self._folders = {path.lower(): path for path in folders}
        self._sizes = dict(sizes)
        self._report = report
        self._open = original_open
        self._warned = set()
        # Written files still open: sent at the end of the run (on a computer they reach the
        # disk when the program ends), at each flush() and, while the game runs, every frame.
        self._open_files = weakref.WeakSet()
        # What was last sent of each file: the same bytes are not sent again.
        self._last = {}
        self._last_tick = 0.0

    def _inside(self, file):
        """The project path of a path the program used, or None when it is outside."""
        if isinstance(file, int):
            return None
        try:
            path = os.fsdecode(os.fspath(file))
        except TypeError:
            return None
        absolute = os.path.realpath(os.path.join(os.getcwd(), path))
        if not absolute.startswith(self._root + os.sep):
            return None
        return absolute[len(self._root) + 1:].replace(os.sep, '/')

    def _protected_path(self, relative):
        return relative is not None and relative.lower() in self._protected

    def relative(self, file, protected_reason='ele faz parte do projeto; o que o jogo gravar '
                                               'nele vale só enquanto ele roda.'):
        """The project path of a file the program opened, or None when it is not kept."""
        relative = self._inside(file)
        if relative is None:
            return None
        # The program's own files are not saved over: the next run starts from the project.
        if self._protected_path(relative):
            self._warn(relative, protected_reason)
            return None
        parts = relative.split('/')
        for end in range(1, len(parts)):
            folder = '/'.join(parts[:end])
            known = self._folders.get(folder.lower())
            if known is not None and known != folder:
                self._warn(relative, f"o projeto já tem a pasta '{known}', com outras letras "
                                     f"maiúsculas e minúsculas.")
                return None
        return relative

    def removed(self, relative):
        """A kept file the program deleted: the host forgets it too."""
        if self._report(relative, None):
            self._sizes.pop(relative, None)
            self._last.pop(relative, None)

    def _kept_under(self, folder):
        return [path for path in list(self._sizes) if path.startswith(folder + '/')]

    def remover(self, original):
        """os.remove and os.unlink (pathlib's unlink goes through os.unlink)."""
        watcher = self

        def remove(path, *args, **kwargs):
            original(path, *args, **kwargs)
            if kwargs.get('dir_fd') is None and not args:
                relative = watcher.relative(path, 'ele faz parte do projeto; apagar vale só '
                                                  'enquanto o jogo roda.')
                if relative is not None:
                    watcher.removed(relative)

        remove.__doc__ = original.__doc__
        return remove

    def folder_remover(self, original):
        """os.rmdir (shutil.rmtree ends with it): what was kept in the folder is forgotten."""
        watcher = self

        def rmdir(path, *args, **kwargs):
            original(path, *args, **kwargs)
            if kwargs.get('dir_fd') is None and not args:
                folder = watcher._inside(path)
                if folder is not None:
                    for kept in watcher._kept_under(folder):
                        watcher.removed(kept)

        rmdir.__doc__ = original.__doc__
        return rmdir

    def renamer(self, original):
        """os.rename and os.replace (pathlib's rename and replace go through them)."""
        watcher = self

        def rename(source, target, *args, **kwargs):
            original(source, target, *args, **kwargs)
            if args or kwargs.get('src_dir_fd') is not None or kwargs.get('dst_dir_fd') is not None:
                return
            old = watcher._inside(source)
            new = watcher._inside(target)
            if watcher._protected_path(old):
                # A file of the program: the next run starts from the project again, so its
                # new name is not kept either (it would come back next to the original).
                watcher._warn(old, 'ele faz parte do projeto; mudar o nome dele vale só '
                                   'enquanto o jogo roda.')
                return
            if new is not None and os.path.isdir(os.path.join(watcher._root, new)):
                # A whole folder: each file kept inside it moves to the new name.
                if old is not None:
                    for kept in watcher._kept_under(old):
                        watcher.removed(kept)
                for folder, _, files in os.walk(os.path.join(watcher._root, new)):
                    for name in sorted(files):
                        moved = watcher.relative(os.path.join(folder, name))
                        if moved is not None:
                            watcher.closed(moved)
                return
            # The old name is forgotten and the new one is kept, as on a computer.
            if old is not None:
                watcher.removed(old)
            new = watcher.relative(target)
            if new is not None and os.path.isfile(os.path.join(watcher._root, new)):
                watcher.closed(new)

        rename.__doc__ = original.__doc__
        return rename

    def _warn(self, relative, reason):
        if relative in self._warned:
            return
        self._warned.add(relative)
        print(f"Aviso: o arquivo '{relative}' não foi guardado no projeto: {reason}",
              file=sys.stderr)

    def opened(self, wrapper):
        self._open_files.add(wrapper)

    def flush_open(self):
        for wrapper in list(self._open_files):
            try:
                wrapper.flush()
            except Exception:
                pass

    def tick(self):
        """Each frame of the game: a file left open is sent too, since a game is usually
        stopped (the Stop button) and never reaches its end."""
        now = time.monotonic()
        if now - self._last_tick < 0.25:
            return
        self._last_tick = now
        self.flush_open()

    def closed(self, relative):
        absolute = os.path.join(self._root, relative)
        try:
            size = os.path.getsize(absolute)
        except OSError:
            return
        if size > _SAVED_FILE_LIMITS['file_bytes']:
            self._warn(relative, 'ele passou de 64 KB.')
            return
        # The same name with other capital letters is the same file to a child (and on
        # Windows): the old spelling is forgotten, as a rename.
        for other in [path for path in self._sizes
                      if path != relative and path.lower() == relative.lower()]:
            self.removed(other)
        sizes = dict(self._sizes)
        sizes[relative] = size
        if len(sizes) > _SAVED_FILE_LIMITS['files']:
            self._warn(relative, 'o jogo já guardou 16 arquivos.')
            return
        if sum(sizes.values()) > _SAVED_FILE_LIMITS['total_bytes']:
            self._warn(relative, 'os arquivos guardados passariam de 256 KB.')
            return
        with self._open(absolute, 'rb') as handle:
            data = handle.read()
        if self._last.get(relative) == data:
            return
        if not self._report(relative, to_js(data)):
            self._warn(relative, 'o nome dele não pode ser usado num projeto.')
            return
        self._sizes = sizes
        self._last[relative] = data

    def install(self, builtins_module):
        """Puts the watcher in front of open() and of the functions that delete and rename."""
        opener = self.opener()
        opener._sz_saved_files = True
        builtins_module.open = opener
        # Applies to pathlib too (Path.open goes through io.open, the same function).
        io.open = opener
        os.remove = self.remover(os.remove)
        os.unlink = self.remover(os.unlink)
        os.rmdir = self.folder_remover(os.rmdir)
        os.rename = self.renamer(os.rename)
        os.replace = self.renamer(os.replace)
        # Each frame of Pygame Zero and Turtle calls tick() through this module.
        hook = types.ModuleType('_sz_saved_files')
        hook.tick = self.tick
        sys.modules[hook.__name__] = hook

    def opener(self):
        original = self._open
        watcher = self

        def open(file, mode='r', *args, **kwargs):
            handle = original(file, mode, *args, **kwargs)
            if isinstance(mode, str) and not _WRITE_MODE_LETTERS.isdisjoint(mode):
                relative = watcher.relative(file)
                if relative is not None:
                    wrapper = _SavedFile(handle, relative, watcher)
                    watcher.opened(wrapper)
                    return wrapper
            return handle

        open.__doc__ = original.__doc__
        return open


class _SavedFile:
    """A written file of the project: closing it (or dropping it) sends it to the host."""

    def __init__(self, handle, relative, watcher):
        self.__dict__['_handle'] = handle
        self.__dict__['_relative'] = relative
        self.__dict__['_watcher'] = watcher

    def __getattr__(self, name):
        value = getattr(self._handle, name)
        if not callable(value):
            return value
        # `open('x', 'w').write(...)` drops this wrapper before calling write: the method
        # holds it until the call returns, and only then does dropping it close the file.
        wrapper = self

        def method(*args, **kwargs):
            keep = wrapper  # noqa: F841 (the closure is what keeps the wrapper)
            return value(*args, **kwargs)

        return method

    def __setattr__(self, name, value):
        setattr(self._handle, name, value)

    def __iter__(self):
        # The wrapper itself: a temporary open() in a for loop stays open until the loop ends.
        return self

    def __next__(self):
        return next(self._handle)

    def __repr__(self):
        return repr(self._handle)

    def flush(self):
        self._handle.flush()
        if not self._handle.closed:
            self._watcher.closed(self._relative)

    def __enter__(self):
        self._handle.__enter__()
        return self

    def __exit__(self, *exception):
        self.close()
        return False

    def close(self):
        if self._handle.closed:
            return
        self._handle.close()
        self._watcher.closed(self._relative)

    def __del__(self):
        try:
            self.close()
        except Exception:
            pass


class _StudioExecution:
    def __init__(self):
        self._main = None
        self._entrypoint = None
        self._grader = None
        self._after_main = None
        self._mission = None
        self._root = None
        self._modules = None
        self._started = False
        self._multiplayer_requested = False
        self._multiplayer_module_ready = False
        self._multiplayer_installed = False
        self._multiplayer_closed = False
        self._multiplayer = None
        self._multiplayer_native = None
        self._multiplayer_close = None
        self._multiplayer_checkpointing = False
        # An engine that draws only on a change (Pygame Zero) learns from its native owner that the
        # room changed what the program reads or delivered events to it (the poses ask by themselves).
        self._multiplayer_redraw = None
        self._multiplayer_room_changed = None

    def prepare(self, root, entrypoint, request_line):
        if self._main is not None:
            raise RuntimeError("O snapshot já foi preparado.")
        absolute = str(Path(root) / entrypoint)
        main = types.ModuleType("__main__")
        main.__file__ = absolute
        main.__package__ = None
        main.__spec__ = None
        main.__loader__ = SourceFileLoader("__main__", absolute)
        sys.modules["__main__"] = main
        sys.argv = [entrypoint]
        sys.path[0] = str(Path(absolute).parent)
        sys.stdin = _ConsoleInput(request_line)
        os.chdir(root)
        self._main = main
        self._entrypoint = absolute
        self._root = str(Path(root).resolve())

    def prepare_multiplayer(self):
        # Called only after the host admits a transient capability, before installing the engine.
        # This does not open a connection, load an author module, or make sz visible.
        if (self._main is None or self._started or self._multiplayer_requested or
                self._multiplayer_closed):
            raise RuntimeError('A partida não pode ser preparada nesta execução.')
        self._multiplayer_requested = True

    def install_multiplayer(self, source, backend, limits_json, close):
        # The engine installer must supply its real Python reference/pose controller first.
        # JS sees strings and primitives only; no author object or callback becomes a PyProxy.
        if not callable(close):
            raise TypeError('O executor não forneceu o encerramento da partida.')
        if self._started or self._multiplayer_installed or self._multiplayer_closed:
            try:
                close()
            except BaseException:
                pass
            raise RuntimeError('A partida não pode ser substituída nesta execução.')
        self._multiplayer_close = close
        try:
            native = self._multiplayer_native
            if (self._main is None or not self._multiplayer_requested or native is None or
                    not callable(native.ready) or native.ready() is not True or
                    not callable(native.token_for) or not callable(native.can_dispatch) or
                    not callable(native.checkpoint) or not callable(native.synchronize) or
                    not callable(native.revoke)):
                raise RuntimeError('O motor não forneceu as referências reais desta partida.')
            if type(source) is not str or type(limits_json) is not str or len(limits_json) > 16384:
                raise TypeError('O executor não forneceu o módulo completo da partida.')
            namespace = {'__name__': '_sz_multiplayer_execution'}
            exec(compile(source, '<multiplayer do Estúdio>', 'exec', dont_inherit=True), namespace)
            methods = {name: getattr(backend, name) for name in
                       ('query', 'rule', 'request', 'subscribe', 'poll', 'failed')}
            runtime = namespace['create_multiplayer'](
                methods, self._wait_multiplayer, native.token_for, json.loads(limits_json))
            self._multiplayer = runtime
            self._multiplayer_installed = True
            self._main.__dict__['sz'] = runtime.namespace
        except BaseException:
            try:
                self.release_multiplayer()
            except BaseException:
                pass
            raise

    def _native_multiplayer_live(self, native):
        ready = native.ready()
        if type(ready) is not bool:
            raise RuntimeError('O motor não confirmou o estado desta partida.')
        return ready

    def _wait_multiplayer(self, awaitable):
        # JSPI may yield inside an author callback while the outer checkpoint is guarded.
        # On return update only native pose/claim status, never dispatch callbacks or reenter
        # the graphical checkpoint. A revocation during the wait cannot revive old objects.
        native, runtime = self._multiplayer_native, self._multiplayer
        result = run_sync(awaitable)
        if (native is None or native is not self._multiplayer_native or
                runtime is None or runtime is not self._multiplayer or
                not self._native_multiplayer_live(native)):
            raise RuntimeError('A partida desta execução não está disponível.')
        synchronized = native.synchronize()
        if synchronized is not None:
            raise RuntimeError('O motor não confirmou as referências atuais da partida.')
        return result

    def release_multiplayer(self):
        runtime, native, close = self._multiplayer, self._multiplayer_native, self._multiplayer_close
        self._multiplayer = self._multiplayer_native = self._multiplayer_close = None
        if self._multiplayer_requested or close is not None:
            self._multiplayer_closed = True
        try:
            if runtime is not None:
                runtime.revoke()
        finally:
            try:
                if native is not None:
                    native.revoke()
            finally:
                if close is not None:
                    close()

    def _pedagogical_checkpoint(self):
        if self._grader is not None:
            self._grader.checkpoint()
        if self._mission is not None:
            self._mission.checkpoint()

    def install_module_registry(self, source, paths):
        if self._main is None or self._modules is not None:
            raise RuntimeError('O registro de módulos não pode ser preparado nesta execução.')
        namespace = {'__name__': '_sz_module_registry'}
        exec(compile(source, '<registro de módulos>', 'exec', dont_inherit=True), namespace)
        entrypoint = str(Path(self._entrypoint).relative_to(self._root)).replace(os.sep, '/')
        self._modules = namespace['_StudioModuleRegistry'](
            self._root, self._main, entrypoint, json.loads(paths))

    def close_module_registry(self):
        if self._modules is not None:
            self._modules.close()

    def _checkpoint(self):
        if self._multiplayer_checkpointing:
            return
        runtime, native = self._multiplayer, self._multiplayer_native
        if runtime is None:
            return self._pedagogical_checkpoint()
        self._multiplayer_checkpointing = True
        try:
            if not self._native_multiplayer_live(native):
                self.release_multiplayer()
                return self._pedagogical_checkpoint()
            native.checkpoint()
            if not self._native_multiplayer_live(native):
                self.release_multiplayer()
                return self._pedagogical_checkpoint()
            # A constructor may draw before the assignment in the author's module completes.
            # Dispatch after module setup, or at an actual engine run-loop safe point.
            can_dispatch = native.can_dispatch()
            if type(can_dispatch) is not bool:
                raise RuntimeError('O motor não confirmou o ponto seguro desta partida.')
            if self._multiplayer_module_ready or can_dispatch:
                runtime.checkpoint()
            if self._multiplayer_redraw is not None:
                changed = self._multiplayer_room_changed()
                if type(changed) is not bool:
                    raise RuntimeError('A partida não confirmou o estado desta execução.')
                if changed:
                    self._multiplayer_redraw()
            self._pedagogical_checkpoint()
        except BaseException:
            try:
                self.release_multiplayer()
            except BaseException:
                pass
            raise
        finally:
            self._multiplayer_checkpointing = False

    def poll_multiplayer(self):
        try:
            if not self._started or self._multiplayer is None:
                raise RuntimeError('A partida desta execução não está disponível.')
            self._checkpoint()
            result = {'ok': True, 'text': ''}
        except BaseException as error:
            result = self._failure(error)
        return self._finish(result)

    def install_mission(self, source, requested, publish):
        if self._main is None or self._mission is not None:
            raise RuntimeError('O observador não pode ser preparado nesta execução.')
        namespace = {'__name__': '_sz_mission_runtime'}
        exec(compile(source, '<observador de missão>', 'exec', dont_inherit=True), namespace)
        self._mission = namespace['_StudioMissionObserver'](
            self._main.__dict__, self._mission_module, run_sync,
            requested, publish, self._mission_sprite,
            self._modules.resolve if self._modules is not None else None,
            self._modules.pending_error if self._modules is not None else ())

    def _mission_module(self, path):
        from importlib import import_module
        if (not isinstance(path, str) or not path.endswith('.py') or
                '\\' in path or path.startswith('/') or
                any(part in ('', '.', '..') for part in path.split('/'))):
            raise ValueError('O módulo precisa pertencer ao projeto Python.')
        expected = (Path(self._root) / path).resolve()
        if not expected.is_relative_to(self._root) or not expected.is_file():
            raise ValueError('O módulo não existe no projeto Python.')
        if str(expected) == self._entrypoint:
            return self._main.__dict__
        original = list(sys.path)
        try:
            sys.path.insert(0, self._root)
            name = path[:-3].replace('/', '.')
            if name.endswith('.__init__'):
                name = name[:-9]
            module = import_module(name)
            if Path(module.__file__).resolve() != expected:
                raise ValueError('O módulo resolvido não pertence a este arquivo do projeto.')
            return module.__dict__
        finally:
            sys.path[:] = original

    @staticmethod
    def _mission_sprite(value):
        for name, class_name in [('turtle', 'RawTurtle'), ('pgzero.actor', 'Actor'),
                                 ('pygame.sprite', 'Sprite')]:
            module = sys.modules.get(name)
            kind = getattr(module, class_name, None) if module is not None else None
            if isinstance(kind, type) and isinstance(value, kind):
                return id(value)
        return None

    def observe_mission(self):
        if self._mission is None:
            raise RuntimeError('Esta execução não possui observador de missão.')
        self._mission.checkpoint()

    def install_turtle(self, directory, graphics, native=None, reference_source=None,
                       controller_source=None, native_limits_json=None):
        # The adapted stdlib turtle follows author paths and precedes the
        # desktop stdlib copy. Its private package searches only trusted files.
        # Do not pre-import turtle: an author's own turtle.py must still shadow it.
        if self._multiplayer_requested and native is None:
            raise RuntimeError('O executor não forneceu as referências reais desta partida.')
        if native is not None and (not self._multiplayer_requested or self._started or
                                   self._multiplayer_native is not None):
            raise RuntimeError('As referências desta partida não podem ser substituídas.')
        sys.path.insert(1, directory)
        package = types.ModuleType('_sz_turtle_runtime')
        package.__path__ = [directory]
        sys.modules[package.__name__] = package
        backend_path = str(Path(directory) / '_sz_turtle_backend.py')
        from importlib.util import module_from_spec, spec_from_file_location
        spec = spec_from_file_location('_sz_turtle_runtime._sz_turtle_backend', backend_path)
        backend = module_from_spec(spec)
        sys.modules[spec.name] = backend
        spec.loader.exec_module(backend)
        if native is not None:
            self._multiplayer_native = self._install_turtle_native(
                directory, native, reference_source, controller_source, native_limits_json)
        backend.configure(graphics, str(Path.cwd()),
                          self._checkpoint if self._grader is not None or self._mission is not None or self._multiplayer_requested else None,
                          mission=self._mission is not None,
                          native_motion_guard=(self._multiplayer_native.guard_local_motion
                                               if native is not None else None))

    def _install_turtle_native(self, directory, native, reference_source, controller_source, limits_json):
        # Sources/capability are supplied only by the admitted Worker owner. Never read them
        # from a project file or accept a replacement for a source that was already installed.
        from importlib.util import find_spec, module_from_spec
        if (any(type(source) is not str or not 0 < len(source) <= 262144
                for source in (reference_source, controller_source)) or
                type(limits_json) is not str or len(limits_json) > 16384):
            raise TypeError('O executor não forneceu o controlador completo da partida.')
        # Preserve the normal import priority. A learner's turtle.py/package wins in solo;
        # multiplayer refuses it before evaluating the learner module, never overrides it.
        if 'turtle' in sys.modules:
            raise RuntimeError('A partida precisa de uma execução nova do Turtle.')
        spec = find_spec('turtle')
        expected = (Path(directory) / 'turtle.py').resolve()
        if (spec is None or type(spec.origin) is not str or
                Path(spec.origin).resolve() != expected or
                type(spec.loader) is not SourceFileLoader or spec.submodule_search_locations is not None):
            raise RuntimeError('O arquivo turtle do projeto não pode substituir o motor desta partida.')
        module = module_from_spec(spec)
        sys.modules['turtle'] = module
        try:
            spec.loader.exec_module(module)
            references = {'__name__': '_sz_turtle_execution_references'}
            controller = {'__name__': '_sz_turtle_execution_controller'}
            exec(compile(reference_source, '<referências Turtle do Estúdio>', 'exec', dont_inherit=True), references)
            exec(compile(controller_source, '<controlador Turtle do Estúdio>', 'exec', dont_inherit=True), controller)
            limits = json.loads(limits_json)
            engine = references['TurtleNativeEngine'](module,
                      coordinate_limit=limits['coordinate'], binding_limit=limits['models'])
            owner = controller['TurtleNativeController'](engine, request=native.request,
                      status=native.status, wait=run_sync, limits=limits)
            if not owner.ready():
                owner.revoke()
                raise RuntimeError('A partida ainda não confirmou as referências desta execução.')
            return owner
        except BaseException:
            if sys.modules.get('turtle') is module:
                del sys.modules['turtle']
            raise

    def install_pgzero(self, directory, exchange, decode, native=None, reference_source=None,
                       controller_source=None, native_limits_json=None):
        # Pygame Zero runs like `pgzrun main.py`: the program's top level runs first with the
        # built-in names already present, then the game loop starts. `import pgzrun` and
        # `pgzrun.go()` stay valid (runner mode). Author modules keep precedence.
        if self._main is None or 'pgzero' in sys.modules:
            raise RuntimeError('O Pygame Zero não pode ser preparado nesta execução.')
        if self._multiplayer_requested and native is None:
            raise RuntimeError('O executor não forneceu as referências reais desta partida.')
        if native is not None and (not self._multiplayer_requested or self._started or
                                   self._multiplayer_native is not None):
            raise RuntimeError('As referências desta partida não podem ser substituídas.')
        sys.path.insert(1, directory)
        sys.meta_path.insert(0, _NoPygameFinder())
        sys._pgzrun = True
        if native is not None:
            self._check_pgzero_origin(directory)
        from pgzero import _sz, runner
        owner = None
        if native is not None:
            owner = self._multiplayer_native = self._install_pgzero_native(
                native, reference_source, controller_source, native_limits_json)

        def transport(header, payload):
            # A Uint8Array copy crosses the boundary: no PyProxy for the browser to keep or free.
            # The reply is the text, or [text, pixels] when the browser sends bytes back.
            reply = run_sync(exchange(header, to_js(payload)))
            if isinstance(reply, str):
                return reply, None
            return str(reply[0]), reply[1].to_bytes()

        def decoder(path):
            # One copy into Python memory (to_bytes), not two.
            return run_sync(decode(path)).to_bytes()

        _sz.configure(transport, decoder, str(Path.cwd()),
                      checkpoint=self._checkpoint if self._mission is not None or self._multiplayer_requested else None,
                      mission=self._mission is not None, native=owner)
        if owner is not None:
            # Pygame Zero calls draw() only on a change: what the room changes is one.
            self._multiplayer_room_changed = native.changed
            self._multiplayer_redraw = _sz.request_redraw
        runner.prepare_mod(self._main)
        self._after_main = lambda: runner.run_mod(self._main)

    @staticmethod
    def _check_pgzero_origin(directory):
        # Preserve the normal import priority. A learner's pgzero.py/package wins in solo;
        # multiplayer refuses it before evaluating the learner module, never overrides it.
        from importlib.util import find_spec
        spec = find_spec('pgzero')
        expected = (Path(directory) / 'pgzero' / '__init__.py').resolve()
        if (spec is None or type(spec.origin) is not str or
                Path(spec.origin).resolve() != expected or
                type(spec.loader) is not SourceFileLoader or
                list(spec.submodule_search_locations or ()) != [str(expected.parent)]):
            raise RuntimeError('O arquivo pgzero do projeto não pode substituir o motor desta partida.')

    def _install_pgzero_native(self, native, reference_source, controller_source, limits_json):
        # Sources/capability are supplied only by the admitted Worker owner. Never read them
        # from a project file or accept a replacement for a source that was already installed.
        if (any(type(source) is not str or not 0 < len(source) <= 262144
                for source in (reference_source, controller_source)) or
                type(limits_json) is not str or len(limits_json) > 16384):
            raise TypeError('O executor não forneceu o controlador completo da partida.')
        actor, game, screen = (sys.modules.get(name) for name in
                               ('pgzero.actor', 'pgzero.game', 'pgzero.screen'))
        from pgzero import _sz
        if actor is None:
            from pgzero import actor
        if game is None or screen is None:
            from pgzero import game, screen
        references = {'__name__': '_sz_pgzero_execution_references'}
        controller = {'__name__': '_sz_pgzero_execution_controller'}
        exec(compile(reference_source, '<referências Pygame Zero do Estúdio>', 'exec', dont_inherit=True), references)
        exec(compile(controller_source, '<controlador Pygame Zero do Estúdio>', 'exec', dont_inherit=True), controller)
        limits = json.loads(limits_json)
        engine = references['PgzeroNativeEngine'](actor, _sz, game, screen, self._main,
                  coordinate_limit=limits['coordinate'], binding_limit=limits['models'])
        owner = controller['PgzeroNativeController'](engine, request=native.request,
                  status=native.status, wait=run_sync, limits=limits)
        if not owner.ready():
            owner.revoke()
            raise RuntimeError('A partida ainda não confirmou as referências desta execução.')
        return owner

    def install_pygame(self, directory, exchange, decode, native=None, reference_source=None,
                       controller_source=None, native_limits_json=None):
        # The real pygame-ce (extracted into this directory with its host bridge) draws; the
        # Pygame Zero frame transport carries the screen, input and sounds. Author modules keep
        # precedence: a project with its own pygame.py gets no bridge at all (alone). In the
        # protected multiplayer execution the project's pygame/_szpygame/pgzero are refused.
        if self._main is None or 'pygame' in sys.modules:
            raise RuntimeError('O Pygame-ce não pode ser preparado nesta execução.')
        if self._multiplayer_requested and native is None:
            raise RuntimeError('O executor não forneceu as referências reais desta partida.')
        if native is not None and (not self._multiplayer_requested or self._started or
                                   self._multiplayer_native is not None):
            raise RuntimeError('As referências desta partida não podem ser substituídas.')
        sys.path.insert(1, directory)
        if native is not None:
            self._check_pygame_origin(directory)
        from pgzero import _sz

        def transport(header, payload):
            reply = run_sync(exchange(header, to_js(payload)))
            if isinstance(reply, str):
                return reply, None
            return str(reply[0]), reply[1].to_bytes()

        _sz.configure(transport, None, str(Path.cwd()),
                      checkpoint=self._checkpoint if self._mission is not None or self._multiplayer_requested else None,
                      mission=self._mission is not None)
        own = Path(sys.path[0])
        if (own / 'pygame.py').is_file() or (own / 'pygame' / '__init__.py').is_file():
            return
        import _szpygame
        _szpygame.install(mission=self._mission is not None)
        if native is not None:
            self._multiplayer_native = self._install_pygame_native(
                native, reference_source, controller_source, native_limits_json)

    @staticmethod
    def _check_pygame_origin(directory):
        # Preserve the normal import priority. A learner's pygame.py/package (or a copy of the
        # bridge or of pgzero) wins in solo; multiplayer refuses it before evaluating the learner
        # module, never overrides it.
        from importlib.util import find_spec
        for name in ('pygame', '_szpygame', 'pgzero'):
            spec = find_spec(name)
            expected = (Path(directory) / name / '__init__.py').resolve()
            if (spec is None or type(spec.origin) is not str or
                    Path(spec.origin).resolve() != expected or
                    type(spec.loader) is not SourceFileLoader or
                    [str(Path(item).resolve()) for item in spec.submodule_search_locations or ()]
                    != [str(expected.parent)]):
                raise RuntimeError('O arquivo ' + name +
                                   ' do projeto não pode substituir o motor desta partida.')

    def _install_pygame_native(self, native, reference_source, controller_source, limits_json):
        # Sources/capability are supplied only by the admitted Worker owner. Never read them
        # from a project file or accept a replacement for a source that was already installed.
        if (any(type(source) is not str or not 0 < len(source) <= 262144
                for source in (reference_source, controller_source)) or
                type(limits_json) is not str or len(limits_json) > 16384):
            raise TypeError('O executor não forneceu o controlador completo da partida.')
        import pygame
        references = {'__name__': '_sz_pygame_execution_references'}
        controller = {'__name__': '_sz_pygame_execution_controller'}
        exec(compile(reference_source, '<referências pygame-ce do Estúdio>', 'exec', dont_inherit=True), references)
        exec(compile(controller_source, '<controlador pygame-ce do Estúdio>', 'exec', dont_inherit=True), controller)
        limits = json.loads(limits_json)
        engine = references['PygameNativeEngine'](pygame, coordinate_limit=limits['coordinate'],
                                                  binding_limit=limits['models'])
        owner = controller['PgzeroNativeController'](engine, request=native.request,
                  status=native.status, wait=run_sync, limits=limits,
                  closed_message=references['CLOSED_MESSAGE'])
        if not owner.ready():
            owner.revoke()
            raise RuntimeError('A partida ainda não confirmou as referências desta execução.')
        engine.install(owner.motion_state)
        return owner

    def install_raylib(self, directory, exchange, decode, mode, native=None, reference_source=None,
                       controller_source=None, native_limits_json=None):
        # pyray/raylib like `pip install raylib` on the desktop: the program draws in its own
        # loop and each end_drawing() is one exchange with the browser. One module serves the
        # two extensions; `mode` ("2d" or "3d") says which one the project installed.
        # Author modules keep precedence (sys.path[0] is the project) when alone; in the protected
        # multiplayer execution the project's pyray/raylib/_szraylib are refused.
        if self._main is None or '_szraylib' in sys.modules:
            raise RuntimeError('O Raylib não pode ser preparado nesta execução.')
        if mode not in ('2d', '3d'):
            raise RuntimeError('Extensão Raylib desconhecida.')
        if self._multiplayer_requested and native is None:
            raise RuntimeError('O executor não forneceu as referências reais desta partida.')
        if native is not None and (not self._multiplayer_requested or self._started or
                                   self._multiplayer_native is not None):
            raise RuntimeError('As referências desta partida não podem ser substituídas.')
        sys.path.insert(1, directory)
        if native is not None:
            self._check_raylib_origin(directory)
        import _szraylib

        def transport(header, payload):
            reply = run_sync(exchange(header, to_js(payload)))
            if isinstance(reply, str):
                return reply, None
            return str(reply[0]), reply[1].to_bytes()

        def decoder(path):
            return run_sync(decode(path)).to_bytes()

        _szraylib.configure(transport, decoder, str(Path.cwd()), mode,
                           checkpoint=self._checkpoint if self._mission is not None or self._multiplayer_requested else None)
        if native is not None:
            self._multiplayer_native = self._install_raylib_native(
                mode, native, reference_source, controller_source, native_limits_json)

    @staticmethod
    def _check_raylib_origin(directory):
        # Preserve the normal import priority. A learner's pyray.py/raylib.py (or a copy of the
        # Studio module) wins alone; multiplayer refuses it before evaluating the learner module,
        # never overrides it.
        from importlib.util import find_spec
        for name in ('pyray', 'raylib', '_szraylib'):
            spec = find_spec(name)
            expected = (Path(directory) / name / '__init__.py').resolve()
            if (spec is None or type(spec.origin) is not str or
                    Path(spec.origin).resolve() != expected or
                    type(spec.loader) is not SourceFileLoader or
                    [str(Path(item).resolve()) for item in spec.submodule_search_locations or ()]
                    != [str(expected.parent)]):
                raise RuntimeError('O arquivo ' + name +
                                   ' do projeto não pode substituir o motor desta partida.')

    def _install_raylib_native(self, mode, native, reference_source, controller_source, limits_json):
        # Sources/capability are supplied only by the admitted Worker owner. Never read them
        # from a project file or accept a replacement for a source that was already installed.
        if (any(type(source) is not str or not 0 < len(source) <= 262144
                for source in (reference_source, controller_source)) or
                type(limits_json) is not str or len(limits_json) > 16384):
            raise TypeError('O executor não forneceu o controlador completo da partida.')
        from _szraylib import _rt, _structs
        references = {'__name__': '_sz_raylib_execution_references'}
        controller = {'__name__': '_sz_raylib_execution_controller'}
        exec(compile(reference_source, '<referências Raylib do Estúdio>', 'exec', dont_inherit=True), references)
        exec(compile(controller_source, '<controlador Raylib do Estúdio>', 'exec', dont_inherit=True), controller)
        limits = json.loads(limits_json)
        engine = references['RaylibNativeEngine'](_rt, _structs, mode,
                  coordinate_limit=limits['coordinate'], binding_limit=limits['models'])
        owner = controller['PgzeroNativeController'](engine, request=native.request,
                  status=native.status, wait=run_sync, limits=limits,
                  closed_message=references['CLOSED_MESSAGE'])
        if not owner.ready():
            owner.revoke()
            raise RuntimeError('A partida ainda não confirmou as referências desta execução.')
        engine.install(owner.motion_state)
        return owner

    def install_audio(self, directory, exchange):
        # Author modules keep precedence. This adds media, not an unofficial turtle method.
        if self._main is None or '_sz_audio_runtime' in sys.modules:
            raise RuntimeError('O canal de áudio não pode ser preparado nesta execução.')
        sys.path.insert(1, directory)
        transport = types.ModuleType('_sz_audio_runtime')
        transport.exchange = exchange
        transport.root = str(Path.cwd())
        sys.modules[transport.__name__] = transport

    def install_saved_files(self, root, protected, sizes, report, folders='[]'):
        import builtins
        if self._main is None or getattr(builtins.open, '_sz_saved_files', False):
            raise RuntimeError('Os arquivos do jogo não podem ser preparados nesta execução.')
        watcher = _SavedFiles(root, json.loads(protected), json.loads(sizes), report,
                              builtins.open, json.loads(folders))
        self._saved_files = watcher
        watcher.install(builtins)

    def install_activity(self, source, definition, requested, publish, console_matches):
        if self._grader is not None or self._main is None:
            raise RuntimeError('A atividade não pode ser preparada nesta execução.')
        namespace = {'__name__': '_sz_activity_runtime'}
        exec(compile(source, '<executor de atividade>', 'exec', dont_inherit=True), namespace)
        self._grader = namespace['_StudioActivity'](
            definition, self._main.__dict__, requested, publish, console_matches)

    def grade_activity(self):
        if self._grader is None:
            raise RuntimeError('Esta execução não tem atividade.')
        self._grader.checkpoint()

    def execute(self):
        self._started = True
        try:
            source = Path(self._entrypoint).read_bytes()
            if self._modules is not None:
                self._modules.record_main(source)
            try:
                exec(compile(source, self._entrypoint, "exec", dont_inherit=True), self._main.__dict__)
            finally:
                if self._modules is not None:
                    self._modules.finish_main()
            self._multiplayer_module_ready = True
            if self._multiplayer is not None:
                self._checkpoint()
            if self._after_main is not None:
                self._after_main()
            result = {"ok": True, "text": ""}
        except SystemExit as error:
            try:
                self.release_multiplayer()
            except BaseException:
                pass
            # Like CPython: sys.exit() ends the program without a traceback. A number is only
            # the exit status; any other value is printed to stderr first.
            if error.code is not None and not isinstance(error.code, int):
                try:
                    print(error.code, file=sys.stderr)
                except BaseException as failure:
                    result = self._failure(failure)
                    return self._finish(result)
            result = {"ok": True, "text": ""}
        except BaseException as error:
            result = self._failure(error)
        return self._finish(result)

    def evaluate(self, source):
        try:
            if self._multiplayer is not None:
                self._checkpoint()
            result = run_sync(eval_code_async(
                source, self._main.__dict__, filename="<console>", dedent=False,
            ))
            if self._multiplayer is not None:
                self._checkpoint()
            result = {"ok": True, "text": "" if result is None else _bounded_text(repr(result), 8000)}
        except BaseException as error:
            result = self._failure(error)
        return self._finish(result)

    def _finish(self, result):
        saved = getattr(self, '_saved_files', None)
        if saved is not None:
            saved.flush_open()
        backend = sys.modules.get('_sz_turtle_runtime._sz_turtle_backend')
        if backend is not None:
            try:
                backend.present_pending()
            except Exception as error:
                if self._multiplayer_requested and result["ok"]:
                    result = self._failure(error)
        # Draining the JS ring cannot flush CPython's TextIOWrapper. Deliver
        # partial prints before success/error/REPL completion, without adding LF.
        for stream in (sys.stdout, sys.stderr):
            try:
                if stream is not None and not getattr(stream, "closed", False):
                    stream.flush()
            except BaseException as error:
                if result["ok"]:
                    result = self._failure(error)
        if not result["ok"]:
            try:
                self.release_multiplayer()
            except BaseException:
                pass
        return json.dumps(result)

    @staticmethod
    def _failure(error):
        # A user exception may override __str__; keep that failure in the worker.
        try:
            message = _bounded_text(str(error), 4000)
        except BaseException:
            message = _bounded_text(type(error).__name__, 4000)
        try:
            formatted = _bounded_ends("".join(traceback.format_exception(error)), 3000, 11000)
        except BaseException:
            formatted = message
        return {"ok": False, "text": message, "traceback": formatted}


_StudioExecution()
