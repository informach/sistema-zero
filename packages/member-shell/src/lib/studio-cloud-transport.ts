import { STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION } from '@sistemazero/core/studio'
import { type CreationSource, creationsCloudFor } from './canonical-creations-cloud'
import type { createCreationsCloud } from './creations-cloud'

/**
 * A capacidade de leitura pertence ao editor, não ao formato de um projeto específico. Virada, lote
 * V6: a fonte que a página recebeu do servidor escolhe o fio (`creationsCloudFor`).
 */
export function createStudioCloudTransport(
  options: Omit<
    Parameters<typeof createCreationsCloud>[0],
    | 'tool'
    | 'maxFormatVersion'
    | 'studioSealedReader'
    | 'studioSealedWriter'
    | 'wires'
    | 'migrating'
    | 'onCreationSource'
  > & { source?: CreationSource },
) {
  const { source, ...rest } = options
  return creationsCloudFor(source, {
    ...rest,
    tool: 'studio',
    maxFormatVersion: STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION,
    studioSealedReader: true,
    studioSealedWriter: true,
  })
}
