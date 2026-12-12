import { z } from 'zod'
import { ProjectStructureAnalysisLimitError } from '../learning/project-analysis-limit'
import { ProjectSymbolResolutionError } from '../learning/project-symbol-resolution'
import { StudioPortablePathSchema } from './project-environment'
import { copyStudioProjectJson } from './project-json'
import { type StudioPythonBindings, StudioPythonBindingsSchema } from './python-bindings'
import { STUDIO_PYTHON_INSPECTION_LIMITS } from './python-inspection'
import { STUDIO_PYTHON_STRUCTURE_LIMITS as limits } from './python-structure-limits'

type Symbol = StudioPythonBindings['symbols'][number]
type Import = StudioPythonBindings['imports'][number]
type Kind = 'variable' | 'function' | 'class' | 'import'
export type StudioPythonRoleFile = { path: string; bindings: StudioPythonBindings }
export type StudioPythonRoleRequest = { file: string; name: string; kind: Kind }
export type StudioPythonRoleTarget =
  | { status: 'mapped'; file: string; name: string; binding: string }
  | { status: 'absent'; file: string }
export class StudioPythonImportIdentityRequiredError extends Error {
  constructor() {
    super('Verified import identities are required.')
    this.name = 'StudioPythonImportIdentityRequiredError'
  }
}

export class StudioPythonAccessIdentityRequiredError extends Error {
  constructor() {
    super('Verified member access identities are required.')
    this.name = 'StudioPythonAccessIdentityRequiredError'
  }
}

type Role = {
  id: string
  witnesses: { file: StudioPythonRoleFile; symbol: Symbol; owner: number }[]
}

