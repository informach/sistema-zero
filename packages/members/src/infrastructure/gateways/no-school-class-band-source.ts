import type { ProfileClassBandSource } from '../../domain/ports/learner-band-sources.port'

/**
 * O ambiente sem o serviço das escolas ligado (sem `GATEWAY_URL`/`MEMBERS_HMAC_SECRET`, como no
 * desenvolvimento local): nenhuma turma existe, então nenhum perfil tem turma vigente nem piso. É
 * uma resposta, não uma falha: a faixa segue a idade. Com a borda configurada, vale a fonte de verdade
 * (`profile-class-bands-http.gateway.ts`), e a falha dela mantém o retrato guardado.
 */
export function createNoSchoolClassBandSource(): ProfileClassBandSource {
  return {
    async read(profileIds) {
      return {
        bands: [...new Set(profileIds.map((id) => id.toLowerCase()))].map((profileId) => ({
          profileId,
          activeClass: null,
          lastEndedClassBand: null,
        })),
      }
    },
  }
}
