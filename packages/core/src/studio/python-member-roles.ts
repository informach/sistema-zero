import { z } from 'zod'
import { ProjectStructureAnalysisLimitError } from '../learning/project-analysis-limit'
import { ProjectSymbolResolutionError } from '../learning/project-symbol-resolution'
import { StudioPortablePathSchema } from './project-environment'
import { copyStudioProjectJson } from './project-json'
import { StudioPythonBindingsSchema } from './python-bindings'
import { STUDIO_PYTHON_INSPECTION_LIMITS } from './python-inspection'
import {
  type prepareStudioPythonNamespace,
  STUDIO_PYTHON_NAMESPACE_MODULES_MAX,
} from './python-namespace'
import { StudioPythonPublicNameSchema } from './python-namespace-sdk'
import { STUDIO_PYTHON_STRUCTURE_LIMITS as limits } from './python-structure-limits'
import type {
  StudioPythonRoleFile,
  StudioPythonRoleRequest,
  StudioPythonRoleTarget,
} from './python-symbol-roles'

export type StudioPythonMemberProject = {
  files: readonly StudioPythonRoleFile[]
  namespace: ReturnType<typeof prepareStudioPythonNamespace>
}
export type StudioPythonMemberRoleRequest = { file: string; path: readonly string[] }
export type StudioPythonMemberRoleTarget = { module: string; path: string[] }
const requestSchema = z.strictObject({
  file: StudioPortablePathSchema,
  path: z.array(StudioPythonPublicNameSchema).min(2).max(32),
})
function unavailable(): never {
  throw new ProjectSymbolResolutionError()
}

/** Maps explicit own-module member paths using host-proved file/binding roles.
 * Namespace/callbacks MUST be host-owned and backed by live source/SDK leases.
 * No imports, source rewrites, object getattr, execution, grading or grants.
 * Final storage identity is deliberately independent of its current value: a
 * replaced function must still be observed and fail its execution controls.
 */
