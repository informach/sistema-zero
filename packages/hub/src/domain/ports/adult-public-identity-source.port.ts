/**
 * Apelido público ATUAL do adulto (proposta Família): o Auth é a fonte única. `nickname = null`
 * = sem apelido; com `moderated` a equipe tirou o apelido e nada antigo pode reaparecer. Conta
 * inexistente ou inativa não volta no mapa.
 */
export type AdultPublicIdentity = Readonly<{ nickname: string | null; moderated: boolean }>

export interface AdultPublicIdentitySource {
  /** Lança quando o Auth não responde: quem chama decide fechar (nunca mostrar o primeiro nome). */
  read(userIds: readonly string[]): Promise<ReadonlyMap<string, AdultPublicIdentity>>
}
