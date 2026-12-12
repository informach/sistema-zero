"""Own-source module instances captured through the public importlib loader protocol.

Observation never imports, follows descriptors, or trusts mutable __file__/__name__.
This is provenance inside a disposable worker, not a sandbox against Python introspection.
SDK modules/namespace packages/custom loaders need their own curated contract; this
registry deliberately refuses to invent a source identity for them.
"""
import builtins
import hashlib
import os
import sys
import types
import unicodedata
from importlib.machinery import PathFinder, SourceFileLoader


_NATIVE_COMPILE = compile
_SHA256 = hashlib.sha256


class _StudioModuleIdentityError(RuntimeError):
    pass


class _StudioModulePendingError(RuntimeError):
    pass


def _name(value, dotted=False):
    if type(value) is not str or not 1 <= len(value) <= (1024 if dotted else 256):
        raise _StudioModuleIdentityError('O endereço do módulo é inválido.')
    parts = value.split('.') if dotted else [value]
    if any(not part.isidentifier() or unicodedata.normalize('NFKC', part) != part
           for part in parts):
        raise _StudioModuleIdentityError('O endereço do módulo é inválido.')
    return value


class _RecordedSourceLoader(SourceFileLoader):
    def __init__(self, original, registry, relative):
        super().__init__(original.name, original.path)
        self._registry = registry
        self._relative = relative
        self._loading = False
        self._compiled = None
        self._cache_read = None
        self._source_compiled = False

    def get_data(self, path):
        data = super().get_data(path)
        if self._loading and path != self.path:
            self._cache_read = _SHA256(data).hexdigest()
        return data

    def source_to_code(self, data, path='<string>', **options):
        native = builtins.compile is _NATIVE_COMPILE
        if self._loading:
            self._source_compiled = True
        code = super().source_to_code(data, path, **options)
        if self._loading and native and builtins.compile is _NATIVE_COMPILE:
            self._compiled = (self._registry.note_source(self._relative, data), code)
        return code

    def set_data(self, path, data, **options):
        super().set_data(path, data, **options)
        if self._loading and self._compiled is not None:
            # Opaque bytes produced by this stock loader after its native
            # compilation. Never parse/normalize/reconstruct bytecode ourselves.
            self._registry.remember_cache(self._relative, self._compiled[0], data)

    def exec_module(self, module):
        self._registry.records.pop(id(module), None)
        self._loading = True
        self._compiled = None
        self._cache_read = None
        self._source_compiled = False
        try:
            code = self.get_code(self.name)
            receipt = self._compiled
            cache_read = self._cache_read
            source_compiled = self._source_compiled
        finally:
            self._loading = False
            self._compiled = None
            self._cache_read = None
        if code is None:
            raise ImportError(f'cannot load module {self.name!r} when get_code() returns None', name=self.name)
        source_sha = self._registry.source_identity(
            self._relative, self.path, code, receipt, cache_read,
            source_compiled, self.get_data, self.path_stats)
        record = self._registry.register(module, self.name, self._relative, source_sha)
        try:
            exec(code, types.ModuleType.__getattribute__(module, '__dict__'))
        except BaseException:
            if record is not None:
                record['failed'] = True
            raise
        finally:
            if record is not None:
                record['initializing'] = False


