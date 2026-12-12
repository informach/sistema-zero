import {
  ProjectStructureAnalysisLimitError,
  ProjectSymbolResolutionError,
} from '@sistemazero/core/learning'
import { studioProjectContinuityIssue } from '@sistemazero/core/studio/project-continuity'
import { PROGRAMMING_VARIABLE_DECLARATION_FIELDS } from '../ir/programmingReferences'
import { coalesceSourceRoleAliases } from './coalesceSourceRoleAliases'
import {
  type ProjectRoleDeclaration as Declaration,
  type ProjectRoleAlias,
  projectRoleKinds,
} from './projectRoleDeclaration'
import { type ProjectSymbolKind, projectSymbolReferenceFields } from './projectSymbolReferences'
import { createProjectSymbolSyntax, type ProjectJavaScriptIndex } from './projectSymbolSyntax'
import { sourceRoleConsumerSignatures } from './sourceRoleConsumers'
import {
  type SourceSignatureContext,
  sourceRoleCategory,
  sourceRoleSignature,
} from './sourceRoleSignature'

type Node = Record<string, unknown>
type Kind = ProjectSymbolKind
type Scope = 'project'
/** Complete source analysis proved that a private role has no learner binding. */
export class MissingProjectRoleError extends Error {}
type Reference =
  | { source: 'literal'; name: string }
  | { source: 'absent' }
  | { source: 'model'; name: string; scope: Scope }
const declarationOrigin = (item: Declaration) =>
  item.id ? JSON.stringify([item.scope, item.kind, item.type, item.id]) : undefined
const record = (value: unknown): value is Node =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Only observable declarations, using the IR's existing semantic contract. A node ID
 * selects a candidate role; it is never evidence that the learner's behavior is correct.
 * Functions' locals cannot replace the enclosing game's objects through a matching ID.
 */
