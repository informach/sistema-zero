import {
  ProjectStructureAnalysisLimitError,
  ProjectSymbolResolutionError,
} from '@sistemazero/core/learning'
import { studioProjectContinuityIssue } from '@sistemazero/core/studio/project-continuity'
import { generatedJavaScriptIdentifierLookup } from '../generators/js'
import { PROGRAMMING_VARIABLE_DECLARATION_FIELDS } from '../ir/programmingReferences'
import { SZIRInputSchema } from '../ir/schema'
import { checkScriptNames } from './instrumentCheckScript'
import { type ProjectSymbolKind, projectSymbolReferenceFields } from './projectSymbolReferences'

type Node = Record<string, unknown>
type Kind = ProjectSymbolKind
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
export function bindInitialProjectSymbolNames(
  project: unknown,
  reference: unknown,
  witnesses: readonly unknown[] = [],
) {
  if (witnesses.length > 2) throw new ProjectStructureAnalysisLimitError()
  const original = declarations(reference),
    current = declarations(project)
  const aliases: { declaration: Declaration; name: string; project: unknown }[] = original.map(
    (declaration) => ({ declaration, name: declaration.name, project: reference }),
  )
  const rolesByName = new Map<string, Declaration[]>()
  const rolesByOrigin = new Map<string, Declaration[]>()
  const identity = (item: Declaration) =>
    JSON.stringify([item.scope, item.kind, item.type, item.id])
  const append = (index: Map<string, Declaration[]>, key: string, item: Declaration) => {
    const entries = index.get(key) ?? []
    entries.push(item)
    index.set(key, entries)
  }
  const addRole = (item: Declaration) => {
    append(rolesByName, `${item.kind}:${item.name}`, item)
    if (item.id) append(rolesByOrigin, identity(item), item)
  }
  for (const item of original) addRole(item)
  // These are private entry/solution references belonging to this exact section.
  // A witness adds role candidates; it never supplies a verdict about the learner.
  for (const witness of witnesses) {
    if (
      studioProjectContinuityIssue(witness, reference ?? project) ||
      (record(witness) && witness.bridgeCodeAhead === true)
    )
      throw new ProjectSymbolResolutionError()
    for (const declaration of declarations(witness)) {
      const named = rolesByName.get(`${declaration.kind}:${declaration.name}`) ?? []
      const origins = declaration.id ? (rolesByOrigin.get(identity(declaration)) ?? []) : []
      const role =
        origins.length === 1
          ? origins[0]
          : named.length === 1 && named[0]?.type === declaration.type
            ? named[0]
            : undefined
      if (role) {
        aliases.push({ declaration: role, name: declaration.name, project: witness })
        if (!named.length) append(rolesByName, `${declaration.kind}:${declaration.name}`, role)
      } else {
        original.push(declaration)
        addRole(declaration)
        aliases.push({ declaration, name: declaration.name, project: witness })
      }
    }
  }
  const originalByName = new Map<string, Set<Declaration>>()
  const currentByName = new Map<string, Declaration[]>()
  const currentByRoleType = new Map<string, Declaration[]>()
  const currentByOrigin = new Map<string, Declaration[]>()
  const originalByOrigin = new Map<string, Declaration[]>()
  const matches = new Map<Declaration, Declaration>()
  const claimed = new Set<Declaration>()
  const originKey = (item: Declaration) =>
    JSON.stringify([item.scope, item.kind, item.type, item.id])
  for (const item of original) {
    if (item.id) {
      const origins = originalByOrigin.get(originKey(item)) ?? []
      origins.push(item)
      originalByOrigin.set(originKey(item), origins)
    }
  }
  for (const alias of aliases) {
    const key = `${alias.declaration.kind}:${alias.name}`
    const entries = originalByName.get(key) ?? new Set<Declaration>()
    entries.add(alias.declaration)
    originalByName.set(key, entries)
  }
  for (const item of current) {
    append(currentByRoleType, JSON.stringify([item.scope, item.kind, item.type]), item)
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
  // Resolve typed declaration dependencies to model roles, never by replacing text.
  // This fragment has no local scopes; callbacks/functions still need flow proofs.
  let remaining = 200_000,
    remainingChars = 2_000_000
  const roleIds = new Map(original.map((declaration, index) => [declaration, index]))
  const currentByKindName = new Map<string, Declaration[]>()
  for (const item of current) append(currentByKindName, `${item.kind}:${item.name}`, item)
  const sourceSignatures = new Map<Declaration, string | undefined>()
  const currentSignatures = new Map<Declaration, string>()
  const signature = (
    declaration: Declaration,
    source: boolean,
    reverse: ReadonlyMap<Declaration, Declaration>,
  ): string | undefined => {
    if (declaration.kind !== 'variable') return undefined
    const cache = source ? sourceSignatures : currentSignatures
    if (cache.has(declaration)) return cache.get(declaration)
    let supported = true
    const canonical = (value: unknown, depth: number): unknown => {
      if (--remaining < 0 || depth > 64) throw new ProjectStructureAnalysisLimitError()
      if (typeof value === 'string') {
        remainingChars -= value.length
        if (remainingChars < 0) throw new ProjectStructureAnalysisLimitError()
      }
      if (Array.isArray(value)) return ['array', value.map((item) => canonical(item, depth + 1))]
      if (!record(value)) return [typeof value, value]
      if (
        Array.isArray(value.body) ||
        Array.isArray(value.params) ||
        typeof value.itemName === 'string' ||
        typeof value.indexName === 'string'
      ) {
        supported = false
        return undefined
      }
      const references = projectSymbolReferenceFields(value)
      return [
        'object',
        Object.entries(value)
          .filter(
            ([key, item]) =>
              !(key === '__id' && typeof item === 'string' && typeof value.type === 'string') &&
              item !== undefined &&
              !(depth === 0 && key === declaration.field),
          )
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([key, item]) => {
            const kind = references.get(key)
            if (kind && typeof item === 'string') {
              if (--remaining < 0 || depth + 1 > 64) throw new ProjectStructureAnalysisLimitError()
              remainingChars -= item.length
              if (remainingChars < 0) throw new ProjectStructureAnalysisLimitError()
              let role: Declaration | undefined
              if (source) {
                const roles = originalByName.get(`${kind}:${item}`)
                if (roles?.size === 1) role = roles.values().next().value
                else if (roles?.size) supported = false
              } else {
                const candidates = currentByKindName.get(`${kind}:${item}`) ?? []
                if (candidates.length) {
                  role =
                    candidates.length === 1 && candidates[0]
                      ? reverse.get(candidates[0])
                      : undefined
                  if (!role) supported = false
                }
              }
              if (role) return [key, ['role', kind, roleIds.get(role)]]
              return [key, ['string', item]]
            }
            return [key, canonical(item, depth + 1)]
          }),
      ]
    }
    const value = canonical(declaration.node, 0)
    const result = supported
      ? JSON.stringify([declaration.scope, declaration.kind, declaration.type, value])
      : undefined
    if (source) sourceSignatures.set(declaration, result)
    else if (result !== undefined) currentSignatures.set(declaration, result)
    return result
  }
  let advanced = true
  while (advanced) {
    advanced = false
    const reverse = new Map([...matches].map(([source, current]) => [current, source]))
    const unresolved = original.filter((item) => !matches.has(item))
    const candidates = current.filter((item) => !claimed.has(item))
    const sourcesBySignature = new Map<string, Declaration[]>()
    const candidatesBySignature = new Map<string, Declaration[]>()
    for (const [items, index, source] of [
      [unresolved, sourcesBySignature, true],
      [candidates, candidatesBySignature, false],
    ] as const)
      for (const item of items) {
        const key = signature(item, source, reverse)
        if (key) append(index, key, item)
      }
    const bindUnique = (
      sources: readonly Declaration[],
      candidates: readonly Declaration[] | undefined,
    ) => {
      if (
        sources.length !== 1 ||
        !sources[0] ||
        candidates?.length !== 1 ||
        !candidates[0] ||
        matches.has(sources[0]) ||
        claimed.has(candidates[0])
      )
        return
      matches.set(sources[0], candidates[0])
      claimed.add(candidates[0])
      advanced = true
    }
    for (const [key, sources] of sourcesBySignature)
      bindUnique(sources, candidatesBySignature.get(key))
    // A unique remaining kind/type is only a candidate, including another function
    // implementation. The authored structure and actual execution still decide.
    const byType = (items: readonly Declaration[]) => {
      const index = new Map<string, Declaration[]>()
      for (const item of items)
        append(index, JSON.stringify([item.scope, item.kind, item.type]), item)
      return index
    }
    const bySourceType = byType(original.filter((item) => !matches.has(item)))
    const byCurrentType = byType(current.filter((item) => !claimed.has(item)))
    for (const [key, sources] of bySourceType) bindUnique(sources, byCurrentType.get(key))
  }
  const referenceFor = (name: string, kind: Kind): Reference => {
    const available = originalByName.get(`${kind}:${name}`)
    if (!available?.size) return { source: 'literal', name }
    // Molds and start share the same generated project-run lexical scope.
    // Editing areas are provenance, not separate JavaScript namespaces.
    if (available.size !== 1) throw new ProjectSymbolResolutionError()
    const source = available.values().next().value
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
      const lookups = new Map<unknown, ReturnType<typeof emittedNames>>()
      originalEmitted = new Map()
      for (const alias of aliases) {
        const declaration = alias.declaration
        if (declaration.kind === 'class') continue
        let lookup = lookups.get(alias.project)
        if (!lookup) {
          lookup = emittedNames(alias.project)
          lookups.set(alias.project, lookup)
        }
        const identifier = lookup(alias.name)
        if (!identifier) throw new ProjectSymbolResolutionError()
        const key = `${declaration.kind}:${identifier}`
        const entries = originalEmitted.get(key) ?? []
        if (!entries.includes(declaration)) entries.push(declaration)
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
  const conceptReference = (name: string, kind: 'variable' | 'function') => {
    const available = originalByName.get(`${kind}:${name}`)
    if (!available?.size) return { source: 'literal' as const }
    if (!record(project) || project.bridgeCodeAhead === true || !record(project.ir))
      throw new ProjectSymbolResolutionError()
    if (available.size !== 1) throw new ProjectSymbolResolutionError()
    const source = available.values().next().value
    if (!source) throw new ProjectSymbolResolutionError()
    const matched = matches.get(source)
    if (!matched) {
      // A not-yet-created concept is an ordinary missing objective. Multiple
      // viable roles remain a technical ambiguity; never choose by spelling.
      const candidates =
        currentByRoleType.get(JSON.stringify([source.scope, source.kind, source.type])) ?? []
      if (!candidates.some((item) => !claimed.has(item))) return { source: 'absent' as const }
      throw new ProjectSymbolResolutionError()
    }
    currentEmitted ??= emittedNames(project)
    const identifier = currentEmitted(matched.name)
    if (!identifier) throw new ProjectSymbolResolutionError()
    return { source: 'model' as const, identifier }
  }
  return {
    reference: referenceFor,
    conceptReference,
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
