import { ProjectStructureAnalysisLimitError } from '../learning/project-analysis-limit'
import { ProjectSymbolResolutionError } from '../learning/project-symbol-resolution'
import {
  StudioPortablePathSchema,
  StudioPythonEntrypointSchema,
  StudioSha256Schema,
  studioPortableFileConflict,
} from './project-environment'
import { type StudioPythonBindings, StudioPythonBindingsSchema } from './python-bindings'
import { assertStudioPythonImportStateAccess } from './python-import-state'
import { STUDIO_PYTHON_INSPECTION_LIMITS } from './python-inspection'
import { StudioPythonSdkNamespaceRequiredError } from './python-namespace-demand'
import {
  StudioPythonModuleNameSchema,
  type StudioPythonNamespaceSdk,
  StudioPythonNamespaceSdkSchema,
  StudioPythonPublicNameSchema,
} from './python-namespace-sdk'
import { PYTHON_PUBLIC_NAMESPACE_FEATURE } from './python-runtime-features'
import { STUDIO_PYTHON_STRUCTURE_LIMITS as limits } from './python-structure-limits'

export const STUDIO_PYTHON_NAMESPACE_MODULES_MAX = limits.bindingScopes * 2

export type StudioPythonNamespaceFile = { path: string; bindings?: StudioPythonBindings }
export type StudioPythonNamespaceValue =
  | {
      kind: 'declaration'
      module: string
      file: string
      name: string
      binding: string
      event: number
    }
  | { kind: 'module'; module: string }
  | { kind: 'external'; module: string; name: string }
  | { kind: 'unknown' }
export type StudioPythonNamespaceStorage = {
  module: string
  file: string | null
  name: string
  binding: string | null
  event: number | null
}
export type StudioPythonNamespaceLookup =
  | {
      status: 'candidate'
      context: { revision: string; runtimeManifestSha256: string }
      access: { module: string; path: string[] }
      storage: StudioPythonNamespaceStorage
      value: StudioPythonNamespaceValue
    }
  | {
      status: 'missing-declaration'
      context: { revision: string; runtimeManifestSha256: string }
      access: { module: string; path: string[] }
    }
export type StudioPythonNamespaceImport = {
  from: { module: string; file: string }
  loaded: { module: string; file: string | null; source: 'project' | 'sdk' | 'namespace' }
  kind: 'module' | 'member' | 'star'
  index: number
  binding?: string
  value?: StudioPythonNamespaceValue
  /** Declaration inside a function; never evidence that the import ran. */
  deferred?: true
  /** Captured lexical storage for an opaque imported value, never a live value. */
  retained?: StudioPythonNamespaceStorage
}

type Slot = { storage: StudioPythonNamespaceStorage; value: StudioPythonNamespaceValue }
type Source = 'project' | 'sdk' | 'namespace'
type Module = {
  id: string
  file: string | null
  kind: 'module' | 'package' | 'namespace'
  source: Source
  ownPath: string | null
  packageName: string | null
  slots: Map<string, Slot>
  opaque: boolean
  state: 'initializing' | 'ready'
  facts: StudioPythonBindings | null
  history: Map<string, Set<string>>
  importedValues: Map<string, Map<string, StudioPythonNamespaceValue>>
}
const unknown = (): StudioPythonNamespaceValue => ({ kind: 'unknown' })
const cloneValue = (value: StudioPythonNamespaceValue): StudioPythonNamespaceValue => ({ ...value })

/** Pure declaration/import projection, never an execution or grading proof.
 * Caller MUST verify source hashes, receipt/compiler, revision, private-reference
 * ownership and current authorization first. No source, SDK or learner code runs.
 * The SDK contract belongs to the original execution pin, NOT the new compiler.
 * Only imports reached by module declarations are projected. lookup never imports.
 */
export type StudioPythonNamespaceInput = {
  revision: string
  runtimeManifestSha256: string
  compilerFeatures: readonly string[]
  entrypoint: string
  files: readonly StudioPythonNamespaceFile[]
  directories: readonly string[]
  sdk: StudioPythonNamespaceSdk
  /** Private host only: request missing SDK inventory instead of treating the supplied contract as closed. */
  discoverSdk?: true
}

export function prepareStudioPythonNamespace(input: StudioPythonNamespaceInput) {
  return projectNamespace(input, false)
}

