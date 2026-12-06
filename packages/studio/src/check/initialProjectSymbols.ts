import {
  ProjectStructureAnalysisLimitError,
  ProjectSymbolResolutionError,
} from '@sistemazero/core/learning'
import { generatedJavaScriptIdentifierLookup } from '../generators/js'
import { PROGRAMMING_VARIABLE_DECLARATION_FIELDS } from '../ir/programmingReferences'
import { SZIRInputSchema } from '../ir/schema'
import { checkScriptNames } from './instrumentCheckScript'

type Node = Record<string, unknown>
type Kind = 'variable' | 'function' | 'class'
type Scope = 'project'
type Reference =
  | { source: 'literal'; name: string }
  | { source: 'model'; name: string; scope: Scope }
interface Declaration {
  scope: Scope
  kind: Kind
  type: string
  name: string
  id: string | null
  field: string
  node: Node
}
const record = (value: unknown): value is Node =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Only observable declarations, using the IR's existing semantic contract. A node ID
 * selects a candidate role; it is never evidence that the learner's behavior is correct.
 * Functions' locals cannot replace the enclosing game's objects through a matching ID.
 */
function declarations(project: unknown): Declaration[] {
  if (!record(project) || project.bridgeCodeAhead === true || !record(project.ir)) return []
  const ir = project.ir
  const roots: { scope: Declaration['scope']; body: unknown }[] = record(ir.behavior)
    ? [
        { scope: 'project', body: ir.behavior.molds },
        { scope: 'project', body: ir.behavior.start },
      ]
    : [{ scope: 'project', body: ir.js }]
  const result: Declaration[] = []
  let budget = 200_000
  for (const root of roots) {
    if (!Array.isArray(root.body)) continue
    for (const node of root.body) {
      if (--budget < 0) throw new ProjectStructureAnalysisLimitError()
      if (
        !record(node) ||
        node.disabled === true ||
        node.enabled === false ||
        (Array.isArray(node.disabledReasons) && node.disabledReasons.length > 0) ||
        typeof node.type !== 'string'
      )
        continue
      const kind =
        node.type === 'funcDecl' ? 'function' : node.type === 'classDecl' ? 'class' : 'variable'
      const field =
        kind === 'function' || kind === 'class'
          ? 'name'
          : PROGRAMMING_VARIABLE_DECLARATION_FIELDS[node.type]
      if (!field || typeof node[field] !== 'string' || !node[field]) continue
      result.push({
        scope: root.scope,
        kind,
        type: node.type,
        name: node[field],
        id: typeof node.__id === 'string' && node.__id.length > 0 ? node.__id : null,
        field,
        node,
      })
    }
  }
  return result
}

/** Parse once, within the same finite analysis budget, before asking the compiler for names. */
function emittedNames(project: unknown) {
  if (!record(project) || !record(project.ir)) throw new ProjectSymbolResolutionError()
  const pending: { value: unknown; depth: number }[] = [{ value: project.ir, depth: 0 }]
  let remaining = 200_000,
    chars = 2_000_000
  while (pending.length) {
    const entry = pending.pop()
    if (!entry) continue
    if (--remaining < 0 || entry.depth > 64) throw new ProjectStructureAnalysisLimitError()
    if (typeof entry.value === 'string') {
      chars -= entry.value.length
      if (chars < 0) throw new ProjectStructureAnalysisLimitError()
    } else if (typeof entry.value === 'object' && entry.value !== null) {
      for (const value of Object.values(entry.value)) {
        if (pending.length >= remaining) throw new ProjectStructureAnalysisLimitError()
        pending.push({ value, depth: entry.depth + 1 })
      }
    }
  }
  const parsed = SZIRInputSchema.safeParse(project.ir)
  if (!parsed.success) throw new ProjectSymbolResolutionError()
  const lookup = generatedJavaScriptIdentifierLookup(
    'behavior' in parsed.data ? { behavior: parsed.data.behavior } : { statements: parsed.data.js },
  )
  // Runtime reads the captured source file. A stale IR must not supply an absent binding.
  const observed =
    record(project.files) && typeof project.files['script.js'] === 'string'
      ? new Set(checkScriptNames(project.files['script.js']))
      : undefined
  return (name: string) => {
    const identifier = lookup(name)
    if (identifier && observed && !observed.has(identifier))
      throw new ProjectSymbolResolutionError()
    return identifier
  }
}

/** Resolve only a declaration whose provenance is unambiguous. No source text,
 * material IDs, literals, properties or learner documents are rewritten here.
 * IDs select candidates; equivalent simple declarations can also survive recreation.
 * Ambiguity remains a technical inconclusion, never a requirement for old spelling.
 */
