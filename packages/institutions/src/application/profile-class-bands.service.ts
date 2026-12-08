import {
  ProfileClassBandsRequestSchema,
  type ProfileClassBandsResponse,
} from '@sistemazero/core/institutions'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { InstitutionValidationError } from '../domain/institution'
import type { ProfileClassBandsReader } from '../domain/school-age-bands'

/**
 * Trilhas por faixa (T3): a turma vigente e o piso de cada perfil, em lote, para o members compor a
 * faixa efetiva (`effectiveAgeBand` do core). Responde na ordem pedida, sem repetir; o perfil sem
 * turma volta com `activeClass: null` e `lastEndedClassBand: null` (o members não distingue perfil
 * desconhecido de perfil fora da escola). Nada de nome, turma por nome ou escola por nome: só ids e a
 * faixa.
 */
export class ProfileClassBandsService {
  constructor(
    private readonly reader: ProfileClassBandsReader,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async execute(input: unknown): Promise<ProfileClassBandsResponse> {
    const parsed = ProfileClassBandsRequestSchema.safeParse(input)
    if (!parsed.success)
      throw new InstitutionValidationError('Consulta de faixas das turmas inválida')
    const ids = [...new Set(parsed.data.profileIds)]
    const today = saoPauloDayKey(this.clock())
    const [active, ended] = await Promise.all([
      this.reader.activeClasses(ids, today),
      this.reader.lastEndedClassBands(ids, today),
    ])
    const activeBy = new Map(active.map((row) => [row.profileId, row]))
    const endedBy = new Map(ended.map((row) => [row.profileId, row.ageBand]))
    return {
      bands: ids.map((profileId) => {
        const row = activeBy.get(profileId)
        return {
          profileId,
          activeClass: row
            ? {
                institutionId: row.institutionId,
                classId: row.classId,
                ageBand: row.ageBand,
                endsOn: row.endsOn,
              }
            : null,
          lastEndedClassBand: endedBy.get(profileId) ?? null,
        }
      }),
    }
  }
}
