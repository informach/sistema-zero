/**
 * Pessoas de outra família (Etapa 5.3b). O serviço de salas não sabe nomes nem guarda: pergunta.
 * - `publicNicknames`: o apelido público de cada perfil (`null` = sem apelido). Nunca nome real,
 *   escola ou localização.
 * - `isGuardian`: a conta (a da sessão adulta própria de quem decide) é responsável vigente da
 *   criança agora.
 *
 * Indisponível ou resposta fora do contrato LANÇA `PlayPeopleUnavailable`: nunca vira "sem apelido"
 * nem "não é responsável" (e nunca libera).
 */
export interface PlayPeople {
  publicNicknames(profileIds: readonly string[]): Promise<ReadonlyMap<string, string | null>>
  isGuardian(input: { accountId: string; profileId: string }): Promise<boolean>
}

export class PlayPeopleUnavailable extends Error {
  constructor(readonly detail: string) {
    super(`Pessoas do Multiplayer indisponíveis: ${detail}`)
    this.name = 'PlayPeopleUnavailable'
  }
}