/** Separate declaration-only projection. It can reach imports inside functions,
 * but does not execute them or alter an existing module/probe projection.
 * Use only for static candidates; no initialization, execution or grading proof.
 */
export function prepareStudioPythonImportCandidates(input: StudioPythonNamespaceInput) {
  return projectNamespace(input, true)
}

function projectNamespace(input: StudioPythonNamespaceInput, includeDeferredImports: boolean) {
  let work = limits.nodes * 8,
    chars = STUDIO_PYTHON_INSPECTION_LIMITS.reportBytes * 2
  const spend = (count = 1) => {
    work -= count
    if (work < 0) throw new ProjectStructureAnalysisLimitError()
  }
  function unresolved(): never {
    throw new ProjectSymbolResolutionError()
  }
  function needSdk(name: string): never {
    if (input.discoverSdk) throw new StudioPythonSdkNamespaceRequiredError(name)
    return unresolved()
  }
  // Closed JSON-tree preflight before per-field schema allocation. Also excludes
  // caller-owned graph cycles/aliases; emitted native wire evidence is a JSON tree.
  const stack: { value: unknown; depth: number }[] = [{ value: input, depth: 0 }]
  const seen = new WeakSet<object>()
  while (stack.length) {
    spend()
    const current = stack.pop()
    if (!current) continue
    if (current.depth > limits.bindingDepth) throw new ProjectStructureAnalysisLimitError()
    if (typeof current.value === 'string') {
      chars -= current.value.length
      if (chars < 0) throw new ProjectStructureAnalysisLimitError()
    } else if (current.value !== null && typeof current.value === 'object') {
      if (seen.has(current.value)) unresolved()
      seen.add(current.value)
      for (const value of Object.values(current.value)) {
        if (stack.length >= work) throw new ProjectStructureAnalysisLimitError()
        stack.push({ value, depth: current.depth + 1 })
      }
    }
  }
  if (!input.compilerFeatures.includes(PYTHON_PUBLIC_NAMESPACE_FEATURE)) unresolved()
  const revision = StudioSha256Schema.parse(input.revision)
  const runtimeManifestSha256 = StudioSha256Schema.parse(input.runtimeManifestSha256)
  const entrypoint = StudioPythonEntrypointSchema.parse(input.entrypoint)
  const sdk = StudioPythonNamespaceSdkSchema.parse(input.sdk)
  if (sdk.runtimeManifestSha256 !== runtimeManifestSha256 || sdk.projectRevision !== revision)
    unresolved()
  if (input.files.length > limits.bindings || input.directories.length > limits.bindings)
    throw new ProjectStructureAnalysisLimitError()
  const files = new Map<string, StudioPythonNamespaceFile>()
  let sourceCount = 0,
    sourceBytes = 0
  for (const file of input.files) {
    spend()
    const path = StudioPortablePathSchema.parse(file.path)
    if (files.has(path)) unresolved()
    if (file.bindings !== undefined) {
      if (!/\.pyi?$/.test(path)) unresolved()
      if (++sourceCount > STUDIO_PYTHON_INSPECTION_LIMITS.files)
        throw new ProjectStructureAnalysisLimitError()
      const bindings = StudioPythonBindingsSchema.parse(file.bindings)
      sourceBytes += new TextEncoder().encode(JSON.stringify(bindings)).byteLength
      if (sourceBytes > STUDIO_PYTHON_INSPECTION_LIMITS.reportBytes)
        throw new ProjectStructureAnalysisLimitError()
      files.set(path, { path, bindings })
    } else files.set(path, { path })
  }
  if (studioPortableFileConflict([...files.keys()]) || !files.has(entrypoint)) unresolved()
  const directories = new Set<string>()
  const addParents = (path: string) => {
    const parts = path.split('/')
    for (let index = 1; index < parts.length; index++) {
      spend()
      directories.add(parts.slice(0, index).join('/'))
    }
  }
  for (const path of files.keys()) addParents(path)
  const explicit = new Set<string>()
  for (const raw of input.directories) {
    const path = StudioPortablePathSchema.parse(raw)
    if (explicit.has(path) || files.has(path)) unresolved()
    explicit.add(path)
    directories.add(path)
    addParents(path)
  }
  if (
    studioPortableFileConflict([...files.keys()], [...explicit]) ||
    [...directories].some((path) => files.has(path))
  )
    unresolved()
  const root = entrypoint.includes('/') ? entrypoint.slice(0, entrypoint.lastIndexOf('/') + 1) : ''
  const sdkModules = new Map(sdk.modules.map((module) => [module.name, module]))
  const builtinNames = new Map(sdk.builtins.map((entry) => [entry.name, entry]))
  const modules = new Map<string, Module>()
  const sourceModules: Module[] = []
  const importGraph: StudioPythonNamespaceImport[] = []
  const recordImport = (
    from: Module,
    loaded: Module,
    kind: StudioPythonNamespaceImport['kind'],
    index: number,
    value?: StudioPythonNamespaceValue,
    binding?: string,
    deferred = false,
  ) => {
    spend()
    if (!from.file) unresolved()
    if (importGraph.length >= limits.nodes) throw new ProjectStructureAnalysisLimitError()
    const item = from.facts?.imports[index]
    const retained =
      includeDeferredImports && value?.kind === 'unknown' && item?.kind === 'member'
        ? loaded.slots.get(item.imported)?.storage
        : undefined
    importGraph.push({
      from: { module: from.id, file: from.file },
      loaded: { module: loaded.id, file: loaded.file, source: loaded.source },
      kind,
      index,
      ...(binding ? { binding } : {}),
      ...(value ? { value: cloneValue(value) } : {}),
      ...(deferred ? { deferred: true as const } : {}),
      ...(retained?.file && retained.binding ? { retained: { ...retained } } : {}),
    })
  }
  const cachedAliases = new Map<string, Module>()
  // A preloaded namespace's existing __path__ is runtime state. Without a
  // project-scoped portion contract, an overlapping folder cannot be guessed.
  const ambiguousNamespaces = new Set(
    sdk.modules
      .filter(
        (module) =>
          module.preloaded &&
          module.kind === 'namespace' &&
          directories.has(`${root}${module.name.replaceAll('.', '/')}`),
      )
      .map((module) => module.name),
  )
  const maxModules = STUDIO_PYTHON_NAMESPACE_MODULES_MAX
  const setSlot = (
    module: Module,
    name: string,
    value: StudioPythonNamespaceValue,
    binding: string | null = null,
    event: number | null = null,
  ) => {
    spend()
    if (!module.slots.has(name) && module.slots.size >= limits.bindings)
      throw new ProjectStructureAnalysisLimitError()
    module.slots.set(name, {
      storage: { module: module.id, file: module.file, name, binding, event },
      value,
    })
    if (value.kind === 'module' || value.kind === 'external') {
      let values = module.importedValues.get(name)
      if (!values) {
        values = new Map()
        module.importedValues.set(name, values)
      }
      values.set(JSON.stringify(value), cloneValue(value))
    }
    if (value.kind === 'module') {
      let history = module.history.get(name)
      if (!history) {
        history = new Set()
        module.history.set(name, history)
      }
      history.add(value.module)
    }
  }
  const make = (value: Omit<Module, 'slots' | 'history' | 'importedValues' | 'state'>) => {
    spend()
    if (modules.size >= maxModules) throw new ProjectStructureAnalysisLimitError()
    const module: Module = {
      ...value,
      slots: new Map(),
      history: new Map(),
      importedValues: new Map(),
      state: 'initializing',
    }
    modules.set(module.id, module)
    return module
  }
  const sdkValue = (target: {
    module: string
    member: string | null
  }): StudioPythonNamespaceValue => {
    const module = loadSdk(target.module)
    if (target.member === null) return { kind: 'module', module: module.id }
    return module.slots.get(target.member)?.value ?? unresolved()
  }
  const loadSdk = (name: string): Module => {
    spend()
    const cached = modules.get(name)
    if (cached)
      return cached.source === 'sdk' || cached.source === 'namespace' ? cached : unresolved()
    const descriptor = sdkModules.get(name) ?? unresolved()
    const module = make({
      id: name,
      file: null,
      kind: descriptor.kind,
      source: 'sdk',
      ownPath: null,
      packageName:
        descriptor.kind === 'module'
          ? name.includes('.')
            ? name.slice(0, name.lastIndexOf('.'))
            : null
          : name,
      opaque: descriptor.members === null,
      facts: null,
    })
    for (const member of descriptor.members ?? []) {
      setSlot(
        module,
        member.name,
        member.module === null
          ? {
              kind: 'external',
              module: member.origin?.module ?? name,
              name: member.origin?.member ?? member.name,
            }
          : { kind: 'module', module: loadSdk(member.module).id },
      )
    }
    module.state = 'ready'
    return module
  }
  const own = (name: string, parent: Module | null) => {
    if (parent?.source === 'sdk' || parent?.kind === 'module') return null
    const path = parent
      ? `${parent.ownPath}/${name.slice(name.lastIndexOf('.') + 1)}`
      : `${root}${name}`
    if (files.has(`${path}/__init__.py`))
      return { file: `${path}/__init__.py`, path, kind: 'package' as const }
    if (files.has(`${path}.py`)) return { file: `${path}.py`, path, kind: 'module' as const }
    if (directories.has(path)) return { file: null, path, kind: 'namespace' as const }
    return null
  }
  const moduleValue = (module: Module): StudioPythonNamespaceValue => ({
    kind: 'module',
    module: module.id,
  })
  const read = (module: Module, name: string, allowUnbound = false): Slot | undefined => {
    spend()
    if (module.opaque) {
      if (module.source !== 'project') needSdk(module.id)
      unresolved()
    }
    const slot = module.slots.get(name)
    if (slot) return slot
    if (module.state === 'initializing' && !allowUnbound) unresolved()
    return undefined
  }
  const member = (module: Module, name: string): StudioPythonNamespaceValue => {
    const present = read(module, name, module.kind !== 'module')
    if (present) return present.value
    if (module.kind !== 'module') return moduleValue(load(`${module.id}.${name}`))
    return unresolved()
  }
  const implicitModuleNames = new Set([
    '__name__',
    '__package__',
    '__loader__',
    '__spec__',
    '__file__',
    '__cached__',
    '__builtins__',
    '__doc__',
  ])
  const follow = (
    module: Module,
    path: readonly string[],
    builtin = false,
    owners?: Module[],
    opaqueObjectMember = false,
  ): Slot | undefined => {
    spend(path.length)
    owners?.push(module)
    let slot = read(module, path[0] ?? unresolved(), builtin)
    if (!slot && module.source === 'project' && implicitModuleNames.has(path[0] ?? ''))
      slot = {
        storage: {
          module: module.id,
          file: module.file,
          name: path[0] ?? unresolved(),
          binding: null,
          event: null,
        },
        value: unknown(),
      }
    if (!slot && builtin) {
      const initial = builtinNames.get(path[0] ?? '')
      if (initial)
        slot = {
          storage: {
            module: module.id,
            file: module.file,
            name: initial.name,
            binding: null,
            event: null,
          },
          value: sdkValue(initial.target),
        }
    }
    for (const name of path.slice(1)) {
      if (!slot) return undefined
      if (slot.value.kind !== 'module') {
        // An initializer may retain an object member, but the module projection
        // cannot inspect that object. Keep the alias unknown without invoking
        // getattr or discarding the rest of the declared module graph.
        if (opaqueObjectMember) return { storage: { ...slot.storage }, value: unknown() }
        return unresolved()
      }
      const owner = modules.get(slot.value.module) ?? unresolved()
      owners?.push(owner)
      slot = read(owner, name)
    }
    return slot
  }
  const baseName = (owner: Module, item: StudioPythonBindings['imports'][number]) => {
    if (item.kind === 'module') return item.module
    if (item.level === 0) return item.module ?? unresolved()
    if (owner.packageName === null) return unresolved()
    const parts = owner.packageName.split('.')
    if (item.level > parts.length) return unresolved()
    return [
      ...parts.slice(0, parts.length - item.level + 1),
      ...(item.module?.split('.') ?? []),
    ].join('.')
  }
  const invalidate = (module: Module, path: readonly string[]) => {
    spend(path.length)
    if (path.length < 2) return
    for (const id of module.history.get(path[0] ?? '') ?? []) {
      let owner = modules.get(id) ?? unresolved()
      let complete = true
      for (const name of path.slice(1, -1)) {
        const value = owner.slots.get(name)?.value
        if (value?.kind !== 'module') {
          complete = false
          break
        }
        owner = modules.get(value.module) ?? unresolved()
      }
      if (complete) {
        const name = path.at(-1) ?? unresolved()
        const old = owner.slots.get(name)
        setSlot(owner, name, unknown(), old?.storage.binding ?? null, old?.storage.event ?? null)
      }
    }
  }
  // Both module initializers and deferred declarations use the same loader,
  // member fallback and dotted-as traversal. No second Python importer exists.
  const importedValue = (
    item: Exclude<StudioPythonBindings['imports'][number], { kind: 'star' }>,
    loaded: Module,
  ): StudioPythonNamespaceValue => {
    if (item.kind === 'member') return cloneValue(member(loaded, item.imported))
    if (item.bound === 'root') return moduleValue(load(item.module.split('.')[0] ?? unresolved()))
    const parts = item.module.split('.')
    if (parts.length > 1) {
      let current = load(parts[0] ?? unresolved())
      for (const part of parts.slice(1)) {
        const slot = read(current, part)
        if (slot?.value.kind !== 'module') unresolved()
        current = modules.get(slot.value.module) ?? unresolved()
      }
      if (current !== loaded) unresolved()
    }
    return moduleValue(loaded)
  }
  const project = (id: string, file: string | null, path: string, kind: Module['kind']): Module => {
    const bindings = file === null ? null : (files.get(file)?.bindings ?? unresolved())
    const namespace = bindings?.namespace
    if (bindings && !namespace) unresolved()
    // Changes to the import machinery affect the whole reached graph. No fallback
    // to today's SDK or guessed search paths is allowed.
    if (
      namespace?.issues.includes('import-state') ||
      bindings?.symbols.some(
        (symbol) =>
          symbol.scope === 's0' &&
          ['__package__', '__path__', '__spec__', '__loader__'].includes(symbol.name) &&
          symbol.writes > 0,
      )
    )
      unresolved()
    const module = make({
      id,
      file,
      kind,
      source: kind === 'namespace' ? 'namespace' : 'project',
      ownPath: path,
      packageName:
        id === '__main__'
          ? null
          : kind === 'module'
            ? id.includes('.')
              ? id.slice(0, id.lastIndexOf('.'))
              : null
            : id,
      opaque: Boolean(
        bindings?.issues.some((issue) => issue !== 'star-import') ||
          namespace?.issues.some((issue) => issue !== 'dynamic-exports'),
      ),
      facts: bindings,
    })
    sourceModules.push(module)
    if (id === '__main__') {
      for (const name of sdk.mainUnknown ?? []) setSlot(module, name, unknown())
      for (const entry of sdk.mainGlobals) setSlot(module, entry.name, sdkValue(entry.target))
    }
    if (!bindings || !namespace || module.opaque) {
      module.state = 'ready'
      return module
    }
    const symbols = new Map(bindings.symbols.map((symbol) => [symbol.id, symbol]))
    const unstable = new Set(namespace.unstable)
    for (const [event, step] of namespace.events.entries()) {
      spend()
      if (step.kind === 'binding' || step.kind === 'alias') {
        const symbol = symbols.get(step.binding) ?? unresolved()
        const value = unstable.has(symbol.id)
          ? unknown()
          : step.kind === 'binding'
            ? {
                kind: 'declaration' as const,
                module: id,
                file: file ?? unresolved(),
                name: symbol.name,
                binding: symbol.id,
                event,
              }
            : cloneValue(follow(module, step.source, true, undefined, true)?.value ?? unknown())
        setSlot(module, symbol.name, value, symbol.id, event)
      } else if (step.kind === 'unknown') {
        for (const binding of step.bindings) {
          const symbol = symbols.get(binding) ?? unresolved()
          setSlot(module, symbol.name, unknown(), binding, event)
        }
      } else if (step.kind === 'mutation') invalidate(module, step.path)
      else {
        const item = bindings.imports[step.index] ?? unresolved()
        const loaded = load(baseName(module, item))
        if (item.kind === 'star') {
          recordImport(module, loaded, 'star', step.index)
          if (loaded.facts?.namespace?.issues.includes('dynamic-exports')) unresolved()
          const descriptor = loaded.source !== 'project' ? sdkModules.get(loaded.id) : undefined
          const policy = descriptor
            ? descriptor.starExports
            : (loaded.facts?.namespace?.all ?? 'public')
          const names =
            policy === 'public'
              ? [...loaded.slots.keys()].filter((name) => !name.startsWith('_'))
              : policy
          if (names === null && loaded.source !== 'project') needSdk(loaded.id)
          if (
            names === null ||
            loaded.state !== 'ready' ||
            (loaded.opaque && !(descriptor && Array.isArray(policy) && policy.length === 0))
          )
            unresolved()
          for (const name of names) {
            const value = cloneValue(member(loaded, name))
            setSlot(module, name, value, null, event)
          }
        } else {
          const symbol = symbols.get(item.binding) ?? unresolved()
          const value = importedValue(item, loaded)
          recordImport(module, loaded, item.kind, step.index, value, item.binding)
          setSlot(module, symbol.name, value, symbol.id, event)
        }
      }
    }
    for (const binding of unstable) {
      const symbol = symbols.get(binding) ?? unresolved()
      const slot = module.slots.get(symbol.name)
      setSlot(module, symbol.name, unknown(), binding, slot?.storage.event ?? null)
    }
    module.state = 'ready'
    return module
  }
  const load = (name: string, requested = name): Module => {
    spend()
    if (!StudioPythonModuleNameSchema.safeParse(name).success) unresolved()
    const cached = modules.get(name) ?? cachedAliases.get(name)
    if (cached) return cached
    if (name === '__main__') return unresolved()
    const parentName = name.includes('.') ? name.slice(0, name.lastIndexOf('.')) : null
    const parent = parentName === null ? null : load(parentName, requested)
    if (parent?.kind === 'module' || (parent && ambiguousNamespaces.has(parent.id))) unresolved()
    // Importing the parent may itself load this child. Never project it twice or
    // restore a package attribute overwritten by its initializer.
    const afterParent = modules.get(name)
    if (afterParent) return afterParent
    const descriptor = sdkModules.get(name)
    let loaded: Module
    if (descriptor?.preloaded) loaded = loadSdk(name)
    else {
      const local = own(name, parent)
      const externalAllowed = !parent || parent.source === 'sdk' || parent.kind === 'namespace'
      if (local && local.kind !== 'namespace')
        loaded = project(name, local.file, local.path, local.kind)
      else if (descriptor && externalAllowed && descriptor.kind !== 'namespace')
        loaded = loadSdk(name)
      else if (local) {
        // A bare project directory cannot prove that no concrete SDK package
        // would outrank its namespace portion on the original import path.
        if (!descriptor && externalAllowed && input.discoverSdk) needSdk(name)
        loaded = project(name, null, local.path, 'namespace')
        if (descriptor && externalAllowed) {
          loaded.opaque = descriptor.members === null
          for (const entry of descriptor.members ?? [])
            setSlot(
              loaded,
              entry.name,
              entry.module === null
                ? {
                    kind: 'external',
                    module: entry.origin?.module ?? name,
                    name: entry.origin?.member ?? entry.name,
                  }
                : moduleValue(loadSdk(entry.module)),
            )
        }
      } else if (descriptor && externalAllowed) loaded = loadSdk(name)
      else if (externalAllowed) needSdk(requested)
      else return unresolved()
    }
    if (parent) setSlot(parent, name.slice(name.lastIndexOf('.') + 1), moduleValue(loaded))
    return loaded
  }
  // Explicitly preloaded SDK modules outrank project paths; no hardcoded stdlib
  // list is substituted for this contract. Values are declarations, not state proof.
  for (const descriptor of sdk.modules) if (descriptor.preloaded) loadSdk(descriptor.name)
  for (const alias of sdk.cacheAliases ?? []) cachedAliases.set(alias.name, loadSdk(alias.module))
  project('__main__', entrypoint, entrypoint.slice(0, -3), 'module')
  if (includeDeferredImports) {
    // Loading another source can append to sourceModules. Visit each reached
    // source once; imports remain native file/index/binding identities and never
    // create global slots for function-local names.
    for (const module of sourceModules) {
      const functionScopes = new Set(
        module.facts?.scopes.filter((scope) => scope.kind === 'function').map((scope) => scope.id),
      )
      for (const [index, item] of (module.facts?.imports ?? []).entries()) {
        spend()
        if (!functionScopes.has(item.scope) || module.opaque) continue
        if (item.kind === 'star') unresolved()
        const loaded = load(baseName(module, item))
        recordImport(
          module,
          loaded,
          item.kind,
          index,
          importedValue(item, loaded),
          item.binding,
          true,
        )
      }
    }
  }
  for (const module of sourceModules)
    for (const path of module.facts?.namespace?.mutations ?? []) invalidate(module, path)
  const importState = (
    value: StudioPythonNamespaceValue,
    path: readonly string[],
    write: boolean,
  ) => {
    spend(path.length + 1)
    assertStudioPythonImportStateAccess(
      value,
      path,
      write,
      (name) => (modules.get(name) ?? unresolved()).source === 'sdk',
    )
  }
  for (const module of sourceModules) {
    const roots = new Map(
      module.facts?.symbols
        .filter((symbol) => symbol.scope === 's0')
        .map((symbol) => [symbol.id, symbol.name]),
    )
    for (const call of module.facts?.calls ?? []) {
      const name = call.binding === null ? undefined : roots.get(call.binding)
      if (name)
        for (const value of module.importedValues.get(name)?.values() ?? [])
          importState(value, call.path, false)
    }
    for (const path of module.facts?.namespace?.mutations ?? [])
      for (const value of module.importedValues.get(path[0] ?? '')?.values() ?? [])
        importState(value, path.slice(1), true)
  }
  // Resolve only fixed, already-reached records from here onward. An optional
  // trace records each actual dictionary owner in the same O(path) traversal.
  const describe = (module: Module) => ({
    module: module.id,
    file: module.file,
    source: module.source,
    kind: module.kind,
  })
  const access = (
    request: { module: string; path: readonly string[] },
    owners?: Module[],
    global = false,
  ): StudioPythonNamespaceLookup => {
    spend()
    if (request.path.length < 1 || request.path.length > limits.bindingDepth)
      throw new ProjectStructureAnalysisLimitError()
    const path = request.path.map((name) => StudioPythonPublicNameSchema.parse(name))
    const owner = modules.get(request.module) ?? unresolved()
    const slot = follow(owner, path, global && owner.source === 'project', owners)
    const context = { revision, runtimeManifestSha256 },
      location = { module: owner.id, path }
    if (!slot) return { status: 'missing-declaration', context, access: location }
    return {
      status: 'candidate',
      context,
      access: location,
      storage: { ...slot.storage },
      value: cloneValue(slot.value),
    }
  }
  return {
    modules: () => [...modules.values()].map(describe),
    // Import-time edges survive later rebinding. This does not import or infer
    // modules from spellings, and exposes no mutable internal records.
    importGraph: () =>
      importGraph.map((edge) => ({
        from: { ...edge.from },
        loaded: { ...edge.loaded },
        kind: edge.kind,
        index: edge.index,
        ...(edge.binding ? { binding: edge.binding } : {}),
        ...(edge.value ? { value: cloneValue(edge.value) } : {}),
        ...(edge.deferred ? { deferred: true as const } : {}),
        ...(edge.retained ? { retained: { ...edge.retained } } : {}),
      })),
    // Bounded snapshots of already reached dictionary slots. No import, dynamic
    // getattr or source execution is performed; caller still owns live leases.
    members: (name: string) => {
      const module = modules.get(StudioPythonModuleNameSchema.parse(name)) ?? unresolved()
      if (module.opaque) unresolved()
      spend(module.slots.size)
      return [...module.slots].map(([name, slot]) => ({
        name,
        storage: { ...slot.storage },
        value: cloneValue(slot.value),
      }))
    },
    lookup: (request: { module: string; path: readonly string[] }) => access(request),
    // A bare unresolved lexical name consults project globals, then the exact
    // captured builtin table. Member lookup must never inherit this fallback.
    // Local shadows are resolved by native bindings before requesting a global.
    lookupGlobal: (request: { module: string; name: string }) =>
      access({ module: request.module, path: [request.name] }, undefined, true),
    trace: (request: { module: string; path: readonly string[] }) => {
      const owners: Module[] = []
      const lookup = access(request, owners)
      return { lookup, owners: owners.map(describe) }
    },
  }
}
