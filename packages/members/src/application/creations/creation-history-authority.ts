import {
  type HistoryIdentityInspectionRequest,
  HistoryIdentityInspectionRequestSchema,
} from '@sistemazero/core/learning-identity'
import { captureHistoryIdentitySource } from '../../domain/conversations/history-identity-source'
import { CreationHistoryUnavailableError } from '../../domain/creations/creation-history'
import type { CreationHistoryAuthorityInput } from '../../domain/ports/creation-history-repository.port'
import type { HistoryIdentitySource } from '../../domain/ports/history-identity-source.port'

export type CreationHistoryActor = HistoryIdentityInspectionRequest['actor']

/**
 * A autoridade administrativa do histórico das criações: a inspeção do Auth (o operador atual e os
 * fatos dos ids pedidos), capturada antes da rede e válida por 2 segundos desde `startedAt`.
 * Extraída do `CreationHistoryAdminService` (sem mudança) para o serviço do corte do lote V4.
 */
export async function inspectCreationHistoryAuthority(
  deps: { source: HistoryIdentitySource; clock: () => Date },
  actor: CreationHistoryActor,
  ids: readonly string[],
  startedAt?: number,
): Promise<{ authority: CreationHistoryAuthorityInput; assertCurrent: () => void }> {
  const started = startedAt ?? deps.clock().getTime(),
    request = HistoryIdentityInspectionRequestSchema.parse({ actor, ids })
  let highWater = started
  const clock = () => {
    const at = deps.clock(),
      now = at.getTime()
    if (
      !Number.isFinite(started) ||
      !Number.isFinite(now) ||
      now < highWater ||
      now >= started + 2000
    )
      throw new CreationHistoryUnavailableError()
    highWater = now
    return at
  }
  clock()
  try {
    const inspection = await deps.source.inspect(request),
      current = captureHistoryIdentitySource(inspection, request, clock)
    const assertCurrent = () => {
      try {
        current.assertCurrent()
        clock()
      } catch {
        throw new CreationHistoryUnavailableError()
      }
    }
    assertCurrent()
    return {
      authority: { inspection: current.inspection, expectedRequest: request, startedAt: started },
      assertCurrent,
    }
  } catch {
    throw new CreationHistoryUnavailableError()
  }
}
