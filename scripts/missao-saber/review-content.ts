import { createHash } from 'node:crypto'
import { canonicalActivityManifestValue } from '../../packages/core/src/activity-manifests/conversion'
import type { PortableActivityContent } from '../../packages/core/src/activity-manifests/schemas'

/**
 * A classificação não pode validar a si mesma. O hash cobre o conteúdo pedagógico, as variantes,
 * as soluções privadas e a faixa examinada, excluindo apenas os metadados que esta revisão acrescenta.
 * O valor esperado fica congelado no catálogo de curadoria, e não é atualizado pelo gerador.
 */
export function pedagogicalReviewContentHash(content: PortableActivityContent): string {
  const { curricularReferences: _references, record, ...rest } = content
  const { pedagogicalClassifications: _classifications, ...originalRecord } = record ?? {}
  return createHash('sha256')
    .update(
      canonicalActivityManifestValue({ ...rest, ...(record ? { record: originalRecord } : {}) }),
    )
    .digest('hex')
}