class _StudioModuleRegistry:
    pending_error = _StudioModulePendingError
    MAX_FILES = 80
    MAX_FILE_BYTES = 1024 * 1024
    MAX_SOURCE_BYTES = 2 * 1024 * 1024
    MAX_INSTANCES = 512

    def __init__(self, root, main, entrypoint, paths):
        self.root = os.path.realpath(root)
        self.main = main
        self.entrypoint = entrypoint
        self.sources = set()
        self.records = {}
        self.source_receipts = set()
        self.source_bytes = 0
        self.cache_receipts = {}
        self.sequence = 0
        self.available = True
        self.installed = False
        if (type(paths) is not list or len(paths) > self.MAX_FILES or
                len(set(paths)) != len(paths)):
            self.available = False
            return
        total = 0
        for relative in paths:
            if (type(relative) is not str or not relative.endswith('.py') or
                    len(relative) > 240 or '\\' in relative or
                    any(part in ('', '.', '..') for part in relative.split('/'))):
                raise _StudioModuleIdentityError('O inventário do projeto é inválido.')
            absolute = os.path.realpath(os.path.join(self.root, relative))
            if not absolute.startswith(self.root + os.sep):
                raise _StudioModuleIdentityError('O arquivo não pertence ao snapshot.')
            size = os.stat(absolute).st_size
            total += size
            if size > self.MAX_FILE_BYTES or total > self.MAX_SOURCE_BYTES:
                self.sources.clear()
                self.available = False
                return
            self.sources.add(relative)
        if entrypoint not in self.sources:
            raise _StudioModuleIdentityError('O arquivo inicial não consta do snapshot.')
        # Adapt exactly the standard filesystem finder at its existing position.
        # Other finders retain their order and are called only once by Python.
        for index, finder in enumerate(sys.meta_path):
            if finder is PathFinder:
                sys.meta_path[index] = self
                self.installed = True
                break
        if not self.installed:
            self.available = False

    def close(self):
        if self.installed:
            sys.meta_path[:] = [PathFinder if finder is self else finder for finder in sys.meta_path]
        self.installed = False
        self.available = False
        self.records.clear()
        self.source_receipts.clear()
        self.source_bytes = 0
        self.cache_receipts.clear()
        self.sources.clear()

    def note_source(self, relative, source):
        if not self.available:
            return None
        if type(source) is not bytes or len(source) > self.MAX_FILE_BYTES:
            self.available = False
            return None
        source_sha = _SHA256(source).hexdigest()
        key = (relative, source_sha)
        if key not in self.source_receipts:
            self.source_bytes += len(source)
            if self.source_bytes > self.MAX_SOURCE_BYTES:
                self.available = False
                return None
            self.source_receipts.add(key)
        return source_sha

    def remember_cache(self, relative, source_sha, encoded):
        if source_sha is None:
            return
        key = (relative, _SHA256(encoded).hexdigest())
        if key not in self.cache_receipts and len(self.cache_receipts) >= self.MAX_INSTANCES:
            self.available = False
            return
        self.cache_receipts[key] = source_sha

    def source_identity(self, relative, filename, code, receipt, cache_read,
                        source_compiled, read_data, path_stats):
        if not self.available or type(code) is not types.CodeType:
            return None
        if receipt is not None and receipt[1] is code:
            return receipt[0]
        if source_compiled or cache_read is None:
            return None
        expected = self.cache_receipts.get((relative, cache_read))
        if expected is None:
            return None
        # The loader executed exactly a previously witnessed bytecode buffer.
        # Match current source too; a timestamp/size collision grants no receipt.
        try:
            if path_stats(filename)['size'] > self.MAX_FILE_BYTES:
                self.available = False
                return None
            source = read_data(filename)
        except OSError:
            # Observation unavailable; the already loaded code still executes.
            return None
        if len(source) > self.MAX_FILE_BYTES:
            self.available = False
            return None
        source_sha = _SHA256(source).hexdigest()
        return source_sha if source_sha == expected else None

    def register(self, module, name, relative, source_sha):
        if not self.available or source_sha is None:
            return None
        self.sequence += 1
        if self.sequence > self.MAX_INSTANCES:
            self.available = False
            return None
        # Retain the object, not only id(): a removed module's id cannot be reused
        # to impersonate it. Reimported copies and aliases to old copies stay distinct.
        record = {'object': module, 'name': name, 'file': relative,
                  'sha256': source_sha, 'instance': self.sequence, 'failed': False,
                  'initializing': True}
        self.records[id(module)] = record
        return record

    def record_main(self, source):
        if not self.available or builtins.compile is not _NATIVE_COMPILE:
            return None
        if len(source) > self.MAX_FILE_BYTES:
            self.available = False
            return None
        return self.register(self.main, '__main__', self.entrypoint,
                             _SHA256(source).hexdigest())

    def invalidate_caches(self):
        PathFinder.invalidate_caches()

    def finish_main(self):
        record = self.records.get(id(self.main))
        if record is not None:
            record['initializing'] = False

    def find_spec(self, fullname, path=None, target=None):
        spec = PathFinder.find_spec(fullname, path, target)
        if spec is None:
            return None
        loader = spec.loader
        if type(loader) is SourceFileLoader and type(spec.origin) is str:
            absolute = os.path.realpath(spec.origin)
            prefix = self.root + os.sep
            if absolute.startswith(prefix):
                relative = absolute[len(prefix):].replace(os.sep, '/')
                if relative in self.sources and os.path.realpath(loader.path) == absolute:
                    spec.loader = _RecordedSourceLoader(loader, self, relative)
        return spec

    def resolve(self, address, require_callable=False):
        if not self.available or not self.installed:
            raise _StudioModuleIdentityError('A identidade dos módulos não está disponível.')
        if type(address) is not dict or set(address) != {'path', 'modules'}:
            raise _StudioModuleIdentityError('O endereço da sonda é inválido.')
        path, modules = address['path'], address['modules']
        if (type(path) is not list or not 1 <= len(path) <= 32 or
                type(modules) is not list or len(modules) != len(path)):
            raise _StudioModuleIdentityError('O endereço da sonda excede o limite.')
        for part in path:
            _name(part)
        for witness in modules:
            if type(witness) is not dict or set(witness) != {'name', 'file', 'sha256'}:
                raise _StudioModuleIdentityError('A identidade do módulo é inválida.')
            _name(witness['name'], dotted=True)
        current = self.main if modules[0]['name'] == '__main__' else sys.modules.get(modules[0]['name'])
        instances = []
        for index, (part, witness) in enumerate(zip(path, modules)):
            record = self.records.get(id(current))
            if (type(current) is not types.ModuleType or record is None or
                    record['object'] is not current or record['failed'] or
                    any(record[key] != witness[key] for key in ('name', 'file', 'sha256'))):
                raise _StudioModuleIdentityError('A instância usada pelo programa não pôde ser confirmada.')
            instances.append(record['instance'])
            namespace = types.ModuleType.__getattribute__(current, '__dict__')
            if record['initializing'] and (part not in namespace or
                    (require_callable and index == len(path) - 1 and not callable(namespace[part]))):
                # An import may yield to graphics/input before its definitions.
                # Retain the request; partial namespaces are not wrong answers.
                raise _StudioModulePendingError('O módulo ainda está inicializando.')
            if index == len(path) - 1:
                return part in namespace, namespace.get(part), instances
            if part not in namespace:
                raise _StudioModuleIdentityError('O caminho não alcança uma instância de módulo confirmada.')
            current = namespace[part]
        raise _StudioModuleIdentityError('O endereço da sonda está incompleto.')
