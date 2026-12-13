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
import type { prepareStudioPythonObjectAnalysis } from './python-object-methods'
import { STUDIO_PYTHON_STRUCTURE_LIMITS as limits } from './python-structure-limits'
import {
  StudioPythonAccessIdentityRequiredError,
  type StudioPythonRoleFile,
  type StudioPythonRoleRequest,
} from './python-symbol-roles'

/** Host-only static member identities, NOT observations, grades or grants. Source,
 * SDK and callbacks must have live verified leases. A supplied object analysis
 * identifies declared SDK methods/scoped module paths, never live instances.
 * No getter, learner source or additional import executes.
 */
export function prepareStudioPythonAccessIdentities(input: {
  files: readonly StudioPythonRoleFile[]
  namespace?: ReturnType<typeof prepareStudioPythonNamespace>
  objectAnalysis?: Pick<
    ReturnType<typeof prepareStudioPythonObjectAnalysis>,
    'access' | 'namespaceAccess' | 'context'
  >
  fileRole(path: string): string | undefined
  declarationRole(request: StudioPythonRoleRequest & { binding: string }): {
    file: string
    binding: string
  }
}) {
  function unavailable(): never {
    throw new ProjectSymbolResolutionError()
  }
  let remaining = limits.nodes * 8
  const spend = () => {
    if (--remaining < 0) throw new ProjectStructureAnalysisLimitError()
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
        symbols: new Map(file.bindings.symbols.map((symbol) => [symbol.id, symbol])),
        accesses: new Map(
          (file.bindings.accesses?.items ?? []).map((access) => [access.id, access]),
        ),
      },
    ]),
  )
  if (fileIndex.size !== files.length) unavailable()
  const namespace = input.namespace,
    fileRole = input.fileRole,
    declarationRole = input.declarationRole
  const methodAccess = input.objectAnalysis?.access,
    scopedAccess = input.objectAnalysis?.namespaceAccess
  if (input.objectAnalysis) {
    if (!namespace) throw new StudioPythonAccessIdentityRequiredError()
    const expected = namespace.lookup({ module: '__main__', path: ['__name__'] }).context
    const actual = input.objectAnalysis.context()
    if (
      expected.revision !== actual.revision ||
      expected.runtimeManifestSha256 !== actual.runtimeManifestSha256
    )
      unavailable()
  }
  const modules = namespace?.modules() ?? []
  if (modules.length > STUDIO_PYTHON_NAMESPACE_MODULES_MAX)
    throw new ProjectStructureAnalysisLimitError()
  const moduleIndex = new Map(modules.map((module) => [module.module, module]))
  const byFile = new Map<string, string | undefined>()
  for (const module of modules)
    if (module.source === 'project' && module.file !== null)
      byFile.set(module.file, byFile.has(module.file) ? undefined : module.module)
  const cache = new Map<string, string | undefined>()
  const logicalFile = (path: string) =>
    StudioPortablePathSchema.parse(fileRole(path) ?? unavailable())
  return (path: string, id: string): string | undefined => {
    spend()
    if (!namespace) throw new StudioPythonAccessIdentityRequiredError()
    const key = JSON.stringify([path, id])
    if (cache.has(key)) return cache.get(key)
    const source = fileIndex.get(path) ?? unavailable()
    const access = source.accesses.get(id) ?? unavailable()
    const root = source.symbols.get(access.binding) ?? unavailable()
    if (methodAccess) {
      const method = methodAccess(path, id)
      if (method.status === 'candidate') {
        const result = JSON.stringify([
          access.mode,
          'sdk-method',
          method.owner.module,
          method.owner.name,
          method.method,
        ])
        cache.set(key, result)
        return result
      }
    }
    if (!scopedAccess && root.scope !== 's0') {
      cache.set(key, undefined)
      return undefined
    }
    let lookup: ReturnType<typeof namespace.lookup>
    if (scopedAccess) {
      const projected = scopedAccess(path, id)
      if (!projected) {
        cache.set(key, undefined)
        return undefined
      }
      lookup = projected
    } else {
      const module = byFile.get(path) ?? unavailable()
      try {
        lookup = namespace.lookup({ module, path: [root.name, ...access.path] })
      } catch (error) {
        if (!(error instanceof ProjectSymbolResolutionError)) throw error
        cache.set(key, undefined)
        return undefined
      }
    }
    if (lookup.status !== 'candidate') {
      cache.set(key, undefined)
      return undefined
    }
    let identity: unknown[] | undefined
    if (lookup.value.kind === 'external') {
      identity = ['sdk-value', lookup.value.module, lookup.value.name]
    } else if (lookup.value.kind === 'module') {
      const target = moduleIndex.get(lookup.value.module) ?? unavailable()
      if (target.source === 'sdk') identity = ['sdk-module', target.module]
      else if (target.source === 'project' && target.file !== null)
        identity = ['project-module', logicalFile(target.file)]
    } else if (lookup.storage.file !== null && lookup.storage.binding !== null) {
      const symbol = fileIndex.get(lookup.storage.file)?.symbols.get(lookup.storage.binding)
      if (symbol?.scope !== 's0' || symbol.name !== lookup.storage.name) unavailable()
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
      const target = declarationRole({
        file: lookup.storage.file,
        name: symbol.name,
        kind,
        binding: symbol.id,
      })
      const file = StudioPortablePathSchema.parse(target.file)
      if (
        file !== logicalFile(lookup.storage.file) ||
        !/^b(?:0|[1-9]\d{0,4})$/.test(target.binding)
      )
        unavailable()
      identity = ['project-storage', file, target.binding]
    }
    const result = identity ? JSON.stringify([access.mode, ...identity]) : undefined
    cache.set(key, result)
    return result
  }
}