export function prepareStudioPythonMemberRoles(input: {
  current: StudioPythonMemberProject
  references: readonly StudioPythonMemberProject[]
  fileRole(owner: number, file: string): string | undefined
  declarationRole(
    owner: number,
    request: StudioPythonRoleRequest & { binding: string },
  ): StudioPythonRoleTarget
}): (request: StudioPythonMemberRoleRequest) => StudioPythonMemberRoleTarget {
  let remaining = limits.nodes * 8
  const spend = (count = 1) => {
    remaining -= count
    if (remaining < 0) throw new ProjectStructureAnalysisLimitError()
  }
  if (input.references.length < 1 || input.references.length > 2) unavailable()
  const fileRole = input.fileRole,
    declarationRole = input.declarationRole
  type Module = ReturnType<StudioPythonMemberProject['namespace']['modules']>[number]
  type Member = ReturnType<StudioPythonMemberProject['namespace']['members']>[number]
  const prepare = (project: StudioPythonMemberProject) => {
    const files = z
      .array(
        z.strictObject({ path: StudioPortablePathSchema, bindings: StudioPythonBindingsSchema }),
      )
      .max(STUDIO_PYTHON_INSPECTION_LIMITS.files)
      .parse(
        copyStudioProjectJson(project.files, {
          nodes: limits.nodes * 8,
          textChars: STUDIO_PYTHON_INSPECTION_LIMITS.reportBytes,
          depth: limits.bindingDepth + 16,
        }),
      )
    const symbols = new Map(
      files.map((file) => [
        file.path,
        new Map(
          file.bindings.symbols
            .filter((symbol) => symbol.scope === 's0')
            .map((symbol) => [symbol.id, symbol]),
        ),
      ]),
    )
    if (symbols.size !== files.length) unavailable()
    const moduleList = project.namespace.modules()
    if (moduleList.length > STUDIO_PYTHON_NAMESPACE_MODULES_MAX)
      throw new ProjectStructureAnalysisLimitError()
    const modules = new Map(moduleList.map((module) => [module.module, module]))
    if (modules.size !== moduleList.length) unavailable()
    const byFile = new Map<string, Module[]>()
    for (const module of moduleList) {
      spend()
      if (module.source === 'project' && module.file !== null) {
        const group = byFile.get(module.file) ?? []
        group.push(module)
        byFile.set(module.file, group)
      }
    }
    const memberMethod = project.namespace.members
    const lookup = project.namespace.lookup
    const memberCache = new Map<
      string,
      {
        byName: Map<string, Member>
        byBinding: Map<string, Member[]>
        byModuleFile: Map<string, Member[]>
      }
    >()
    const members = (module: Module) => {
      if (module.source !== 'project' || module.kind === 'namespace' || module.file === null)
        unavailable()
      const cached = memberCache.get(module.module)
      if (cached) return cached
      const slots = memberMethod(module.module)
      spend(slots.length)
      if (slots.length > limits.bindings) throw new ProjectStructureAnalysisLimitError()
      const byName = new Map<string, Member>(),
        byBinding = new Map<string, Member[]>(),
        byModuleFile = new Map<string, Member[]>()
      for (const slot of slots) {
        if (
          slot.storage.module !== module.module ||
          slot.storage.file !== module.file ||
          slot.storage.name !== slot.name ||
          byName.has(slot.name)
        )
          unavailable()
        byName.set(slot.name, slot)
        if (slot.storage.binding !== null) {
          const symbol = symbols.get(module.file)?.get(slot.storage.binding)
          if (!symbol || symbol.name !== slot.name) unavailable()
          const group = byBinding.get(symbol.id) ?? []
          group.push(slot)
          byBinding.set(symbol.id, group)
        }
        if (slot.value.kind === 'module') {
          const target = modules.get(slot.value.module) ?? unavailable()
          if (target.source === 'project' && target.kind !== 'namespace' && target.file !== null) {
            const group = byModuleFile.get(target.file) ?? []
            group.push(slot)
            byModuleFile.set(target.file, group)
          }
        }
      }
      const index = { byName, byBinding, byModuleFile }
      memberCache.set(module.module, index)
      return index
    }
    const moduleForFile = (file: string) => {
      const group = byFile.get(file)
      if (!group) return undefined
      if (group.length !== 1) unavailable()
      return group[0]!
    }
    return { files, symbols, modules, members, moduleForFile, lookup }
  }
  const current = prepare(input.current),
    references = input.references.map(prepare)
  const fileRoles = new Map<string, string>()
  const logicalFile = (owner: number, file: string) => {
    const key = JSON.stringify([owner, file])
    const cached = fileRoles.get(key)
    if (cached) return cached
    const path = StudioPortablePathSchema.parse(fileRole(owner, file) ?? unavailable())
    if (!current.symbols.has(path)) unavailable()
    fileRoles.set(key, path)
    return path
  }
  const cache = new Map<string, StudioPythonMemberRoleTarget>()
  return (raw) => {
    spend()
    const request = requestSchema.parse(
      copyStudioProjectJson(raw, { nodes: 128, textChars: 16 * 1024, depth: 4 }),
    )
    const key = JSON.stringify(request)
    const cached = cache.get(key)
    if (cached) return { module: cached.module, path: [...cached.path] }
    const proposals = new Map<string, StudioPythonMemberRoleTarget>()
    for (const [owner, reference] of references.entries()) {
      spend()
      const modelRoot = reference.moduleForFile(request.file)
      if (!modelRoot) continue
      let modelModule: Module = modelRoot
      // Legitimately absent declarations in an initial model do not create a
      // nominal candidate. A complete path in at least one model is required.
      const witness = reference.lookup({ module: modelModule.module, path: request.path })
      if (witness.status !== 'candidate') continue
      const root = current.moduleForFile(logicalFile(owner, request.file)) ?? unavailable()
      let childModule = root
      const path: string[] = []
      for (const [position, name] of request.path.entries()) {
        spend()
        if (logicalFile(owner, modelModule.file ?? unavailable()) !== childModule.file)
          unavailable()
        const slot: Member = reference.members(modelModule).byName.get(name) ?? unavailable()
        const child = current.members(childModule)
        let selected: Member | undefined
        if (position < request.path.length - 1) {
          if (slot.value.kind !== 'module') unavailable()
          const nextModel: Module = reference.modules.get(slot.value.module) ?? unavailable()
          if (
            nextModel.source !== 'project' ||
            nextModel.kind === 'namespace' ||
            nextModel.file === null
          )
            unavailable()
          const expected = logicalFile(owner, nextModel.file)
          const matches = child.byModuleFile.get(expected)
          if (matches?.length !== 1) unavailable()
          selected = matches[0]!
          if (selected.value.kind !== 'module') unavailable()
          childModule = current.modules.get(selected.value.module) ?? unavailable()
          modelModule = nextModel
        } else {
          if (slot.value.kind === 'module' || slot.storage.binding === null) unavailable()
          const symbol =
            reference.symbols.get(modelModule.file!)?.get(slot.storage.binding) ?? unavailable()
          const kind = symbol.kinds.includes('function')
            ? 'function'
            : symbol.kinds.includes('class')
              ? 'class'
              : symbol.kinds.includes('import')
                ? 'import'
                : symbol.kinds.includes('variable')
                  ? 'variable'
                  : undefined
          if (!kind) unavailable()
          const target = declarationRole(owner, {
            file: modelModule.file!,
            name: symbol.name,
            binding: symbol.id,
            kind,
          })
          if (target.status !== 'mapped' || target.file !== childModule.file) unavailable()
          const actual = current.symbols.get(target.file)?.get(target.binding)
          if (!actual || actual.name !== target.name || !actual.kinds.includes(kind)) unavailable()
          const matches = child.byBinding.get(target.binding)
          if (matches?.length !== 1 || matches[0]!.value.kind === 'module') unavailable()
          selected = matches[0]!
        }
        path.push(selected.name)
      }
      const target = { module: root.module, path }
      proposals.set(JSON.stringify(target), target)
    }
    if (proposals.size !== 1) unavailable()
    const target = [...proposals.values()][0]!
    cache.set(key, target)
    return { module: target.module, path: [...target.path] }
  }
}
