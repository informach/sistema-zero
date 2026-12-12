import { z } from 'zod'
import { ProjectStructureAnalysisLimitError } from '../learning/project-analysis-limit'
import { ProjectSymbolResolutionError } from '../learning/project-symbol-resolution'
import { StudioPortablePathSchema } from './project-environment'
import { copyStudioProjectJson } from './project-json'
import { StudioPythonBindingsSchema } from './python-bindings'
import { assertStudioPythonImportStateAccess } from './python-import-state'
import { STUDIO_PYTHON_INSPECTION_LIMITS } from './python-inspection'
import type {
  prepareStudioPythonNamespace,
  StudioPythonNamespaceImport,
  StudioPythonNamespaceLookup,
  StudioPythonNamespaceValue,
} from './python-namespace'
import { StudioPythonNamespaceSdkSchema } from './python-namespace-sdk'
import { STUDIO_PYTHON_STRUCTURE_LIMITS as limits } from './python-structure-limits'
import type { StudioPythonRoleFile } from './python-symbol-roles'

type Class = { module: string; name: string }
type Site = { file: string; call: number }
type Value = (
  | { kind: 'unknown' }
  | { kind: 'module'; module: string }
  | { kind: 'declaration'; file: string; binding: string }
  // Canonical SDK root retained only for import-state refusal, not arbitrary
  // attribute lookup or construction/type inference.
  | { kind: 'external'; module: string; name: string; opaque?: true }
  | { kind: 'class'; owner: Class }
  | { kind: 'object'; owner: Class; site: Site }
  | { kind: 'method'; owner: Class; site: Site; attribute: string; method: string }
) & { projection?: StudioPythonNamespaceLookup }
export type StudioPythonObjectMethodCandidate =
  | { status: 'unresolved' }
  | { status: 'candidate'; owner: Class; method: string; receiver: Site }
export type StudioPythonCallTarget =
  | { kind: 'unknown' }
  | { kind: 'sdk-method'; owner: Class; method: string; receiver: Site }
  | { kind: 'sdk-value'; module: string; name: string }
  | { kind: 'project'; file: string; binding: string }
const unknown = (): Value => ({ kind: 'unknown' })
const key = (file: string, binding: string) => JSON.stringify([file, binding])
const originKey = (binding: string, definition: number) => JSON.stringify([binding, definition])
const classKey = (owner: Class) => JSON.stringify([owner.module, owner.name])
const siteKey = (site: Site) => JSON.stringify([site.file, site.call])

/** Private, host-owned declaration candidates, never execution or a grading grant.
 * Caller must attest native source/revision/compiler and ORIGINAL SDK leases.
 * A declared SDK class call does not prove its return type or a live instance.
 * Site IDs identify AST construction sites, not individual runtime objects.
 * No source rewrites, getattr, constructor/model execution or nominal fallback.
 */
type ObjectAnalysisInput = {
  files: readonly StudioPythonRoleFile[]
  sdk: unknown
  namespace: ReturnType<typeof prepareStudioPythonNamespace>
}

export function prepareStudioPythonObjectMethods(input: ObjectAnalysisInput) {
  return prepareStudioPythonObjectAnalysis(input).call
}

/** One bounded analysis for native calls, member accesses and retained bindings.
 * Namespace projections and method candidates remain distinct kinds of evidence;
 * neither certifies a live object, initialization, execution or grading result.
 */
