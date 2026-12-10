import { ProjectSymbolResolutionError } from '../learning/project-symbol-resolution'
import type { prepareStudioPythonNamespace } from './python-namespace'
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
export function prepareStudioPythonMemberRoles(_input: {
  current: StudioPythonMemberProject
  references: readonly StudioPythonMemberProject[]
  fileRole(owner: number, file: string): string | undefined
  declarationRole(
    owner: number,
    request: StudioPythonRoleRequest & { binding: string },
  ): StudioPythonRoleTarget
}): (request: StudioPythonMemberRoleRequest) => StudioPythonMemberRoleTarget {
  return () => {
    throw new ProjectSymbolResolutionError()
  }
}
