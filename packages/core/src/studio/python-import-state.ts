import { ProjectStructureAnalysisLimitError } from '../learning/project-analysis-limit'
import { ProjectSymbolResolutionError } from '../learning/project-symbol-resolution'
import type { StudioPythonNamespaceValue } from './python-namespace'
import { STUDIO_PYTHON_STRUCTURE_LIMITS as limits } from './python-structure-limits'

/** Shared refusal policy for original-SDK import machinery. Identity must come
 * from the host's namespace projection, never an import's source spelling.
 * This guard is not proof of an unchanged runtime namespace or a grading grant.
 */
export function assertStudioPythonImportStateAccess(
  value: StudioPythonNamespaceValue,
  path: readonly string[],
  write: boolean,
  isSdkModule: (module: string) => boolean,
) {
  if (path.length > limits.bindingDepth) throw new ProjectStructureAnalysisLimitError()
  let name: string, member: string | undefined
  if (value.kind === 'module') {
    if (path.some((part) => ['__path__', '__package__', '__spec__', '__loader__'].includes(part)))
      throw new ProjectSymbolResolutionError()
    if (!isSdkModule(value.module)) return
    name = value.module
    member = path[0]
  } else if (value.kind === 'external') {
    name = value.module
    member = value.name
  } else return
  if (
    name.split('.')[0] === 'importlib' ||
    (name === 'sys' &&
      member !== undefined &&
      ['path', 'modules', 'meta_path', 'path_hooks', 'path_importer_cache'].includes(member)) ||
    (name === 'builtins' &&
      (write ||
        (member !== undefined &&
          [
            '__import__',
            'exec',
            'eval',
            'globals',
            'locals',
            'vars',
            'setattr',
            'delattr',
            'compile',
          ].includes(member))))
  )
    throw new ProjectSymbolResolutionError()
}