export function prepareStudioPythonObjectAnalysis(input: ObjectAnalysisInput) {
  let remaining = limits.nodes * 8
  const spend = (count = 1) => {
    remaining -= count
    if (remaining < 0) throw new ProjectStructureAnalysisLimitError()
  }
  const sdk = StudioPythonNamespaceSdkSchema.parse(
    copyStudioProjectJson(input.sdk, {
      nodes: limits.nodes * 8,
      textChars: STUDIO_PYTHON_INSPECTION_LIMITS.reportBytes,
      depth: 64,
    }),
  )
  if (!sdk.classes) throw new ProjectSymbolResolutionError()
  const files = z
    .array(z.strictObject({ path: StudioPortablePathSchema, bindings: StudioPythonBindingsSchema }))
    .max(STUDIO_PYTHON_INSPECTION_LIMITS.files)
    .parse(
      copyStudioProjectJson(input.files, {
        nodes: limits.nodes * 8,
        textChars: STUDIO_PYTHON_INSPECTION_LIMITS.reportBytes,
        depth: limits.bindingDepth,
      }),
    )
  if (new Set(files.map((file) => file.path)).size !== files.length)
    throw new ProjectSymbolResolutionError()
  const classes = new Map(
    sdk.classes.items.map((item) => [
      classKey({ module: item.module, name: item.member }),
      new Map(item.methods.map((method) => [method.name, method.canonical])),
    ]),
  )
  const namespaceLookup = input.namespace.lookup
  const modules = input.namespace.modules()
  const sdkModules = new Set(
    modules.filter((module) => module.source === 'sdk').map((module) => module.module),
  )
  const imports = input.namespace.importGraph()
  const fileModules = new Map<string, string[]>()
  for (const module of modules)
    if (module.source === 'project' && module.file) {
      const values = fileModules.get(module.file) ?? []
      values.push(module.module)
      fileModules.set(module.file, values)
    }
  const lookup = (module: string, path: string[]): StudioPythonNamespaceValue => {
    spend(path.length + 1)
    const result = namespaceLookup({ module, path })
    if (
      result.context.revision !== sdk.projectRevision ||
      result.context.runtimeManifestSha256 !== sdk.runtimeManifestSha256
    )
      throw new ProjectSymbolResolutionError()
    return result.status === 'candidate' ? result.value : { kind: 'unknown' }
  }
  // Validate the namespace/SDK context even when a captured from-import can be
  // followed without any member lookup. The implicit module slot proves only
  // context metadata; its value is never used as an object/class declaration.
  lookup('__main__', ['__name__'])
  const data = new Map(
    files.map((file) => {
      const events = new Map<string, number>()
      const unstable = new Set(file.bindings.namespace?.unstable ?? [])
      for (const event of file.bindings.namespace?.events ?? []) {
        spend()
        if (event.kind === 'binding' || event.kind === 'alias')
          events.set(event.binding, (events.get(event.binding) ?? 0) + 1)
        else if (event.kind === 'unknown') for (const id of event.bindings) unstable.add(id)
      }
      return [
        file.path,
        {
          facts: file.bindings,
          events,
          unstable,
          symbols: new Map(file.bindings.symbols.map((symbol) => [symbol.id, symbol])),
          accesses: new Map(
            (file.bindings.accesses?.items ?? []).map((access) => [access.id, access]),
          ),
          origins: new Map(
            (file.bindings.origins?.items ?? []).map((origin) => [
              originKey(origin.binding, origin.definition),
              origin.value,
            ]),
          ),
          deletes: new Set(
            (file.bindings.origins?.deletes ?? []).map((deletion) => deletion.binding),
          ),
        },
      ] as const
    }),
  )
  const importValues = new Map<string, StudioPythonNamespaceImport[]>()
  for (const edge of imports)
    if (edge.binding && edge.value) {
      const id = key(edge.from.file, edge.binding)
      const values = importValues.get(id) ?? []
      values.push(edge)
      importValues.set(id, values)
    }
  const dirtyClasses = new Set<string>(),
    dirtySites = new Map<string, Set<string>>()
  let unknownMutation = false
  type Reference = { binding: string | null; name: string; path: readonly string[] }
  const makeResolver = (guarded: boolean) => {
    const cache = new Map<string, Value>(),
      active = new Set<string>()
    const fromNamespace = (value: StudioPythonNamespaceValue, depth: number): Value => {
      spend()
      if (value.kind === 'module') return { kind: 'module', module: value.module }
      if (value.kind === 'external') {
        const owner = { module: value.module, name: value.name }
        return classes.has(classKey(owner))
          ? { kind: 'class', owner }
          : { kind: 'external', module: value.module, name: value.name }
      }
      if (value.kind === 'declaration') return binding(value.file, value.binding, depth + 1)
      return unknown()
    }
    const projectedValue = (result: StudioPythonNamespaceLookup, depth: number): Value => {
      spend()
      if (
        result.context.revision !== sdk.projectRevision ||
        result.context.runtimeManifestSha256 !== sdk.runtimeManifestSha256
      )
        throw new ProjectSymbolResolutionError()
      if (result.status !== 'candidate') return unknown()
      if (result.value.kind !== 'unknown')
        return { ...fromNamespace(result.value, depth + 1), projection: result }
      // Object-member aliases are opaque to module dictionaries. Their retained
      // lexical storage can still lead to a native origin; unknown events and
      // mutations are checked separately, never treated as class declarations.
      const value =
        result.storage.file && result.storage.binding
          ? binding(result.storage.file, result.storage.binding, depth + 1)
          : unknown()
      return { ...value, projection: result }
    }
    const projected = (module: string, path: string[], depth: number): Value => {
      spend(path.length + 1)
      return projectedValue(namespaceLookup({ module, path }), depth)
    }
    const follow = (value: Value, path: readonly string[], depth: number): Value => {
      let current = value
      for (const member of path) {
        spend()
        if (current.kind === 'module') current = projected(current.module, [member], depth + 1)
        // Carry the original SDK root through opaque member paths solely for
        // the shared import-state guard. It can never become a class or method.
        else if (current.kind === 'external')
          current = { kind: 'external', module: current.module, name: current.name, opaque: true }
        else if (current.kind === 'object') {
          if (
            guarded &&
            (unknownMutation ||
              dirtyClasses.has(classKey(current.owner)) ||
              dirtySites.get(siteKey(current.site))?.has(member))
          )
            return unknown()
          const method = classes.get(classKey(current.owner))?.get(member)
          if (!method) return unknown()
          current = {
            kind: 'method',
            owner: current.owner,
            site: current.site,
            attribute: member,
            method,
          }
        } else return unknown()
      }
      return current
    }
    const reference = (file: string, ref: Reference, depth: number): Value => {
      spend()
      if (depth > limits.bindingDepth) throw new ProjectStructureAnalysisLimitError()
      const ownerModules = fileModules.get(file)
      const module = ownerModules?.length === 1 ? ownerModules[0] : undefined
      if (!module || !data.get(file)?.facts.origins || file.endsWith('.pyi')) return unknown()
      const root =
        ref.binding === null
          ? projectedValue(input.namespace.lookupGlobal({ module, name: ref.name }), depth + 1)
          : binding(file, ref.binding, depth + 1)
      return follow(root, ref.path, depth + 1)
    }
    const binding = (file: string, id: string, depth: number): Value => {
      spend()
      if (depth > limits.bindingDepth) throw new ProjectStructureAnalysisLimitError()
      const identity = key(file, id),
        cached = cache.get(identity)
      if (cached) return cached
      if (active.has(identity)) return unknown()
      const source = data.get(file),
        symbol = source?.symbols.get(id)
      if (
        !source ||
        !symbol ||
        !source.facts.origins ||
        source.deletes.has(id) ||
        symbol.writes !== 1 ||
        symbol.definitions.length !== 1 ||
        symbol.definitions[0]?.scope !== symbol.scope ||
        // A star import is opaque to bare lexical bindings, but may be fully
        // identified by the shared namespace projection. All other native
        // unsupported issues remain inconclusive; never guess from spelling.
        source.facts.issues.some((issue) => issue !== 'star-import') ||
        source.facts.namespace?.issues.some((issue) => issue !== 'dynamic-exports')
      )
        return unknown()
      if (symbol.scope === 's0') {
        if (
          !source.facts.namespace ||
          (source.events.get(id) !== 1 && !symbol.kinds.includes('import')) ||
          source.unstable.has(id)
        )
          return unknown()
      }
      active.add(identity)
      let value: Value = unknown()
      try {
        if (symbol.kinds.includes('import')) {
          const edges = importValues.get(identity)
          const edge = edges?.length === 1 ? edges[0] : undefined
          if (edge?.value) {
            value =
              edge.value.kind === 'unknown' && edge.retained?.file && edge.retained.binding
                ? binding(edge.retained.file, edge.retained.binding, depth + 1)
                : fromNamespace(edge.value, depth + 1)
          }
        } else if (symbol.kinds.includes('function') || symbol.kinds.includes('class')) {
          value = { kind: 'declaration', file, binding: id }
        } else if (symbol.kinds.includes('variable')) {
          const ownerModules = fileModules.get(file)
          const module = ownerModules?.length === 1 ? ownerModules[0] : undefined
          if (symbol.scope === 's0' && module) {
            const retained = lookup(module, [symbol.name])
            if (retained.kind === 'module' || retained.kind === 'external')
              value = fromNamespace(retained, depth + 1)
          }
          if (value.kind === 'unknown') {
            const origin = source.origins.get(originKey(id, 0))
            if (origin?.kind === 'path') value = reference(file, origin, depth + 1)
            else if (origin?.kind === 'call') {
              const call = source.facts.calls[origin.index]
              const target = call ? reference(file, call, depth + 1) : unknown()
              if (target.kind === 'class')
                value = { kind: 'object', owner: target.owner, site: { file, call: origin.index } }
            }
          }
        }
      } finally {
        active.delete(identity)
      }
      cache.set(identity, value)
      return value
    }
    return { reference, binding }
  }
  const raw = makeResolver(false)
  const assertImportState = (value: Value, path: readonly string[], write: boolean) => {
    spend(path.length + 1)
    const canonical: StudioPythonNamespaceValue =
      value.kind === 'class' || value.kind === 'object' || value.kind === 'method'
        ? { kind: 'external', module: value.owner.module, name: value.owner.name }
        : value.kind === 'declaration'
          ? { kind: 'unknown' }
          : value
    assertStudioPythonImportStateAccess(canonical, path, write, (module) => sdkModules.has(module))
  }
  for (const file of files)
    for (const call of file.bindings.calls) {
      assertImportState(raw.reference(file.path, { ...call, path: [] }, 0), call.path, false)
      assertImportState(raw.reference(file.path, call, 0), [], false)
    }
  // Invalidate writes through receiver aliases by construction site. Unknown
  // escapes and SDK/module mutations cannot certify an unchanged lookup.
  for (const file of files)
    for (const access of file.bindings.accesses?.items ?? []) {
      if (access.mode === 'read') continue
      spend()
      const symbol = data.get(file.path)?.symbols.get(access.binding)
      const value = symbol ? raw.binding(file.path, access.binding, 0) : unknown()
      assertImportState(value, access.path, true)
      if (value.kind === 'object') {
        const attributes = dirtySites.get(siteKey(value.site)) ?? new Set<string>()
        const attribute = access.path[0]
        if (attribute) attributes.add(attribute)
        dirtySites.set(siteKey(value.site), attributes)
        if (access.path.length > 1 || attribute?.startsWith('__'))
          dirtyClasses.add(classKey(value.owner))
      } else if (value.kind === 'class') dirtyClasses.add(classKey(value.owner))
      else unknownMutation = true
    }
  const guarded = makeResolver(true)
  const candidate = (value: Value): StudioPythonObjectMethodCandidate => {
    if (
      value.kind !== 'method' ||
      unknownMutation ||
      dirtyClasses.has(classKey(value.owner)) ||
      dirtySites.get(siteKey(value.site))?.has(value.attribute)
    )
      return { status: 'unresolved' }
    return {
      status: 'candidate',
      owner: { ...value.owner },
      method: value.method,
      receiver: { ...value.site },
    }
  }
  const nativeAccess = (rawFile: string, rawAccess: string) => {
    const file = StudioPortablePathSchema.parse(rawFile)
    const id = z
      .string()
      .regex(/^a(?:0|[1-9]\d{0,4})$/)
      .parse(rawAccess)
    const source = data.get(file),
      access = source?.accesses.get(id)
    const root = access ? source?.symbols.get(access.binding) : undefined
    if (!access || !root) throw new ProjectSymbolResolutionError()
    return { file, access, root }
  }
  const call = (rawFile: string, rawIndex: number): StudioPythonObjectMethodCandidate => {
    const file = StudioPortablePathSchema.parse(rawFile)
    const index = z
      .number()
      .int()
      .nonnegative()
      .max(limits.bindingCalls - 1)
      .parse(rawIndex)
    const source = data.get(file),
      call = source?.facts.calls[index]
    if (!source || !call) throw new ProjectSymbolResolutionError()
    if (call.binding !== null && source.deletes.has(call.binding)) return { status: 'unresolved' }
    return candidate(guarded.reference(file, call, 0))
  }
  return {
    context: () => ({
      revision: sdk.projectRevision,
      runtimeManifestSha256: sdk.runtimeManifestSha256,
    }),
    call,
    callTarget(rawFile: string, rawIndex: number): StudioPythonCallTarget {
      const file = StudioPortablePathSchema.parse(rawFile)
      const index = z
        .number()
        .int()
        .min(0)
        .max(limits.bindingCalls - 1)
        .parse(rawIndex)
      const source = data.get(file),
        native = source?.facts.calls[index]
      if (!source || !native) throw new ProjectSymbolResolutionError()
      if (unknownMutation) return { kind: 'unknown' }
      const value = guarded.reference(file, native, 0)
      const method = candidate(value)
      if (method.status === 'candidate') {
        const { status: _status, ...target } = method
        return { kind: 'sdk-method', ...target }
      }
      if (value.kind === 'declaration')
        return { kind: 'project', file: value.file, binding: value.binding }
      if (value.kind === 'external' && !value.opaque)
        return { kind: 'sdk-value', module: value.module, name: value.name }
      if (value.kind === 'class')
        return { kind: 'sdk-value', module: value.owner.module, name: value.owner.name }
      return { kind: 'unknown' }
    },
    receiver(
      rawFile: string,
      rawId: string,
    ): { status: 'unresolved' } | { status: 'candidate'; owner: Class; receiver: Site } {
      const file = StudioPortablePathSchema.parse(rawFile)
      const id = z
        .string()
        .regex(/^b(?:0|[1-9]\d{0,4})$/)
        .parse(rawId)
      if (!data.get(file)?.symbols.has(id)) throw new ProjectSymbolResolutionError()
      const value = guarded.binding(file, id, 0)
      if (
        unknownMutation ||
        (value.kind !== 'object' && value.kind !== 'method') ||
        dirtyClasses.has(classKey(value.owner))
      )
        return { status: 'unresolved' }
      return { status: 'candidate', owner: { ...value.owner }, receiver: { ...value.site } }
    },
    access(rawFile: string, rawId: string): StudioPythonObjectMethodCandidate {
      const { file, access, root } = nativeAccess(rawFile, rawId)
      if (access.mode !== 'read') return { status: 'unresolved' }
      return candidate(
        guarded.reference(file, { binding: root.id, name: root.name, path: access.path }, 0),
      )
    },
    binding(rawFile: string, rawId: string): StudioPythonObjectMethodCandidate {
      const file = StudioPortablePathSchema.parse(rawFile)
      const id = z
        .string()
        .regex(/^b(?:0|[1-9]\d{0,4})$/)
        .parse(rawId)
      if (!data.get(file)?.symbols.has(id)) throw new ProjectSymbolResolutionError()
      return candidate(guarded.binding(file, id, 0))
    },
    namespaceAccess(rawFile: string, rawId: string): StudioPythonNamespaceLookup | undefined {
      const { file, access, root } = nativeAccess(rawFile, rawId)
      const value = guarded.reference(
        file,
        { binding: root.id, name: root.name, path: access.path },
        0,
      )
      // An opaque SDK root is carried only for import-state refusal. Its prefix
      // must never become an identity for a deeper attribute or descriptor.
      if ((value.kind === 'external' && value.opaque) || value.kind === 'method') return undefined
      return value.projection ? structuredClone(value.projection) : undefined
    },
  }
}
