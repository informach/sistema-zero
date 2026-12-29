import {
  ProfileAgeBandsRequestSchema,
  type ProfileAgeBandsResponse,
  profileAgeBandFact,
} from '@sistemazero/core/age-bands'
import { ValidationError } from '@sistemazero/core/errors'
import { saoPauloDayKey } from '@sistemazero/core/time'
import type { ProfileRepository } from '../../domain/ports/profile-repository.port'

/**
 * Faixa etária pela data de nascimento, em lote, para o members (trilhas por faixa). O Auth é dono
 * da data e não a entrega: devolve só a faixa (nem o dia da próxima mudança, que revelaria a data).
 * `listActiveByIds` só traz perfis ativos, com admissão pronta e conta dona: o arquivado, o
 * inexistente, o de admissão pendente e o provisório da escola voltam `band: null`, igual ao perfil
 * sem data, para o members não distinguir existência de perfil por esta rota. Na escola, vale a faixa
 * da turma (institutions).
 */
export class ReadProfileAgeBandsService {
  constructor(
    private readonly profiles: Pick<ProfileRepository, 'listActiveByIds'>,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(input: unknown): Promise<ProfileAgeBandsResponse> {
    const parsed = ProfileAgeBandsRequestSchema.safeParse(input)
    if (!parsed.success) throw new ValidationError('Consulta de faixas etárias inválida')
    const ids = [...new Set(parsed.data.profileIds)]
    const today = saoPauloDayKey(this.now())
    const found = new Map(
      (await this.profiles.listActiveByIds(ids)).map((profile) => [profile.id, profile.birthDate]),
    )
    return {
      today,
      bands: ids.map((profileId) =>
        profileAgeBandFact(profileId, found.get(profileId) ?? null, today),
      ),
    }
  }
}