// This is a pure identity resolver, NOT an execution verdict or an authority grant.
// A server caller must first verify source/revision/compiler and private-reference ownership.
// It must execute mapped probes against the learner's original, unchanged program.
export function prepareStudioPythonRoleResolution(input: {
  current: readonly StudioPythonRoleFile[]
  references: readonly (readonly StudioPythonRoleFile[])[]
  /** Host-owned callback backed by source/SDK namespace leases. No callback means
   * unknown import identity, never a spelling-based import signature. */
  importIdentity?(input: { owner: number | null; file: string; binding: string }): readonly string[]
  accessIdentity?(input: { owner: number | null; file: string; access: string }): string | undefined
  /** Optional canonical identities from a verified scoped/object analysis.
   * Absence keeps structural local alpha identity without SDK/type inference. */
  scopedAccessIdentity?(input: {
    owner: number | null
    file: string
    access: string
  }): string | undefined
}) {
  let remaining = limits.nodes * 8
  const spend = (count = 1) => {
    remaining -= count
    if (remaining < 0) throw new ProjectStructureAnalysisLimitError()
  }
  if (input.references.length < 1 || input.references.length > 2)
    throw new ProjectSymbolResolutionError()
  let bytes = 0
  const detach = (files: readonly StudioPythonRoleFile[]) => {
    if (files.length > limits.bindingScopes) throw new ProjectStructureAnalysisLimitError()
    const paths = new Set<string>()
    return files.map((file) => {
      const path = StudioPortablePathSchema.parse(file.path)
      if (!/\.pyi?$/.test(path) || paths.has(path)) throw new ProjectSymbolResolutionError()
      paths.add(path)
      const bindings = StudioPythonBindingsSchema.parse(file.bindings)
      bytes += new TextEncoder().encode(JSON.stringify(bindings)).byteLength
      if (bytes > (1 + input.references.length) * STUDIO_PYTHON_INSPECTION_LIMITS.reportBytes)
        throw new ProjectStructureAnalysisLimitError()
      return { path, bindings }
    })
  }
  const current = detach(input.current)
  const references = input.references.map(detach)
  const owners = new Map<StudioPythonRoleFile, number | null>()
  for (const file of current) owners.set(file, null)
  references.forEach((files, index) => {
    for (const file of files) owners.set(file, index)
  })
  const accessSignatures = new Map<StudioPythonRoleFile, Map<string, string | undefined>>()
  const importSignatures = new Map<StudioPythonRoleFile, Map<string, string | undefined>>()
  const referencePaths = new Set(references.flatMap((files) => files.map((file) => file.path)))
  const indices = new Map<StudioPythonRoleFile, Map<string, Symbol>>()
  const accessIndices = new Map<
    StudioPythonRoleFile,
    Map<string, NonNullable<StudioPythonBindings['accesses']>['items'][number]>
  >()
  const importIndices = new Map<StudioPythonRoleFile, Map<string, Import[]>>()
  for (const file of [...current, ...references.flat()]) {
    indices.set(file, new Map(file.bindings.symbols.map((symbol) => [symbol.id, symbol])))
    accessIndices.set(
      file,
      new Map((file.bindings.accesses?.items ?? []).map((access) => [access.id, access])),
    )
    const imports = new Map<string, Import[]>()
    for (const item of file.bindings.imports)
      if (item.kind !== 'star') {
        let group = imports.get(item.binding)
        if (!group) {
          group = []
          imports.set(item.binding, group)
        }
        group.push(item)
      }
    importIndices.set(file, imports)
  }
  const primary = (symbol: Symbol): Kind | undefined =>
    symbol.kinds.includes('function')
      ? 'function'
      : symbol.kinds.includes('class')
        ? 'class'
        : symbol.kinds.includes('import')
          ? 'import'
          : symbol.kinds.includes('variable')
            ? 'variable'
            : undefined
  const roots = (file: StudioPythonRoleFile) =>
    file.bindings.symbols.filter((symbol) => symbol.scope === 's0' && primary(symbol))
  const signature = (
    file: StudioPythonRoleFile,
    symbol: Symbol,
    rootIdentity: (id: string) => string | undefined,
  ) => {
    if (
      !symbol.definitions.length ||
      symbol.definitions.some((definition) => definition.scope !== symbol.scope)
    )
      return undefined
    // Public module/member names survive alias renaming. An import that is later
    // reassigned has no stable origin and must not acquire an import signature.
    if (primary(symbol) === 'import') {
      if (symbol.definitions.some((definition) => definition.kind !== 'import')) return undefined
      const origins = importIndices.get(file)!.get(symbol.id) ?? []
      spend(origins.length)
      if (origins.length !== symbol.definitions.length) return undefined
      let cached = importSignatures.get(file)
      if (!cached) {
        cached = new Map()
        importSignatures.set(file, cached)
      }
      if (cached.has(symbol.id)) return cached.get(symbol.id)
      if (!input.importIdentity) {
        cached.set(symbol.id, undefined)
        return undefined
      }
      const owner = owners.get(file)
      if (owner === undefined) throw new ProjectSymbolResolutionError()
      const identities = z
        .array(z.string().min(1).max(STUDIO_PYTHON_INSPECTION_LIMITS.reportBytes))
        .max(limits.bindingDefinitions)
        .parse(
          copyStudioProjectJson(
            input.importIdentity({ owner, file: file.path, binding: symbol.id }),
            {
              nodes: limits.nodes,
              textChars: STUDIO_PYTHON_INSPECTION_LIMITS.reportBytes,
              depth: 8,
            },
          ),
        )
      if (identities.length !== origins.length) throw new ProjectSymbolResolutionError()
      const identity = JSON.stringify(identities)
      cached.set(symbol.id, identity)
      return identity
    }
    const symbols = indices.get(file)!
    const result: unknown[] = []
    for (const definition of symbol.definitions) {
      const locals = new Map<string, number>()
      const localIdentity = (binding: string) => {
        if (!locals.has(binding)) locals.set(binding, locals.size)
        return locals.get(binding)!
      }
      const tokens: unknown[] = []
      for (const [kind, value] of definition.tokens) {
        spend()
        if (kind === 'shape') {
          tokens.push([kind, value])
          continue
        }
        if (kind === 'access') {
          const access = accessIndices.get(file)!.get(value)!
          const root = symbols.get(access.binding)!
          if (root.scope !== 's0' && !input.scopedAccessIdentity) {
            // Structural alpha identity only: preserve the literal property/API
            // path and native operation. A local must never borrow a same-named
            // module's curated identity. This does not prove a runtime object,
            // a property rename or correctness; mapped functions still execute.
            tokens.push(['local-access', localIdentity(root.id), access.mode, access.path])
            continue
          }
          let cached = accessSignatures.get(file)
          if (!cached) {
            cached = new Map()
            accessSignatures.set(file, cached)
          }
          if (!cached.has(value)) {
            const owner = owners.get(file)
            if (owner === undefined) throw new ProjectSymbolResolutionError()
            const identify = root.scope === 's0' ? input.accessIdentity : input.scopedAccessIdentity
            const identity = identify?.({ owner, file: file.path, access: value })
            cached.set(
              value,
              identity === undefined
                ? undefined
                : z
                    .string()
                    .min(1)
                    .max(limits.callTargetChars * 4)
                    .parse(identity),
            )
          }
          const identity = cached.get(value)
          if (root.scope !== 's0') {
            // Keep the lexical receiver relationship even when a host-owned
            // analysis supplies a canonical SDK member/method identity. An
            // unknown local retains structural alpha identity only; it never
            // borrows the SDK identity of a same-spelled module or parameter.
            tokens.push(
              identity === undefined
                ? ['local-access', localIdentity(root.id), access.mode, access.path]
                : ['local-access', localIdentity(root.id), access.mode, 'canonical', identity],
            )
            continue
          }
          if (identity === undefined) return undefined
          tokens.push(['access', identity])
          continue
        }
        if (value === symbol.id) {
          tokens.push(['self'])
          continue
        }
        const target = symbols.get(value)!
        if (target.scope === 's0') {
          const role = rootIdentity(value)
          if (role === undefined) return undefined
          tokens.push(['role', role])
        } else {
          tokens.push(['local', localIdentity(value)])
        }
      }
      result.push([definition.kind, tokens])
    }
    return JSON.stringify(result)
  }
  const pattern = (file: StudioPythonRoleFile, symbol: Symbol) => {
    const ids: string[] = []
    const positions = new Map<string, number>()
    const key = signature(file, symbol, (id) => {
      let index = positions.get(id)
      if (index === undefined) {
        index = ids.length
        positions.set(id, index)
        ids.push(id)
      }
      return `dependency${index}`
    })
    return { key, ids }
  }
  const cache = new Map<string, (request: StudioPythonRoleRequest) => StudioPythonRoleTarget>()
  const preparing = new Set<string>()
  const prepareFile = (path: string) => {
    // Check only evidence used by this file-local resolver. An unsupported generic
    // stub or unrelated module cannot veto a clear role in the requested source.
    // Open imports in that source still require a verified export namespace.
    for (const file of [...current, ...references.flat()])
      if (file.path === path && file.bindings.status !== 'complete')
        throw new ProjectSymbolResolutionError()
    const roles: Role[] = []
    const byName = new Map<string, Role>()
    const roleOf = new Map<StudioPythonRoleFile, Map<string, Role>>()
    references.forEach((files, owner) => {
      const file = files.find((item) => item.path === path)
      if (!file) return
      const lookup = new Map<string, Role>()
      roleOf.set(file, lookup)
      for (const symbol of roots(file)) {
        let role = byName.get(symbol.name)
        if (!role) {
          role = { id: `r${roles.length}`, witnesses: [] }
          roles.push(role)
          byName.set(symbol.name, role)
        }
        role.witnesses.push({ file, symbol, owner })
        lookup.set(symbol.id, role)
      }
    })
    const modelSignature = (witness: Role['witnesses'][number]) =>
      signature(witness.file, witness.symbol, (id) => roleOf.get(witness.file)?.get(id)?.id)
    // Initial and final author snapshots can rename the same role. Coalesce only
    // an exact, unique signature across disjoint owners; never two roles that
    // coexist in a single model, even if their initial values happen to agree.
    for (let changed = true; changed; ) {
      changed = false
      const groups = new Map<string, Set<Role>>()
      for (const role of roles)
        if (role.witnesses.length)
          for (const witness of role.witnesses) {
            spend()
            const key = modelSignature(witness)
            if (key !== undefined) {
              let group = groups.get(key)
              if (!group) {
                group = new Set()
                groups.set(key, group)
              }
              group.add(role)
            }
          }
      for (const group of groups.values()) {
        if (group.size !== 2) continue
        const [one, two] = [...group]
        if (!one || !two || !one.witnesses.length || !two.witnesses.length) continue
        const owners = new Set(one.witnesses.map((witness) => witness.owner))
        if (two.witnesses.some((witness) => owners.has(witness.owner))) continue
        for (const witness of two.witnesses) {
          one.witnesses.push(witness)
          byName.set(witness.symbol.name, one)
          roleOf.get(witness.file)!.set(witness.symbol.id, one)
        }
        two.witnesses = []
        changed = true
      }
    }
    const file = current.find((item) => item.path === path)
    const candidates = file ? roots(file) : []
    const mapped = new Map<Role, Symbol>()
    const claimed = new Map<string, Role>()
    for (let changed = true; changed; ) {
      changed = false
      const modelGroups = new Map<string, Set<Role>>()
      const childGroups = new Map<string, Symbol[]>()
      for (const role of roles)
        if (role.witnesses.length && !mapped.has(role))
          for (const witness of role.witnesses) {
            spend()
            const key = modelSignature(witness)
            if (key !== undefined) {
              let group = modelGroups.get(key)
              if (!group) {
                group = new Set()
                modelGroups.set(key, group)
              }
              group.add(role)
            }
          }
      if (file)
        for (const symbol of candidates)
          if (!claimed.has(symbol.id)) {
            const key = signature(file, symbol, (id) => claimed.get(id)?.id)
            if (key !== undefined) {
              let group = childGroups.get(key)
              if (!group) {
                group = []
                childGroups.set(key, group)
              }
              group.push(symbol)
            }
          }
      // A role with two different author signatures must also have one unique
      // child across all of them. No source order or original spelling tie-break.
      const proposals = new Map<Role, Set<Symbol>>()
      for (const [key, group] of modelGroups) {
        const children = childGroups.get(key)
        if (group.size !== 1 || children?.length !== 1) continue
        const role = [...group][0]!
        let proposed = proposals.get(role)
        if (!proposed) {
          proposed = new Set()
          proposals.set(role, proposed)
        }
        proposed.add(children[0]!)
      }
      const accept = (proposed: Map<Role, Set<Symbol>>) => {
        const demand = new Map<Symbol, number>()
        for (const values of proposed.values())
          for (const value of values) demand.set(value, (demand.get(value) ?? 0) + 1)
        for (const [role, values] of proposed)
          if (values.size === 1) {
            const value = [...values][0]!
            if (demand.get(value) === 1) {
              mapped.set(role, value)
              claimed.set(value.id, role)
              changed = true
            }
          }
      }
      accept(proposals)
      if (changed) continue
      // A known function can identify the module memory it actually uses, even
      // when several memories start with the same value. Require exact native
      // syntax modulo binding identities and a bijection of dependency edges.
      const dependencies = new Map<Role, Set<Symbol>>()
      if (file)
        for (const [role, target] of mapped) {
          const child = pattern(file, target)
          if (child.key === undefined || !child.ids.length) continue
          for (const witness of role.witnesses) {
            const model = pattern(witness.file, witness.symbol)
            if (model.key !== child.key || model.ids.length !== child.ids.length) continue
            const edges = model.ids.map((id, index) => ({
              role: roleOf.get(witness.file)!.get(id)!,
              symbol: indices.get(file)!.get(child.ids[index]!)!,
            }))
            if (
              edges.some(
                (edge) =>
                  !edge.role ||
                  !edge.symbol ||
                  (mapped.has(edge.role) && mapped.get(edge.role) !== edge.symbol) ||
                  (claimed.has(edge.symbol.id) && claimed.get(edge.symbol.id) !== edge.role),
              )
            )
              continue
            for (const edge of edges)
              if (!mapped.has(edge.role)) {
                let values = dependencies.get(edge.role)
                if (!values) {
                  values = new Set()
                  dependencies.set(edge.role, values)
                }
                values.add(edge.symbol)
              }
          }
        }
      accept(dependencies)
      if (changed) continue
      // Different, correct algorithms need not share syntax. A sole remaining
      // compatible binding is a probe target, NEVER a positive correctness result.
      const available = new Map<Kind, Symbol[]>()
      for (const candidate of candidates) {
        spend()
        const kind = primary(candidate)
        if (claimed.has(candidate.id) || !kind) continue
        let group = available.get(kind)
        if (!group) {
          group = []
          available.set(kind, group)
        }
        group.push(candidate)
      }
      const pending = roles
        .filter((role) => role.witnesses.length && !mapped.has(role))
        .map((role) => ({
          role,
          kinds: new Set(role.witnesses.map((witness) => primary(witness.symbol))),
        }))
      const demand = new Map<Kind, number>()
      for (const item of pending)
        for (const kind of item.kinds)
          if (kind) {
            spend()
            demand.set(kind, (demand.get(kind) ?? 0) + 1)
          }
      // Count ambiguity by kind. Do not allocate/scan a roots x roots matrix:
      // unrelated ambiguous memories must not consume the analysis budget of a
      // uniquely identified function. Multi-kind roles still claim all candidates.
      for (const { role, kinds } of pending) {
        let count = 0,
          sole: Symbol | undefined
        for (const kind of kinds)
          if (kind) {
            spend()
            const values = available.get(kind)
            count += values?.length ?? 0
            if (values?.length === 1) sole = values[0]
          }
        if (count === 1 && sole && demand.get(primary(sole)!) === 1) {
          mapped.set(role, sole)
          claimed.set(sole.id, role)
          changed = true
        }
      }
    }
    return (request: StudioPythonRoleRequest): StudioPythonRoleTarget => {
      const role = byName.get(request.name.normalize('NFKC'))
      if (!role?.witnesses.some((witness) => witness.symbol.kinds.includes(request.kind)))
        throw new ProjectSymbolResolutionError()
      const target = mapped.get(role)
      if (target) {
        if (!target.kinds.includes(request.kind)) throw new ProjectSymbolResolutionError()
        return { status: 'mapped', file: path, name: target.name, binding: target.id }
      }
      const kinds = new Set(role.witnesses.map((witness) => primary(witness.symbol)))
      if (
        candidates.some((candidate) => !claimed.has(candidate.id) && kinds.has(primary(candidate)))
      )
        throw new ProjectSymbolResolutionError()
      return { status: 'absent', file: path }
    }
  }
  return (request: StudioPythonRoleRequest): StudioPythonRoleTarget => {
    spend()
    const path = StudioPortablePathSchema.parse(request.file)
    if (
      !referencePaths.has(path) ||
      !path.endsWith('.py') ||
      !request.name ||
      request.name.length > limits.nameChars ||
      !['variable', 'function', 'class', 'import'].includes(request.kind)
    )
      throw new ProjectSymbolResolutionError()
    let resolve = cache.get(path)
    if (!resolve) {
      if (preparing.has(path)) throw new ProjectSymbolResolutionError()
      preparing.add(path)
      try {
        resolve = prepareFile(path)
        cache.set(path, resolve)
      } finally {
        preparing.delete(path)
      }
    }
    return resolve(request)
  }
}
