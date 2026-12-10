import { KidsJourneyUnavailableError } from '../../domain/kids-journey/kids-journey.errors'
import type { KidsProfileRegistry } from '../gamification/get-gamification.service'

/**
 * Lote FC1 (07/12/2026): o acesso aos cursos Kids não depende mais da política da Jornada
 * publicada (o `courseCurriculum` saiu). Continua conferido que o perfil foi admitido NESTA conta:
 * o registro do members (a linha da admissão, `KidsProfileRegistry`). Perfil não admitido ou de
 * outra conta não é aceito.
 */
export async function kidsProfileOfAccount(
  registry: KidsProfileRegistry,
  profileId: string,
  accountId: string | null,
): Promise<boolean> {
  if (accountId === null) return false
  const owner = (await registry.owners([profileId])).find((row) => row.userId === profileId)
  return owner?.accountId === accountId
}

/** A mesma conferência, com a recusa de sempre: `KIDS_JOURNEY_UNAVAILABLE` (503). */
export async function assertKidsProfileOfAccount(
  registry: KidsProfileRegistry,
  profileId: string,
  accountId: string | null,
): Promise<void> {
  if (!(await kidsProfileOfAccount(registry, profileId, accountId)))
    throw new KidsJourneyUnavailableError()
}
