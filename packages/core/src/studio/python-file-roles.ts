import { z } from 'zod'
import { ProjectStructureAnalysisLimitError } from '../learning/project-analysis-limit'
import { ProjectSymbolResolutionError } from '../learning/project-symbol-resolution'
import { StudioPortablePathSchema, StudioPythonEntrypointSchema } from './project-environment'
import { copyStudioProjectJson } from './project-json'
import { StudioPythonBindingsSchema } from './python-bindings'
import { STUDIO_PYTHON_INSPECTION_LIMITS } from './python-inspection'
import {
  type prepareStudioPythonNamespace,
  STUDIO_PYTHON_NAMESPACE_MODULES_MAX,
} from './python-namespace'
import { STUDIO_PYTHON_STRUCTURE_LIMITS as limits } from './python-structure-limits'
import type { StudioPythonRoleFile } from './python-symbol-roles'

type Program = {
  entrypoint: string
  files: readonly StudioPythonRoleFile[]
  namespace?: ReturnType<typeof prepareStudioPythonNamespace>
}
type Node = { file: string; dependencies: Set<string>; profile?: string }

export class StudioPythonFileNamespaceRequiredError extends Error {
  constructor() {
    super('Verified namespace projections are required to identify a non-entrypoint file.')
    this.name = 'StudioPythonFileNamespaceRequiredError'
  }
}

/** Private source identity, NOT a grade, authority grant or runtime observation.
 * Callers must supply host-owned namespace projections from verified source/SDK
 * leases and attest those exact leases before consuming these mappings.
 * Physical names never seed or break a tie. Unreached files never become targets.
 */
