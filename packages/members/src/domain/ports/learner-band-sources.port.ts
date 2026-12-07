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
  /** `signal`: quem chama encurta o prazo (o `/gamification/me` tem a janela da sessão). */
  read(profileIds: readonly string[], signal?: AbortSignal): Promise<ProfileAgeBandsResponse | null>
}

export interface ProfileClassBandSource {
  read(
    profileIds: readonly string[],
    signal?: AbortSignal,
  ): Promise<ProfileClassBandsResponse | null>
}

/**
 * O ambiente sem a borda configurada: não há como saber a turma. É uma fonte INDISPONÍVEL (vale o
 * retrato guardado), nunca "sem escola": inventar que ninguém tem turma faria a faixa da escola
 * sumir em silêncio e voltar depois, descendo.
 */
export const UNAVAILABLE_CLASS_BAND_SOURCE: ProfileClassBandSource = {
  read: async () => null,
}