function declarations(
  project: unknown,
  syntax: ReturnType<typeof createProjectSymbolSyntax>,
): Declaration[] {
  if (!record(project) || project.bridgeCodeAhead === true || project.kind === 'pro') return []
  const ir = record(project.ir) ? project.ir : {}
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
        project,
      })
    }
  }
  if (syntax.sourceRootsNeeded(project)) {
    const represented = new Set(result.map((item) => syntax.compiled(project)(item.name)))
    for (const native of syntax.index(project).roots) {
      if (represented.has(native.name)) continue
      const kind = native.kinds.includes('class')
        ? 'class'
        : native.kinds.includes('function')
          ? 'function'
          : 'variable'
      result.push({
        scope: 'project',
        kind,
        type: kind === 'function' ? 'funcDecl' : kind === 'class' ? 'classDecl' : 'var',
        name: native.name,
        id: null,
        field: 'name',
        node: native.definition?.node ?? {},
        project,
        native,
      })
    }
  }
  return result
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
  const syntax = createProjectSymbolSyntax()
  const original = declarations(reference, syntax),
    current = declarations(project, syntax)
  const aliases: ProjectRoleAlias[] = original.map((declaration) => ({
    declaration,
    definition: declaration,
    origin: declarationOrigin(declaration),
    name: declaration.name,
    project: reference,
    native: declaration.native,
  }))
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
    for (const kind of projectRoleKinds(item)) append(rolesByName, `${kind}:${item.name}`, item)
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
    for (const declaration of declarations(witness, syntax)) {
      const named = rolesByName.get(`${declaration.kind}:${declaration.name}`) ?? []
      const origins = declaration.id ? (rolesByOrigin.get(identity(declaration)) ?? []) : []
      const role =
        origins.length === 1
          ? origins[0]
          : named.length === 1 && named[0]?.type === declaration.type
            ? named[0]
            : undefined
      if (role) {
        aliases.push({
          declaration: role,
          definition: declaration,
          origin: declarationOrigin(declaration),
          name: declaration.name,
          project: witness,
          native: declaration.native,
        })
        if (!named.length) append(rolesByName, `${declaration.kind}:${declaration.name}`, role)
      } else {
        original.push(declaration)
        addRole(declaration)
        aliases.push({
          declaration,
          definition: declaration,
          origin: declarationOrigin(declaration),
          name: declaration.name,
          project: witness,
          native: declaration.native,
        })
      }
    }
  }
  coalesceSourceRoleAliases(original, aliases, syntax)
  const sourceDefinitions = new Map<Declaration, Set<Declaration>>()
  for (const alias of aliases) {
    const definitions = sourceDefinitions.get(alias.declaration) ?? new Set<Declaration>()
    definitions.add(alias.definition)
    sourceDefinitions.set(alias.declaration, definitions)
  }
  const originalByName = new Map<string, Set<Declaration>>()
  const currentByName = new Map<string, Declaration[]>()
  const currentByRoleType = new Map<string, Declaration[]>()
  const currentByOrigin = new Map<string, Declaration[]>()
  const originalByOrigin = new Map<string, Set<Declaration>>()
  const matches = new Map<Declaration, Declaration>()
  const claimed = new Set<Declaration>()
  const currentByNode = new Map<Declaration['node'], Declaration[]>()
  for (const item of current) {
    const nodes = currentByNode.get(item.node) ?? []
    nodes.push(item)
    currentByNode.set(item.node, nodes)
  }
  // Reviewing the exact same immutable author snapshot needs no inference by
  // initializer or spelling. A shared declaration node is actual provenance.
  for (const source of original) {
    const exact = new Set<Declaration>()
    for (const definition of sourceDefinitions.get(source) ?? []) {
      if (definition.project !== project) continue
      for (const candidate of currentByNode.get(definition.node) ?? []) exact.add(candidate)
    }
    const candidate = exact.size === 1 ? exact.values().next().value : undefined
    if (!candidate || claimed.has(candidate)) continue
    matches.set(source, candidate)
    claimed.add(candidate)
  }
  const originKey = (item: Declaration) =>
    JSON.stringify([item.scope, item.kind, item.type, item.id])
  for (const alias of aliases) {
    if (!alias.origin) continue
    const origins = originalByOrigin.get(alias.origin) ?? new Set<Declaration>()
    origins.add(alias.declaration)
    originalByOrigin.set(alias.origin, origins)
  }
  for (const alias of aliases) {
    for (const kind of alias.native?.kinds ?? projectRoleKinds(alias.declaration)) {
      const key = `${kind}:${alias.name}`
      const entries = originalByName.get(key) ?? new Set<Declaration>()
      entries.add(alias.declaration)
      originalByName.set(key, entries)
    }
  }
  for (const item of current) {
    for (const kind of projectRoleKinds(item))
      append(currentByRoleType, JSON.stringify([item.scope, kind, item.type]), item)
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
  const originCandidates = new Map<Declaration, Set<Declaration>>()
  for (const alias of aliases) {
    if (!alias.origin || originalByOrigin.get(alias.origin)?.size !== 1) continue
    const candidates = currentByOrigin.get(alias.origin) ?? []
    const available = originCandidates.get(alias.declaration) ?? new Set<Declaration>()
    for (const candidate of candidates) available.add(candidate)
    originCandidates.set(alias.declaration, available)
  }
  for (const [source, candidates] of originCandidates) {
    if (matches.has(source)) continue
    const candidate = candidates.size === 1 ? candidates.values().next().value : undefined
    if (!candidate || claimed.has(candidate)) continue
    matches.set(source, candidate)
    claimed.add(candidate)
  }
  // Resolve typed declaration dependencies to model roles, never by replacing text.
  // This fragment has no local scopes; callbacks/functions still need flow proofs.
  let remaining = 200_000,
    remainingChars = 2_000_000
  const roleIds = new Map(original.map((declaration, index) => [declaration, index]))
  const currentByKindName = new Map<string, Declaration[]>()
  for (const item of current)
    for (const kind of projectRoleKinds(item))
      append(currentByKindName, `${kind}:${item.name}`, item)
  const nativeMode =
    aliases.some((alias) => alias.native !== undefined) ||
    current.some((item) => item.native !== undefined)
  const nativeSourceRoles = new Map<ProjectJavaScriptIndex, Map<object, Set<Declaration>>>()
  const nativeCurrentRoles = new Map<ProjectJavaScriptIndex, Map<object, Set<Declaration>>>()
  const nativeRoles = (index: ProjectJavaScriptIndex, source: boolean) => {
    const cache = source ? nativeSourceRoles : nativeCurrentRoles
    let known = cache.get(index)
    if (known) return known
    known = new Map()
    const entries = source
      ? aliases
      : current.map((declaration) => ({
          declaration,
          project,
          name: declaration.name,
          native: declaration.native,
        }))
    for (const entry of entries) {
      if (syntax.index(entry.project) !== index) continue
      const root = syntax.root(entry.project, entry.name, entry.native)
      const roles = known.get(root.identity) ?? new Set<Declaration>()
      roles.add(entry.declaration)
      known.set(root.identity, roles)
    }
    cache.set(index, known)
    return known
  }
  const sourceContext = (
    source: boolean,
    reverse: ReadonlyMap<Declaration, Declaration>,
  ): SourceSignatureContext => ({
    syntax,
    spend: (depth, text) => {
      if (--remaining < 0 || depth > 64) throw new ProjectStructureAnalysisLimitError()
      if (text) {
        remainingChars -= text.length
        if (remainingChars < 0) throw new ProjectStructureAnalysisLimitError()
      }
    },
    role: (index, identity) => {
      const roles = nativeRoles(index, source).get(identity)
      if (roles?.size !== 1) return undefined
      const item = roles.values().next().value
      const role = item && (source ? item : reverse.get(item))
      return role ? roleIds.get(role) : undefined
    },
  })
  const categories = new Map<Declaration, string>()
  const category = (item: Declaration) => {
    let known = categories.get(item)
    if (!known) {
      known = sourceRoleCategory(item, sourceContext(true, new Map()))
      categories.set(item, known)
    }
    return known
  }
  const sourceSignatures = new Map<Declaration, string | undefined>()
  const currentSignatures = new Map<Declaration, string>()
  const signature = (
    declaration: Declaration,
    source: boolean,
    reverse: ReadonlyMap<Declaration, Declaration>,
  ): string | undefined => {
    if (!nativeMode && declaration.kind !== 'variable') return undefined
    const cache = source ? sourceSignatures : currentSignatures
    if (cache.has(declaration)) return cache.get(declaration)
    if (nativeMode) {
      const result = sourceRoleSignature(declaration, sourceContext(source, reverse))
      if (source || result !== undefined) cache.set(declaration, result)
      return result
    }
    let supported = true
    const canonical = (value: unknown, depth: number): unknown => {
      if (--remaining < 0 || depth > 64) throw new ProjectStructureAnalysisLimitError()
      if (typeof value === 'string') {
        remainingChars -= value.length
        if (remainingChars < 0) throw new ProjectStructureAnalysisLimitError()
      }
      if (Array.isArray(value)) return ['array', value.map((item) => canonical(item, depth + 1))]
      if (!record(value)) return [typeof value, value]
      // Blockly round trips turn shorthand literals (x: 211) into expression
      // nodes (x: {type:'num',value:211}). These are the same declaration value,
      // not a different role. Preserve every nonliteral expression and number.
      if (
        Object.keys(value).every((key) => ['type', 'value', '__id'].includes(key)) &&
        ((value.type === 'num' &&
          typeof value.value === 'number' &&
          Number.isFinite(value.value)) ||
          (value.type === 'str' && typeof value.value === 'string') ||
          (value.type === 'bool' && typeof value.value === 'boolean'))
      )
        return canonical(value.value, depth + 1)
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
        // A material replacement or recreated block can match the section's
        // private checkpoint/solution rather than its original starting image.
        // All snapshots still describe one role; repeated aliases cannot make
        // one role look ambiguous or select between two learner declarations.
        const definitions = source ? (sourceDefinitions.get(item) ?? [item]) : [item]
        const keys = new Set<string>()
        for (const definition of definitions) {
          const key = signature(definition, source, reverse)
          if (key) keys.add(key)
        }
        for (const key of keys) append(index, key, item)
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
    const incomingSource = new Map<string, Declaration[]>()
    const incomingCurrent = new Map<string, Declaration[]>()
    for (const [items, index, source] of [
      [unresolved, incomingSource, true],
      [candidates, incomingCurrent, false],
    ] as const)
      for (const item of items) {
        if (source ? matches.has(item) : claimed.has(item)) continue
        if (item.kind !== 'variable' || item.type !== 'var') continue
        const counterparts = source ? candidates : unresolved
        if (
          !counterparts.some(
            (other) =>
              other.kind === 'variable' &&
              other.type === 'var' &&
              (source ? !claimed.has(other) : !matches.has(other)),
          )
        )
          continue
        const keys = new Set<string>()
        const definitions = source ? (sourceDefinitions.get(item) ?? [item]) : [item]
        for (const definition of definitions)
          for (const key of sourceRoleConsumerSignatures(
            definition,
            sourceContext(source, reverse),
          ))
            keys.add(key)
        for (const key of keys) append(index, key, item)
      }
    for (const [key, sources] of incomingSource) bindUnique(sources, incomingCurrent.get(key))
    // Unique categories/kinds select candidates; only actual checks can approve them.
    const byFamily = (items: readonly Declaration[], coarse: boolean) => {
      const index = new Map<string, Declaration[]>()
      for (const item of items)
        for (const kind of projectRoleKinds(item))
          append(
            index,
            JSON.stringify([
              item.scope,
              kind,
              nativeMode ? (coarse ? '*' : category(item)) : item.type,
            ]),
            item,
          )
      return index
    }
    for (const coarse of nativeMode ? [false, true] : [false]) {
      const bySourceType = byFamily(
        original.filter((item) => !matches.has(item)),
        coarse,
      )
      const byCurrentType = byFamily(
        current.filter((item) => !claimed.has(item)),
        coarse,
      )
      for (const [key, sources] of bySourceType) bindUnique(sources, byCurrentType.get(key))
    }
  }
  const referenceFor = (name: string, kind: Kind): Reference => {
    const available = originalByName.get(`${kind}:${name}`)
    if (!available?.size) return { source: 'literal', name }
    if (record(project) && project.bridgeCodeAhead === true)
      throw new ProjectSymbolResolutionError()
    // Molds and start share the same generated project-run lexical scope.
    // Editing areas are provenance, not separate JavaScript namespaces.
    if (available.size !== 1) throw new ProjectSymbolResolutionError()
    const source = available.values().next().value
    const matched = source && matches.get(source)
    if (!matched) {
      const candidates =
        source &&
        (nativeMode
          ? current.filter((item) => projectRoleKinds(item).includes(kind))
          : (currentByRoleType.get(JSON.stringify([source.scope, source.kind, source.type])) ?? []))
      if (candidates && !candidates.some((item) => !claimed.has(item))) {
        syntax.index(project).assertComplete()
        return { source: 'absent' }
      }
      throw new ProjectSymbolResolutionError()
    }
    return { source: 'model', name: matched.name, scope: matched.scope }
  }
  const resolve = (name: string, kind: Kind) => {
    const result = referenceFor(name, kind)
    if (result.source === 'absent') throw new MissingProjectRoleError()
    return result.name
  }
  let originalEmitted: Map<string, Declaration[]> | undefined
  const emitted = (name: string, kind: 'variable' | 'function') => {
    if (!original.length) return name
    if (!originalEmitted) {
      originalEmitted = new Map()
      for (const alias of aliases) {
        const identifier = syntax.identifier(alias.project, alias.name, alias.native)
        for (const kind of alias.native?.kinds ?? projectRoleKinds(alias.declaration)) {
          const key = `${kind}:${identifier}`
          const entries = originalEmitted.get(key) ?? []
          if (!entries.includes(alias.declaration)) entries.push(alias.declaration)
          originalEmitted.set(key, entries)
        }
      }
    }
    const sources =
      kind === 'variable'
        ? [
            ...new Set(
              ['variable', 'function', 'class'].flatMap(
                (kind) => originalEmitted?.get(`${kind}:${name}`) ?? [],
              ),
            ),
          ]
        : (originalEmitted.get(`${kind}:${name}`) ?? [])
    if (!sources.length) return name
    if (sources.length !== 1 || !sources[0]) throw new ProjectSymbolResolutionError()
    if (record(project) && project.bridgeCodeAhead === true)
      throw new ProjectSymbolResolutionError()
    const matched = matches.get(sources[0])
    if (!matched) {
      if (referenceFor(sources[0].name, kind).source === 'absent')
        throw new MissingProjectRoleError()
      throw new ProjectSymbolResolutionError()
    }
    return syntax.identifier(project, matched.name, matched.native)
  }
  const conceptReference = (name: string, kind: 'variable' | 'function') => {
    const available = originalByName.get(`${kind}:${name}`)
    if (!available?.size) return { source: 'literal' as const }
    if (!record(project) || project.bridgeCodeAhead === true)
      throw new ProjectSymbolResolutionError()
    if (available.size !== 1) throw new ProjectSymbolResolutionError()
    const source = available.values().next().value
    if (!source) throw new ProjectSymbolResolutionError()
    const matched = matches.get(source)
    if (!matched) {
      // A not-yet-created concept is an ordinary missing objective. Multiple
      // viable roles remain a technical ambiguity; never choose by spelling.
      const candidates = nativeMode
        ? current.filter((item) => projectRoleKinds(item).includes(kind))
        : (currentByRoleType.get(JSON.stringify([source.scope, source.kind, source.type])) ?? [])
      if (!candidates.some((item) => !claimed.has(item))) {
        // Prove absence from the current native source, including rawJS and hoisted var.
        syntax.index(project).assertComplete()
        return { source: 'absent' as const }
      }
      throw new ProjectSymbolResolutionError()
    }
    const identifier = syntax.identifier(project, matched.name, matched.native)
    const baselineAlias = aliases.find(
      (alias) => alias.native && alias.declaration === source && alias.project === reference,
    )
    const baseline = baselineAlias
      ? syntax.root(reference, baselineAlias.name, baselineAlias.native)
      : undefined
    return { source: 'model' as const, identifier, baseline }
  }
  return {
    reference: referenceFor,
    conceptReference,
    concepts: () => syntax.index(project),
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
