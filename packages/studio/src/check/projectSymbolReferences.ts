import { PROGRAMMING_REFERENCE_FIELDS } from '../ir/programmingReferenceContract'
import { CANVAS3D_SEMANTIC_REFERENCE_FIELDS } from '../three/canvas3dContract'
import { GAME3D_SEMANTIC_REFERENCE_FIELDS } from '../three/game3dContract'

export type ProjectSymbolKind = 'variable' | 'function' | 'class'

/** The IR validator owns these contracts. DOM/resource IDs and properties are literals here. */
export function projectSymbolReferenceFields(
  node: Readonly<Record<string, unknown>>,
): ReadonlyMap<string, ProjectSymbolKind> {
  const fields = new Map<string, ProjectSymbolKind>()
  const type = typeof node.type === 'string' ? node.type : ''
  for (const reference of PROGRAMMING_REFERENCE_FIELDS[type] ?? []) {
    if (reference.when && node[reference.when.field] !== reference.when.equals) continue
    const namespace = reference.unlessPresent && node[reference.unlessPresent]
    if (typeof namespace === 'string' && namespace.trim()) continue
    fields.set(reference.field, reference.kind === 'list' ? 'variable' : reference.kind)
  }
  for (const reference of GAME3D_SEMANTIC_REFERENCE_FIELDS[type] ?? [])
    fields.set(reference.field, 'variable')
  for (const reference of CANVAS3D_SEMANTIC_REFERENCE_FIELDS[type] ?? []) {
    if (
      ['canvas', 'physics-body-id', 'physics-character-id', 'physics-resource-id'].includes(
        reference.kind,
      )
    )
      continue
    fields.set(reference.field, reference.kind === 'function' ? 'function' : 'variable')
  }
  if (node.type === 'var' && !('value' in node)) fields.set('name', 'variable')
  return fields
}
