import { AccessUnavailableError } from '../domain/hub-errors'
import {
  AdultNicknameRequiredError,
  NEUTRAL_AUTHOR_LABEL,
  TEAM_AUTHOR_LABEL,
} from '../domain/identity/adult-author-name'
import type {
  AdultPublicIdentity,
  AdultPublicIdentitySource,
} from '../domain/ports/adult-public-identity-source.port'
import type { Actor } from './access/access-resolution.service'

/** Sessão adulta própria: nem perfil (a criança, inclusive o perfil-padrão legado) nem Kids. */
export function isAdultAccountActor(actor: Actor): boolean {
  return !actor.kidsContext && actor.userId === actor.accountId
}

/**
 * O nome público do adulto vem do apelido do Auth (proposta Família), nunca do nome da conta.
 * Sem apelido o adulto não publica; a equipe sem apelido assina como "Equipe Sistema Zero".
 */
export class AdultAuthorNames {
  constructor(private readonly source?: AdultPublicIdentitySource) {}

  /** O nome a gravar no snapshot da publicação. O perfil infantil segue o nome do cabeçalho. */
  async forPublication(actor: Actor): Promise<string> {
    if (!isAdultAccountActor(actor)) return actor.displayName
    if (!this.source) throw new AccessUnavailableError()
    let identity: AdultPublicIdentity | undefined
    try {
      identity = (await this.source.read([actor.userId])).get(actor.userId)
    } catch {
      throw new AccessUnavailableError()
    }
    if (identity?.nickname) return identity.nickname
    if (actor.privileged) return TEAM_AUTHOR_LABEL
    throw new AdultNicknameRequiredError()
  }

  /**
   * Os apelidos atuais de um lote de contas para a leitura. `null` = a fonte não está composta
   * (o chamador mantém o snapshot); falha da fonte = mapa vazio (todos ficam neutros).
   */
  async current(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, AdultPublicIdentity> | null> {
    if (!this.source) return null
    if (userIds.length === 0) return new Map()
    try {
      return await this.source.read(userIds)
    } catch {
      return new Map()
    }
  }
}

/** O nome exibido de um autor adulto: apelido atual, assinatura da equipe ou o rótulo neutro. */
export function adultDisplayName(
  identity: AdultPublicIdentity | undefined,
  snapshot: string | null,
): string {
  if (identity?.nickname) return identity.nickname
  if (!identity?.moderated && snapshot === TEAM_AUTHOR_LABEL) return TEAM_AUTHOR_LABEL
  return NEUTRAL_AUTHOR_LABEL
}
