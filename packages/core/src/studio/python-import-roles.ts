import { z } from 'zod'
import { ProjectStructureAnalysisLimitError } from '../learning/project-analysis-limit'
import { ProjectSymbolResolutionError } from '../learning/project-symbol-resolution'
import { StudioPortablePathSchema } from './project-environment'
import { copyStudioProjectJson } from './project-json'
import { StudioPythonBindingsSchema } from './python-bindings'
import { STUDIO_PYTHON_INSPECTION_LIMITS } from './python-inspection'
import type {
  prepareStudioPythonNamespace,
  StudioPythonNamespaceImport,
  StudioPythonNamespaceValue,
} from './python-namespace'
import type { prepareStudioPythonObjectAnalysis } from './python-object-methods'
import { STUDIO_PYTHON_STRUCTURE_LIMITS as limits } from './python-structure-limits'
import {
  StudioPythonImportIdentityRequiredError,
  type StudioPythonRoleFile,
  type StudioPythonRoleRequest,
} from './python-symbol-roles'

/** Private import-origin identities. Namespace and callbacks must be host-owned,
 * backed by live source/SDK leases. No program executes and no grade/grant is
 * produced. A declaration origin is distinct from the storage later observed.
 */
export function prepareStudioPythonImportIdentities(input: {
  files: readonly StudioPythonRoleFile[]
  namespace?: ReturnType<typeof prepareStudioPythonNamespace>
  objectAnalysis?: Pick<ReturnType<typeof prepareStudioPythonObjectAnalysis>, 'binding' | 'context'>
  fileRole(path: string): string | undefined
  declarationRole(request: StudioPythonRoleRequest & { binding: string }): {
    file: string
    binding: string
  }
}) {
  let remaining = limits.nodes * 8
  const spend = () => {
    if (--remaining < 0) throw new ProjectStructureAnalysisLimitError()
  }
  function unavailable(): never {
    throw new ProjectSymbolResolutionError()
  }
  const files = z
    .array(z.strictObject({ path: StudioPortablePathSchema, bindings: StudioPythonBindingsSchema }))
    .max(STUDIO_PYTHON_INSPECTION_LIMITS.files)
    .parse(
      copyStudioProjectJson(input.files, {
        nodes: limits.nodes * 8,
        textChars: STUDIO_PYTHON_INSPECTION_LIMITS.reportBytes,
        depth: limits.bindingDepth + 16,
      }),
    )
  const fileIndex = new Map(
    files.map((file) => [
      file.path,
      {
        file,
        symbols: new Map(file.bindings.symbols.map((symbol) => [symbol.id, symbol])),
        scopes: new Map(file.bindings.scopes.map((scope) => [scope.id, scope])),
      },
    ]),
  )
  if (fileIndex.size !== files.length) unavailable()
  const namespace = input.namespace
  const methodBinding = input.objectAnalysis?.binding
  if (input.objectAnalysis) {
    if (!namespace) throw new StudioPythonImportIdentityRequiredError()
    const expected = namespace.lookup({ module: '__main__', path: ['__name__'] }).context
    const actual = input.objectAnalysis.context()
    if (
      expected.revision !== actual.revision ||
      expected.runtimeManifestSha256 !== actual.runtimeManifestSha256
    )
      unavailable()
  }
  const fileRole = input.fileRole,
    declarationRole = input.declarationRole
  let indexed: Map<string, StudioPythonNamespaceImport[]> | undefined
  const resolved = new Map<string, string[]>()
  const moduleIndex = namespace
    ? new Map(namespace.modules().map((module) => [module.module, module]))
    : undefined
  const logicalFile = (path: string) =>
    StudioPortablePathSchema.parse(fileRole(path) ?? unavailable())
  const identity = (value: StudioPythonNamespaceValue): string => {
    spend()
    if (!moduleIndex) throw new StudioPythonImportIdentityRequiredError()
    if (value.kind === 'external') return JSON.stringify(['sdk-value', value.module, value.name])
    if (value.kind === 'module') {
      const module = moduleIndex.get(value.module) ?? unavailable()
      if (module.source === 'sdk') return JSON.stringify(['sdk-module', module.module])
      if (module.source === 'project' && module.file !== null)
        return JSON.stringify(['project-module', logicalFile(module.file)])
      const children = new Set<string>()
      for (const candidate of moduleIndex.values()) {
        spend()
        if (
          candidate.source === 'project' &&
          candidate.file !== null &&
          candidate.module.startsWith(`${module.module}.`)
        )
          children.add(logicalFile(candidate.file))
      }
      if (!children.size) unavailable()
      return JSON.stringify(['project-namespace', [...children].sort()])
    }
    if (value.kind !== 'declaration') unavailable()
    const owner = moduleIndex.get(value.module)
    const symbol = fileIndex.get(value.file)?.symbols.get(value.binding)
    if (
      owner?.source !== 'project' ||
      owner.file !== value.file ||
      !symbol ||
      symbol.name !== value.name ||
      symbol.scope !== 's0'
    )
      unavailable()
    const kind = symbol.kinds.includes('function')
      ? 'function'
      : symbol.kinds.includes('class')
        ? 'class'
        : symbol.kinds.includes('variable')
          ? 'variable'
          : undefined
    if (!kind) unavailable()
    const mapped = declarationRole({
      file: value.file,
      name: value.name,
      binding: value.binding,
      kind,
    })
    const file = StudioPortablePathSchema.parse(mapped.file)
    if (!/^b(?:0|[1-9]\d{0,4})$/.test(mapped.binding)) unavailable()
    return JSON.stringify(['project-value', file, mapped.binding])
  }
  return (path: string, binding: string): string[] => {
    spend()
    if (!namespace || !moduleIndex) throw new StudioPythonImportIdentityRequiredError()
    path = StudioPortablePathSchema.parse(path)
    const key = JSON.stringify([path, binding])
    const cached = resolved.get(key)
    if (cached) return [...cached]
    if (!indexed) {
      indexed = new Map()
      for (const edge of namespace.importGraph()) {
        spend()
        if (!edge.binding) continue
        const source = fileIndex.get(edge.from.file)
        const record = source?.file.bindings.imports[edge.index]
        const owner = moduleIndex.get(edge.from.module)
        const loaded = moduleIndex.get(edge.loaded.module)
        if (
          !record ||
          record.kind === 'star' ||
          (record.scope === 's0'
            ? edge.deferred === true
            : edge.deferred !== true || source?.scopes.get(record.scope)?.kind !== 'function') ||
          record.kind !== edge.kind ||
          record.binding !== edge.binding ||
          owner?.source !== 'project' ||
          owner.file !== edge.from.file ||
          !loaded ||
          loaded.file !== edge.loaded.file ||
          loaded.source !== edge.loaded.source
        )
          unavailable()
        const id = JSON.stringify([edge.from.file, edge.binding])
        const group = indexed.get(id) ?? []
        group.push(edge)
        indexed.set(id, group)
      }
    }
    const records = indexed.get(key)
    if (!records?.length) unavailable()
    const result = records.map((record) => {
      if (record.value?.kind === 'unknown' && methodBinding) {
        const method = methodBinding(path, binding)
        if (method.status !== 'candidate') unavailable()
        return JSON.stringify(['sdk-method', method.owner.module, method.owner.name, method.method])
      }
      return identity(record.value ?? unavailable())
    })
    resolved.set(key, result)
    return [...result]
  }
}