export function prepareStudioPythonFileRoles(input: {
  current: Program
  references: readonly Program[]
}) {
  let remaining = limits.nodes * 8
  const spend = (amount = 1) => {
    remaining -= amount
    if (remaining < 0) throw new ProjectStructureAnalysisLimitError()
  }
  function unavailable(): never {
    throw new ProjectSymbolResolutionError()
  }
  if (input.references.length < 1 || input.references.length > 2) unavailable()
  const capture = (program: Program) => {
    const entrypoint = StudioPythonEntrypointSchema.parse(program.entrypoint)
    const files = z
      .array(
        z.strictObject({ path: StudioPortablePathSchema, bindings: StudioPythonBindingsSchema }),
      )
      .max(STUDIO_PYTHON_INSPECTION_LIMITS.files)
      .parse(
        copyStudioProjectJson(program.files, {
          nodes: limits.nodes * 8,
          textChars: STUDIO_PYTHON_INSPECTION_LIMITS.reportBytes,
          depth: limits.bindingDepth + 16,
        }),
      )
    const byPath = new Map(files.map((file) => [file.path, file.bindings]))
    if (byPath.size !== files.length || !byPath.has(entrypoint)) unavailable()
    return {
      entrypoint,
      files: byPath,
      namespace: program.namespace
        ? { modules: program.namespace.modules, importGraph: program.namespace.importGraph }
        : undefined,
    }
  }
  const capturedCurrent = capture(input.current)
  const capturedReferences = input.references.map(capture)
  const graph = (program: ReturnType<typeof capture>) => {
    const { entrypoint, files, namespace } = program
    if (!namespace) throw new StudioPythonFileNamespaceRequiredError()
    const modules = namespace.modules()
    const byModule = new Map(modules.map((module) => [module.module, module]))
    if (byModule.size !== modules.length || modules.length > STUDIO_PYTHON_NAMESPACE_MODULES_MAX)
      unavailable()
    const root = byModule.get('__main__')
    if (root?.source !== 'project' || root.file !== entrypoint) unavailable()
    const nodes = new Map<string, Node>()
    for (const module of modules) {
      spend()
      if (module.source !== 'project' || module.file === null) continue
      const facts = files.get(module.file)
      // Two live instances of the same physical file cannot be collapsed into a
      // single file role. A later observation must still prove its actual owner.
      if (!facts || nodes.has(module.file)) unavailable()
      const body: string[] = []
      let opaqueAccess = false
      const symbols = new Map(facts.symbols.map((symbol) => [symbol.id, symbol]))
      for (const symbol of facts.symbols) {
        spend()
        if (symbol.scope !== 's0' || symbol.kinds.includes('import')) continue
        const roots = new Map<string, number>(),
          locals = new Map<string, number>()
        const definitions = symbol.definitions.map((definition) => [
          definition.kind,
          definition.tokens.map(([kind, value]) => {
            spend()
            if (kind === 'shape') return [kind, value]
            if (kind === 'access') {
              opaqueAccess = true
              return [kind]
            }
            if (value === symbol.id) return ['self']
            const target = symbols.get(value) ?? unavailable()
            const group = target.scope === 's0' ? roots : locals
            if (!group.has(value)) group.set(value, group.size)
            return [target.scope === 's0' ? 'root' : 'local', target.kinds, group.get(value)]
          }),
        ])
        body.push(JSON.stringify([symbol.kinds, definitions]))
      }
      const node: Node = { file: module.file, dependencies: new Set() }
      if (facts.status === 'complete' && facts.namespace && !opaqueAccess)
        node.profile = JSON.stringify(body.sort())
      nodes.set(module.file, node)
    }
    // A loaded child implies that its package initializers have run. These
    // edges come from the loader's actual module hierarchy, not path guesses.
    for (const module of modules) {
      if (module.source !== 'project' || module.file === null) continue
      const node = nodes.get(module.file) ?? unavailable()
      let parentName = module.module
      while (parentName.includes('.')) {
        spend()
        parentName = parentName.slice(0, parentName.lastIndexOf('.'))
        const parent = byModule.get(parentName) ?? unavailable()
        if (parent.kind === 'module') unavailable()
        if (parent.source === 'project' && parent.file !== null) node.dependencies.add(parent.file)
      }
    }
    const external = new Map<string, Set<string>>()
    for (const edge of namespace.importGraph()) {
      spend()
      const from = byModule.get(edge.from.module)
      const loaded = byModule.get(edge.loaded.module)
      const node = nodes.get(edge.from.file)
      if (
        !node ||
        from?.file !== node.file ||
        !loaded ||
        loaded.file !== edge.loaded.file ||
        loaded.source !== edge.loaded.source
      )
        unavailable()
      const addModule = (name: string) => {
        const target = byModule.get(name) ?? unavailable()
        if (target.source === 'project' && target.file !== null) node.dependencies.add(target.file)
      }
      addModule(loaded.module)
      const value = edge.value
      if (value?.kind === 'module') addModule(value.module)
      else if (value?.kind === 'declaration') {
        const owner = byModule.get(value.module)
        if (owner?.source !== 'project' || owner.file !== value.file || !nodes.has(value.file))
          unavailable()
        node.dependencies.add(value.file)
      }
      if (loaded.source === 'sdk') {
        const key =
          value?.kind === 'external' ? ['api', value.module, value.name] : ['module', loaded.module]
        const set = external.get(node.file) ?? new Set<string>()
        set.add(JSON.stringify(key))
        external.set(node.file, set)
      }
    }
    for (const node of nodes.values()) {
      if (node.profile !== undefined)
        node.profile = JSON.stringify([node.profile, [...(external.get(node.file) ?? [])].sort()])
      for (const target of node.dependencies) if (!nodes.has(target)) unavailable()
    }
    return { entrypoint, nodes }
  }
  let prepared:
    | {
        references: ReturnType<typeof graph>[]
        mappings: Map<string, string>[]
        reverse: Map<string, string>[]
      }
    | undefined
  const ensure = () => {
    if (prepared) return prepared
    const current = graph(capturedCurrent)
    const references = capturedReferences.map(graph)
    const mappings = references.map((reference) => {
      const mapped = new Map<string, string>([[reference.entrypoint, current.entrypoint]])
      const claimed = new Map<string, string>([[current.entrypoint, reference.entrypoint]])
      const parents = (nodes: Map<string, Node>) => {
        const result = new Map<string, Set<string>>()
        for (const node of nodes.values())
          for (const dependency of node.dependencies) {
            spend()
            const set = result.get(dependency) ?? new Set<string>()
            set.add(node.file)
            result.set(dependency, set)
          }
        return result
      }
      const modelParents = parents(reference.nodes),
        currentParents = parents(current.nodes)
      let pending = new Set([reference.entrypoint])
      while (pending.size) {
        const proposals = new Map<string, Set<string>>()
        const propose = (from: string, to: string) => {
          spend()
          const set = proposals.get(from) ?? new Set<string>()
          set.add(to)
          proposals.set(from, set)
        }
        const groups = (nodes: Node[]) => {
          const result = new Map<string, string[]>()
          for (const node of nodes) {
            spend()
            if (node.profile === undefined) continue
            const set = result.get(node.profile) ?? []
            set.push(node.file)
            result.set(node.profile, set)
          }
          return result
        }
        for (const file of pending) {
          spend()
          const other = mapped.get(file) ?? unavailable()
          const models = [...(reference.nodes.get(file)?.dependencies ?? [])]
            .filter((path) => !mapped.has(path))
            .map((path) => reference.nodes.get(path) ?? unavailable())
          const children = [...(current.nodes.get(other)?.dependencies ?? [])]
            .filter((path) => !claimed.has(path))
            .map((path) => current.nodes.get(path) ?? unavailable())
          spend(models.length + children.length)
          const left = groups(models),
            right = groups(children)
          for (const [signature, paths] of left) {
            spend()
            const matches = right.get(signature)
            if (paths.length === 1 && paths[0] && matches?.length === 1 && matches[0])
              propose(paths[0], matches[0])
          }
          // A sole reached dependency can have a different, correct algorithm.
          // This identifies an execution candidate only; behavior is judged later.
          if (models.length === 1 && models[0] && children.length === 1 && children[0])
            propose(models[0].file, children[0].file)
        }
        const demand = new Map<string, Set<string>>()
        for (const [file, candidates] of proposals)
          for (const candidate of candidates) {
            spend()
            const set = demand.get(candidate) ?? new Set<string>()
            set.add(file)
            demand.set(candidate, set)
          }
        pending = new Set()
        const accepted: { file: string; candidate: string }[] = []
        for (const [file, candidates] of proposals) {
          spend()
          if (candidates.size !== 1) continue
          const [candidate] = candidates
          if (!candidate || demand.get(candidate)?.size !== 1) continue
          let consistent = true
          for (const parent of modelParents.get(file) ?? []) {
            spend()
            const mappedParent = mapped.get(parent)
            if (mappedParent && !current.nodes.get(mappedParent)?.dependencies.has(candidate))
              consistent = false
          }
          if (consistent) accepted.push({ file, candidate })
        }
        for (const { file, candidate } of accepted) {
          mapped.set(file, candidate)
          claimed.set(candidate, file)
          pending.add(file)
          for (const parent of modelParents.get(file) ?? [])
            if (mapped.has(parent)) pending.add(parent)
          for (const parent of currentParents.get(candidate) ?? []) {
            const counterpart = claimed.get(parent)
            if (counterpart) pending.add(counterpart)
          }
        }
      }
      return mapped
    })
    prepared = {
      references,
      mappings,
      reverse: mappings.map((mapping) => new Map([...mapping].map(([from, to]) => [to, from]))),
    }
    return prepared
  }
  const referenceAt = (index: number) => {
    if (!Number.isInteger(index) || index < 0 || index >= capturedReferences.length) unavailable()
    return capturedReferences[index] ?? unavailable()
  }
  return {
    target(referenceIndex: number, path: string) {
      const reference = referenceAt(referenceIndex)
      path = StudioPortablePathSchema.parse(path)
      if (path === reference.entrypoint) return capturedCurrent.entrypoint
      if (!reference.files.has(path)) return undefined
      return ensure().mappings[referenceIndex]?.get(path)
    },
    reached(referenceIndex: number, path: string) {
      const reference = referenceAt(referenceIndex)
      path = StudioPortablePathSchema.parse(path)
      if (path === reference.entrypoint) return true
      if (!reference.files.has(path)) return false
      return ensure().references[referenceIndex]?.nodes.has(path) ?? false
    },
    modelFile(referenceIndex: number, path: string) {
      const reference = referenceAt(referenceIndex)
      path = StudioPortablePathSchema.parse(path)
      if (path === capturedCurrent.entrypoint) return reference.entrypoint
      return ensure().reverse[referenceIndex]?.get(path)
    },
    pairs(referenceIndex: number) {
      referenceAt(referenceIndex)
      return [...(ensure().mappings[referenceIndex] ?? [])].map(([reference, current]) => ({
        reference,
        current,
      }))
    },
  }
}
