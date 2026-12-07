import type { ProfileAgeBandsResponse } from '@sistemazero/core/age-bands'
import type { ProfileClassBandsResponse } from '@sistemazero/core/institutions'

/**
 * Trilhas por faixa (T4): as duas fontes da faixa efetiva de cada criança.
 *
 * - O Auth guarda a data de nascimento e responde só a faixa pela idade (S2S direto).
 * - O serviço das escolas responde a turma vigente e a faixa da última turma terminada (pela borda,
 *   HMAC do consumidor `members`).
 *
 * As duas respondem na ordem pedida, com um item por perfil. `null` = indisponível (rede, prazo,
 * status ou resposta torta): quem chama mantém o último retrato guardado e nunca inventa faixa.
 */
export interface ProfileAgeBandSource {
  read(profileIds: readonly string[]): Promise<ProfileAgeBandsResponse | null>
}

export interface ProfileClassBandSource {
  read(profileIds: readonly string[]): Promise<ProfileClassBandsResponse | null>
}
