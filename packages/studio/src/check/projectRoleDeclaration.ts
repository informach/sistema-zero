import type { JavaScriptRootBinding } from './javaScriptBindingConcepts'
import type { ProjectSymbolKind } from './projectSymbolReferences'
export interface ProjectRoleDeclaration {
  scope: 'project'
  kind: ProjectSymbolKind
  type: string
  name: string
  id: string | null
  field: string
  node: Record<string, unknown>
  project: unknown
  native?: JavaScriptRootBinding
}
export const projectRoleKinds = (
  declaration: ProjectRoleDeclaration,
): readonly ProjectSymbolKind[] => declaration.native?.kinds ?? [declaration.kind]

export interface ProjectRoleAlias {
  /** Author provenance only; selecting a candidate never proves correctness. */
  origin?: string
  declaration: ProjectRoleDeclaration
  /** Exact declaration in this author snapshot, retained after role coalescing. */
  definition: ProjectRoleDeclaration
  name: string
  project: unknown
  native?: JavaScriptRootBinding
}