export function bindInitialProjectSymbolNames(project: unknown, reference: unknown) {
  const original = declarations(reference),
    current = declarations(project)
  const originalByName = new Map<string, Declaration[]>()
  const currentByName = new Map<string, Declaration[]>()
  const currentByOrigin = new Map<string, Declaration[]>()
  const originalByOrigin = new Map<string, Declaration[]>()
  const matches = new Map<Declaration, Declaration>()
  const claimed = new Set<Declaration>()
  const originKey = (item: Declaration) =>
    JSON.stringify([item.scope, item.kind, item.type, item.id])
  for (const item of original) {
    const key = `${item.kind}:${item.name}`
    const entries = originalByName.get(key) ?? []
    entries.push(item)
    originalByName.set(key, entries)
    if (item.id) {
      const origins = originalByOrigin.get(originKey(item)) ?? []
      origins.push(item)
      originalByOrigin.set(originKey(item), origins)
    }
  }
  for (const item of current) {
    const nameKey = item.name
    const named = currentByName.get(nameKey) ?? []
    named.push(item)
    currentByName.set(nameKey, named)
    if (!item.id) continue
    const key = originKey(item)
    const entries = currentByOrigin.get(key) ?? []
    entries.push(item)
    currentByOrigin.set(key, entries)
  }
  for (const source of original) {
    if (!source.id || originalByOrigin.get(originKey(source))?.length !== 1) continue
    const candidates = currentByOrigin.get(originKey(source)) ?? []
    if (candidates.length === 1 && candidates[0]) {
      matches.set(source, candidates[0])
      claimed.add(candidates[0])
    }
  }
  // This fallback proves declaration equivalence only. Bodies with their own scopes
  // need the data-flow solver; neither their local names nor literals are rewritten.
  let remaining = 200_000,
    remainingChars = 2_000_000
  const signature = (declaration: Declaration): string | undefined => {
    if (declaration.kind === 'function') return undefined
    let supported = true
    const canonical = (value: unknown, depth: number): unknown => {
      if (--remaining < 0 || depth > 64) throw new ProjectStructureAnalysisLimitError()
      if (typeof value === 'string') {
        remainingChars -= value.length
        if (remainingChars < 0) throw new ProjectStructureAnalysisLimitError()
      }
      if (Array.isArray(value)) return ['array', value.map((item) => canonical(item, depth + 1))]
      if (!record(value)) return [typeof value, value]
      if (Array.isArray(value.body)) {
        supported = false
        return undefined
      }
      return [
        'object',
        Object.entries(value)
          .filter(
            ([key, item]) =>
              key !== '__id' && item !== undefined && !(depth === 0 && key === declaration.field),
          )
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([key, item]) => [key, canonical(item, depth + 1)]),
      ]
    }
    const value = canonical(declaration.node, 0)
    return supported
      ? JSON.stringify([declaration.scope, declaration.kind, declaration.type, value])
      : undefined
  }
  const unresolved = original.filter((item) => !matches.has(item))
  const sourcesBySignature = new Map<string, Declaration[]>()
  const candidatesBySignature = new Map<string, Declaration[]>()
  for (const [items, index] of [
    [unresolved, sourcesBySignature],
    [current.filter((item) => !claimed.has(item)), candidatesBySignature],
  ] as const) {
    if (!unresolved.length) break
    for (const item of items) {
      const key = signature(item)
      if (!key) continue
      const entries = index.get(key) ?? []
      entries.push(item)
      index.set(key, entries)
    }
  }
  for (const [key, sources] of sourcesBySignature) {
    const candidates = candidatesBySignature.get(key)
    if (sources.length === 1 && sources[0] && candidates?.length === 1 && candidates[0])
      matches.set(sources[0], candidates[0])
  }
  const referenceFor = (name: string, kind: Kind): Reference => {
    const available = originalByName.get(`${kind}:${name}`) ?? []
    if (!available.length) return { source: 'literal', name }
    // Molds and start share the same generated project-run lexical scope.
    // Editing areas are provenance, not separate JavaScript namespaces.
    if (available.length !== 1) throw new ProjectSymbolResolutionError()
    const source = available[0]
    const matched = source && matches.get(source)
    if (!matched) throw new ProjectSymbolResolutionError()
    return { source: 'model', name: matched.name, scope: matched.scope }
  }
  const resolve = (name: string, kind: Kind) => {
    const result = referenceFor(name, kind)
    return result.name
  }
  let originalEmitted: Map<string, Declaration[]> | undefined
  let currentEmitted: ReturnType<typeof emittedNames> | undefined
  const emitted = (name: string, kind: 'variable' | 'function') => {
    if (!original.length) return name
    if (!originalEmitted) {
      const lookup = emittedNames(reference)
      originalEmitted = new Map()
      for (const declaration of original) {
        if (declaration.kind === 'class') continue
        const identifier = lookup(declaration.name)
        if (!identifier) throw new ProjectSymbolResolutionError()
        const key = `${declaration.kind}:${identifier}`
        const entries = originalEmitted.get(key) ?? []
        entries.push(declaration)
        originalEmitted.set(key, entries)
      }
    }
    const sources = originalEmitted.get(`${kind}:${name}`) ?? []
    if (!sources.length) return name // Explicit APIs and bindings absent from the model.
    if (sources.length !== 1 || !sources[0]) throw new ProjectSymbolResolutionError()
    const matched = matches.get(sources[0])
    if (!matched) throw new ProjectSymbolResolutionError()
    currentEmitted ??= emittedNames(project)
    const identifier = currentEmitted(matched.name)
    if (!identifier) throw new ProjectSymbolResolutionError()
    return identifier
  }
  return {
    reference: referenceFor,
    currentScope: (name: string): Scope | undefined => {
      const available = currentByName.get(name) ?? []
      if (available.length > 1) throw new ProjectSymbolResolutionError()
      return available[0]?.scope
    },
    variable: (name: string) => resolve(name, 'variable'),
    function: (name: string) => resolve(name, 'function'),
    emittedVariable: (name: string) => emitted(name, 'variable'),
    emittedFunction: (name: string) => emitted(name, 'function'),
  }
}
