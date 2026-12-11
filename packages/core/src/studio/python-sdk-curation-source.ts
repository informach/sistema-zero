/** Controlled SDK-only program, executed with the ORIGINAL selected SDK.
 * No learner/reference bytes or expected answers belong here. Canonical source. */
export const STUDIO_PYTHON_SDK_CURATION_SOURCE = `# Controlled SDK-only bootstrap. Never include learner/reference source files.
_sz_sdk_initial_globals = dict(globals())
_sz_sdk_sys = __import__('sys')
_sz_sdk_module_type = type(_sz_sdk_sys)
_sz_sdk_initial_cache = dict(_sz_sdk_sys.modules)
_sz_sdk_snapshots = {}
_sz_sdk_class_snapshots = {}
_sz_sdk_raw_names = 0


def _sz_sdk_snapshot_class(cls):
    global _sz_sdk_raw_names
    if type(cls) is not type or id(cls) in _sz_sdk_class_snapshots:
        return
    mro = type.__getattribute__(cls, '__mro__')
    if len(mro) > 128:
        raise RuntimeError('A hierarquia de classes SDK excede o orçamento.')
    for base in mro:
        if type(base) is not type:
            return
        if id(base) not in _sz_sdk_class_snapshots:
            table = dict(type.__getattribute__(base, '__dict__'))
            _sz_sdk_raw_names += len(table)
            if _sz_sdk_raw_names > 100000 or len(_sz_sdk_class_snapshots) >= 4096:
                raise RuntimeError('As classes SDK excedem o orçamento de curadoria.')
            _sz_sdk_class_snapshots[id(base)] = (base, type.__getattribute__(base, '__mro__'), table)


def _sz_sdk_snapshot(module):
    global _sz_sdk_raw_names
    if id(module) in _sz_sdk_snapshots or module is _sz_sdk_initial_cache.get('__main__'):
        return
    if type(module) is not _sz_sdk_module_type:
        _sz_sdk_snapshots[id(module)] = None
        return
    table = _sz_sdk_module_type.__getattribute__(module, '__dict__')
    _sz_sdk_raw_names += len(table)
    if _sz_sdk_raw_names > 100000 or len(_sz_sdk_snapshots) >= 512:
        raise RuntimeError('O ambiente SDK excede o orçamento de curadoria.')
    copied = dict(table)
    # Preserve export contents, not a list later mutated by another SDK import.
    exports = copied.get('__all__')
    exports = tuple(exports) if type(exports) in (list, tuple) and all(type(name) is str for name in exports) else None
    _sz_sdk_snapshots[id(module)] = (copied, exports)
    for value in copied.values():
        _sz_sdk_snapshot_class(value)


for _sz_sdk_value in tuple(_sz_sdk_initial_cache.values()):
    if _sz_sdk_value is not None:
        _sz_sdk_snapshot(_sz_sdk_value)


class _SzSdkLoader:
    def __init__(self, loader):
        self.loader = loader

    def __getattr__(self, name):
        return getattr(self.loader, name)

    def exec_module(self, module):
        self.loader.exec_module(module)
        table = _sz_sdk_module_type.__getattribute__(module, '__dict__') if type(module) is _sz_sdk_module_type else None
        if table is not None:
            if table.get('__loader__') is self:
                table['__loader__'] = self.loader
            spec = table.get('__spec__')
            if spec is not None and spec.loader is self:
                spec.loader = self.loader
        _sz_sdk_snapshot(module)


class _SzSdkFinder:
    def __init__(self, finder):
        self.finder = finder

    def __getattr__(self, name):
        return getattr(self.finder, name)

    def find_spec(self, fullname, path=None, target=None):
        spec = self.finder.find_spec(fullname, path, target)
        if spec is not None and spec.loader is not None and hasattr(spec.loader, 'exec_module'):
            spec.loader = _SzSdkLoader(spec.loader)
        return spec


_sz_sdk_finders = [_SzSdkFinder(finder) for finder in _sz_sdk_sys.meta_path]
_sz_sdk_sys.meta_path[:] = _sz_sdk_finders
try:
    import hashlib as _sz_sdk_hashlib
    import importlib as _sz_sdk_importlib
    from importlib.machinery import ModuleSpec as _sz_sdk_spec_type
    import json as _sz_sdk_json
    import os as _sz_sdk_os
    import unicodedata as _sz_sdk_unicode
except BaseException:
    _sz_sdk_sys.meta_path[:] = [finder.finder if type(finder) is _SzSdkFinder else finder
                              for finder in _sz_sdk_sys.meta_path]
    raise
_sz_sdk_pages = None
_sz_sdk_token = None
_sz_sdk_used = False


def _sz_sdk_name(value, dotted=False):
    return (type(value) is str and 1 <= len(value) <= (1024 if dotted else 256) and
            _sz_sdk_unicode.normalize('NFKC', value) == value and
            (not dotted or len(value.split('.')) <= 128) and
            all(part.isidentifier() for part in (value.split('.') if dotted else [value])))


def _sz_sdk_table(module):
    if type(module) is not _sz_sdk_module_type:
        return None
    return _sz_sdk_module_type.__getattribute__(module, '__dict__')


def _sz_sdk_scalar(value):
    return type(value) in (str, bytes, int, float, complex, bool, tuple, frozenset, type(None))


def _sz_sdk_same(left, right):
    # Scalar values are opaque API slots, never value-alias evidence or a
    # prediction of SDK runtime state (clocks/counters legitimately advance).
    return left is right or (_sz_sdk_scalar(left) and _sz_sdk_scalar(right))


def _sz_sdk_methods(cls):
    captured = _sz_sdk_class_snapshots.get(id(cls))
    if captured is None or captured[0] is not cls:
        return None
    mro = type.__getattribute__(cls, '__mro__')
    if mro is not captured[1]:
        return None
    resolved = {}
    for base in mro:
        original = _sz_sdk_class_snapshots.get(id(base))
        current = type.__getattribute__(base, '__dict__')
        if (original is None or original[0] is not base or
                type.__getattribute__(base, '__mro__') is not original[1] or
                len(current) != len(original[2]) or
                any(key not in current or current[key] is not value for key, value in original[2].items())):
            return None
        for key, value in original[2].items():
            # First MRO slot wins even if it is a property or opaque descriptor.
            # Never invoke descriptors, instantiate SDK classes or inspect students.
            resolved.setdefault(key, value)
    if (resolved.get('__getattribute__') is not object.__getattribute__ or
            '__getattr__' in resolved):
        return None
    groups = {}
    for name, value in resolved.items():
        if _sz_sdk_name(name) and not name.startswith('__') and type(value) is type(_sz_sdk_name):
            groups.setdefault(id(value), []).append(name)
    result = []
    for names in groups.values():
        preferred = object.__getattribute__(resolved[names[0]], '__name__')
        canonical = preferred if preferred in names else min(names)
        result.extend({'name': name, 'canonical': canonical} for name in names)
    return sorted(result, key=lambda item: item['name'])


def _sz_sdk_collect(roots):
    if type(roots) is not list or len(roots) > 32 or len(set(roots)) != len(roots):
        raise ValueError('A lista de módulos SDK é inválida.')
    if any(not _sz_sdk_name(root, True) or '_sz_sdk_bootstrap' in root.split('.') for root in roots):
        raise ValueError('O nome do módulo SDK é inválido.')
    for root in roots:
        _sz_sdk_importlib.import_module(root)
    cache = dict(_sz_sdk_sys.modules)
    for name, module in _sz_sdk_initial_cache.items():
        if module is not None and name != '__main__' and cache.get(name) is not module:
            raise RuntimeError('A curadoria alterou uma instância pré-carregada do SDK.')
    groups = {}
    objects = {}
    for name, module in cache.items():
        if module is None or not _sz_sdk_name(name, True) or module is cache.get('__main__'):
            continue
        groups.setdefault(id(module), []).append(name)
        objects[id(module)] = module
    if len(groups) > 512:
        raise RuntimeError('Há módulos SDK demais para esta curadoria.')
    canonical = {}
    tables = {}
    preloaded = {id(module) for module in _sz_sdk_initial_cache.values() if module is not None}
    project_root = _sz_sdk_os.path.realpath(_sz_sdk_os.getcwd()) + _sz_sdk_os.sep
    for identity, names in groups.items():
        module = objects[identity]
        captured = _sz_sdk_snapshots.get(identity)
        table = captured[0] if captured is not None else _sz_sdk_table(module)
        filename = table.get('__file__') if table is not None else None
        if type(filename) is str and _sz_sdk_os.path.realpath(filename).startswith(project_root):
            continue
        candidate = table.get('__name__') if table is not None else None
        canonical[identity] = candidate if candidate in names else sorted(names, key=lambda name: (name.count('.'), len(name), name))[0]
        # An untracked loader cannot grant a complete initial member inventory.
        tables[identity] = captured
    by_name = {name: identity for identity, name in canonical.items()}
    requested = []
    for root in roots:
        module = cache.get(root)
        name = canonical.get(id(module))
        if name is None:
            raise RuntimeError('O módulo solicitado não pertence ao SDK isolado.')
        if root != name and (root not in _sz_sdk_initial_cache or id(module) not in preloaded):
            raise RuntimeError('O alias de cache SDK posterior ao bootstrap é inconclusivo.')
        requested.append(name)
    initial_entries = {name: value for name, value in _sz_sdk_initial_globals.items()
                       if _sz_sdk_name(name) and not name.startswith('__')}
    baseline_values = {}
    all_values = {}
    for identity, captured in tables.items():
        if captured is None:
            continue
        current = _sz_sdk_table(objects[identity])
        for name, value in captured[0].items():
            if _sz_sdk_name(name) and not name.startswith('__') and current is not None and current.get(name) is value:
                pair = (canonical[identity], name)
                all_values.setdefault(id(value), []).append(pair)
                if identity in preloaded:
                    baseline_values.setdefault(id(value), []).append(pair)
    allowed_origins = None
    origin_cache = {}
    def value_origin(value):
        if id(value) in origin_cache:
            return origin_cache[id(value)]
        candidates = [pair for pair in all_values.get(id(value), [])
                      if allowed_origins is None or pair[0] in allowed_origins]
        if not candidates or _sz_sdk_scalar(value):
            return None
        module_name, member_name = None, None
        if type(value) is type(_sz_sdk_name):
            module_name = object.__getattribute__(value, '__module__')
            member_name = object.__getattribute__(value, '__name__')
        else:
            cls = value if type(value) is type else type(value)
            if type(cls) is type:
                fields = type.__getattribute__(cls, '__dict__')
                module_name = fields.get('__module__')
                member_name = type.__getattribute__(cls, '__name__') if cls is value else None
        # Metadata is only a candidate. The SDK owner's captured and current
        # dictionaries must actually hold this very object at that public API.
        if type(module_name) is str:
            owner = canonical.get(id(cache.get(module_name)))
            exact = [pair for pair in candidates if pair[0] == owner and
                     (member_name is None or pair[1] == member_name)]
            if exact:
                origin_cache[id(value)] = sorted(exact)[0]
                return origin_cache[id(value)]
        baseline = [pair for pair in baseline_values.get(id(value), []) if pair in candidates]
        origin_cache[id(value)] = sorted(baseline or candidates)[0]
        return origin_cache[id(value)]
    def initial_target(name, value):
        if id(value) in canonical:
            return {'module': canonical[id(value)], 'member': None}
        if _sz_sdk_scalar(value):
            return None
        origin = value_origin(value)
        return {'module': origin[0], 'member': origin[1]} if origin is not None else None
    globals_out, unknown = [], []
    for name, value in initial_entries.items():
        target = initial_target(name, value)
        if target is None:
            unknown.append(name)
        else:
            globals_out.append({'name': name, 'target': target})
    if 'builtins' not in by_name:
        raise RuntimeError('O SDK não expôs o módulo de builtins.')
    wanted = set(requested + ['builtins'] + [entry['target']['module'] for entry in globals_out])
    # Preserve alternate real providers for injected names. Their preferred
    # defining module may later prove opaque (e.g. a running game module).
    for value in initial_entries.values():
        if not _sz_sdk_scalar(value):
            wanted.update(pair[0] for pair in all_values.get(id(value), []))
    # Inspect requested namespaces and actual API providers, not the whole
    # transitive SDK. Merely referenced dependency modules are explicit opaque
    # shells unless also requested or needed as an API provider.
    referenced = set(wanted)
    queue = list(wanted)
    while queue:
        name = queue.pop()
        identity = by_name.get(name)
        if identity is None:
            raise RuntimeError('A hierarquia do SDK é inconclusiva.')
        related = []
        if '.' in name:
            parent = name.rsplit('.', 1)[0]
            parent_object = cache.get(parent)
            parent_name = canonical.get(id(parent_object))
            if parent_name is None:
                raise RuntimeError('O pacote pai SDK não possui identidade.')
            related.append(parent_name)
        captured = tables[identity]
        if captured is not None:
            for member, value in captured[0].items():
                if _sz_sdk_name(member) and id(value) in canonical:
                    referenced.add(canonical[id(value)])
                elif _sz_sdk_name(member) and not member.startswith('__'):
                    origin = value_origin(value)
                    if origin is not None:
                        related.append(origin[0])
        for alias in groups[identity]:
            if identity in preloaded and alias in _sz_sdk_initial_cache and '.' in alias:
                parent_object = cache.get(alias.rsplit('.', 1)[0])
                if id(parent_object) in canonical:
                    related.append(canonical[id(parent_object)])
        for related_name in related:
            if related_name not in wanted:
                wanted.add(related_name)
                queue.append(related_name)
    referenced.update(wanted)
    # Shells still carry their real identity/kind and a valid parent hierarchy.
    queue = list(referenced)
    while queue:
        name = queue.pop()
        if '.' in name:
            parent = canonical.get(id(cache.get(name.rsplit('.', 1)[0])))
            if parent is None:
                raise RuntimeError('O pacote pai SDK não possui identidade.')
            if parent not in referenced:
                referenced.add(parent)
                queue.append(parent)
    modules = []
    count = 0
    for name in sorted(referenced):
        identity = by_name[name]
        module = objects[identity]
        captured = tables[identity]
        current = _sz_sdk_table(module)
        table = captured[0] if captured is not None else current
        kind = 'module'
        if table is not None and '__path__' in table:
            spec = table.get('__spec__')
            spec_fields = object.__getattribute__(spec, '__dict__') if spec is not None and type(spec) is _sz_sdk_spec_type else {}
            kind = 'namespace' if spec_fields.get('origin') is None else 'package'
        members, exports = None, None
        if name in wanted and captured is not None and current is not None:
            original, original_all = captured
            unchanged = all(key in current and _sz_sdk_same(value, current[key])
                            for key, value in original.items() if _sz_sdk_name(key) and key != '__all__')
            # Importlib adds parent.child on a later import. The projection adds
            # that same relationship when that child is actually imported.
            additions = [key for key in current if key not in original and type(key) is str and not key.startswith('_')]
            unchanged = unchanged and all(id(current[key]) in canonical and
                canonical[id(current[key])].startswith(name + '.') for key in additions)
            now_all = current.get('__all__')
            now_all = tuple(now_all) if type(now_all) in (list, tuple) and all(type(name) is str for name in now_all) else None
            unchanged = unchanged and original_all == now_all
            if unchanged:
                members = []
                for member, value in original.items():
                    if not _sz_sdk_name(member):
                        continue
                    target = canonical.get(id(value))
                    row = {'name': member, 'module': target if target in referenced else None}
                    members.append(row)
                complete_names = all(_sz_sdk_name(key) for key in original if not key.startswith('_'))
                if original_all is not None and all(_sz_sdk_name(key) and key in original for key in original_all):
                    exports = list(dict.fromkeys(original_all))
                elif '__all__' not in original and '__getattr__' not in original and complete_names:
                    exports = 'public'
        count += len(members or []) + (len(exports) if type(exports) is list else 0)
        if count > 16000:
            raise RuntimeError('O inventário público SDK excede o orçamento.')
        modules.append({'name': name, 'kind': kind, 'preloaded': identity in preloaded,
                        'members': members, 'starExports': exports})
    # Canonicalize only AFTER every provider's inventory is validated. Never
    # emit dangling origins into an opaque module or infer aliases by metadata.
    allowed_origins = {module['name'] for module in modules if module['members'] is not None}
    origin_cache.clear()
    for module in modules:
        captured = tables[by_name[module['name']]]
        for row in module['members'] or []:
            value = captured[0][row['name']]
            if id(value) not in canonical and not row['name'].startswith('__'):
                origin = value_origin(value)
                if origin is not None and origin != (module['name'], row['name']):
                    row['origin'] = {'module': origin[0], 'member': origin[1]}
    # Curate classes exposed by the requested API or injected entry globals.
    # Alias providers may be transitive, but unrelated dependency classes do
    # not need hundreds of extra report pages on every objective check.
    class_wanted = {id(value) for value in initial_entries.values() if type(value) is type}
    for name in requested:
        captured = tables[by_name[name]]
        if captured is not None:
            class_wanted.update(id(value) for key, value in captured[0].items()
                                if _sz_sdk_name(key) and not key.startswith('__') and type(value) is type)
    classes = []
    for module in modules:
        captured = tables[by_name[module['name']]]
        for row in module['members'] or []:
            if row['module'] is not None or 'origin' in row or row['name'].startswith('__'):
                continue
            value = captured[0][row['name']]
            if type(value) is not type or id(value) not in class_wanted:
                continue
            methods = _sz_sdk_methods(value)
            if methods is not None:
                count += 1 + len(methods) * 2
                if count > 16000:
                    raise RuntimeError('Os métodos SDK excedem o orçamento público.')
                classes.append({'module': module['name'], 'member': row['name'], 'methods': methods})
    classes.sort(key=lambda item: (item['module'], item['member']))
    globals_out, unknown = [], []
    for name, value in initial_entries.items():
        target = initial_target(name, value)
        if target is None:
            unknown.append(name)
        else:
            globals_out.append({'name': name, 'target': target})
    aliases = []
    for name in sorted(wanted):
        identity = by_name[name]
        if identity not in preloaded:
            continue
        for alias in groups[identity]:
            if alias != name and alias in _sz_sdk_initial_cache:
                if '.' in alias:
                    parent_name, member = alias.rsplit('.', 1)
                    parent = cache.get(parent_name)
                    captured = tables.get(id(parent))
                    if captured is None or captured[0].get(member) is not objects[identity]:
                        raise RuntimeError('O alias de cache não corresponde ao atributo do pai.')
                aliases.append({'name': alias, 'module': name})
    builtins_table = next(module for module in modules if module['name'] == 'builtins')
    if builtins_table['members'] is None:
        raise RuntimeError('Os builtins mudaram durante a curadoria.')
    builtins_out = []
    for row in builtins_table['members']:
        builtins_out.append({'name': row['name'], 'target': {'module': 'builtins', 'member': row['name']}})
    bootstrap_imports = []
    for name, module in _sz_sdk_initial_cache.items():
        if module is _sz_sdk_initial_cache.get('__main__') or module is None or not _sz_sdk_name(name, True):
            continue
        table = _sz_sdk_table(module)
        spec = table.get('__spec__') if table is not None else None
        fields = object.__getattribute__(spec, '__dict__') if spec is not None and type(spec) is _sz_sdk_spec_type else {}
        bootstrap_imports.append({'name': name, 'native': fields.get('origin') in ('built-in', 'frozen')})
    return {'version': 1, 'modules': modules, 'cacheAliases': sorted(aliases, key=lambda item: item['name']),
            'mainGlobals': sorted(globals_out, key=lambda item: item['name']), 'mainUnknown': sorted(unknown),
            'builtins': builtins_out, 'bootstrapImports': sorted(bootstrap_imports, key=lambda item: item['name']),
            'classes': {'version': 1, 'items': classes}}


def _sz_sdk_begin(roots):
    global _sz_sdk_used, _sz_sdk_pages, _sz_sdk_token
    if _sz_sdk_used:
        raise RuntimeError('A curadoria SDK já foi iniciada nesta execução.')
    _sz_sdk_used = True
    try:
        data = _sz_sdk_collect(roots)
    finally:
        _sz_sdk_sys.meta_path[:] = [finder.finder if type(finder) is _SzSdkFinder else finder
                                  for finder in _sz_sdk_sys.meta_path]
    text = _sz_sdk_json.dumps(data, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    encoded = text.encode('utf-8')
    if len(encoded) > 2 * 1024 * 1024:
        raise RuntimeError('O relatório SDK excede o limite.')
    digest = _sz_sdk_hashlib.sha256(encoded).hexdigest()
    pages, part, units = [], [], 0
    for char in text:
        size = 2 if ord(char) > 65535 else 1
        if units + size > 768:
            pages.append(''.join(part))
            part, units = [], 0
        part.append(char)
        units += size
    if part:
        pages.append(''.join(part))
    _sz_sdk_pages = pages
    _sz_sdk_token = digest
    request = _sz_sdk_json.dumps(roots, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    return {'version': 1, 'token': digest, 'sha256': digest, 'pages': len(pages), 'bytes': len(encoded),
            'importsSha256': _sz_sdk_hashlib.sha256(request).hexdigest()}


def _sz_sdk_page(token, index):
    if token != _sz_sdk_token or _sz_sdk_pages is None or type(index) is not int or not 0 <= index < len(_sz_sdk_pages):
        raise ValueError('A página SDK não pertence a esta captura.')
    return _sz_sdk_pages[index]
`
