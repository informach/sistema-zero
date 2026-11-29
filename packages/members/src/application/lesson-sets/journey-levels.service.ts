import {
  AREA_JOURNEY_LEVELS,
  type AreaJourneyLevel,
  type JourneyLevelsResponse,
  parseJourneyLevelsRequest,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import { LessonEvidenceInvalidError } from '../../domain/lesson-sets/lesson-set'
import type { JourneyLevelsReader } from '../../domain/ports/lesson-evidence-reader.port'

/** O 400 da régua dos perfis (1 a 60 uuids sem repetir). */
export const JOURNEY_LEVELS_INVALID_MESSAGE = 'Peça de 1 a 60 perfis.'

function isAreaLevel(value: string): value is AreaJourneyLevel {
  return (AREA_JOURNEY_LEVELS as readonly string[]).includes(value)
}

/**
 * `POST /members/internal/journey-levels` (Famílias e Escolas, lote 19; contrato
 * `docs/familias-e-escolas/contratos/lote-19-area.md`, 6.1): o posto GANHO e guardado de cada
 * perfil, para a ficha do profissional. Só leitura pela PK de `kids_journey_earned`: nada é
 * calculado nem gravado. Perfil sem linha → `level: null`. Volta na ordem pedida. O log leva só a
 * contagem (nunca os ids).
 */
export class JourneyLevelsService {
  constructor(
    private readonly reader: JourneyLevelsReader,
    private readonly logger: Logger,
  ) {}

  async read(input: unknown): Promise<JourneyLevelsResponse> {
    const request = parseJourneyLevelsRequest(input)
    if (!request) throw new LessonEvidenceInvalidError(JOURNEY_LEVELS_INVALID_MESSAGE)
    const rows = await this.reader.levels(request.profileIds)
    const byProfile = new Map<string, AreaJourneyLevel>()
    for (const row of rows)
      if (isAreaLevel(row.level)) byProfile.set(row.profileId.toLowerCase(), row.level)
    this.logger.info('members.journey_levels.read', { profiles: request.profileIds.length })
    return {
      levels: request.profileIds.map((profileId) => ({
        profileId,
        level: byProfile.get(profileId) ?? null,
      })),
    }
  }
}
