import {
  type MultiplayerSubjectPurge,
  NO_MULTIPLAYER,
} from '../../../domain/account-removal/multiplayer-purge'
import { prefixoDoEspaco } from '../../../domain/cenarios/cenarios'
import type { UserDataPurgeRepository } from '../../../domain/ports/user-data-purge-repository.port'
import { InvalidStateTransitionError } from '../../../domain/shared/errors'
import { canonicalSubjectCreationPrefix } from '../../../infrastructure/persistence/drizzle/creation-subject-erasure'

/**
 * Virada, lote V2: as pastas canônicas das criações da conta purgada, pela régua das chaves
 * (`canonicalCreationObjectKey`): `subject-creations/v1/learner_profile/creations/<id>/` de cada
 * perfil (inclusive o perfil-padrão legado com o id da conta) e
 * `subject-creations/v1/adult_account/creations/adult/<conta>/` do adulto. A pasta da aula
 * (`subject-lesson-creations/v1/...`) depende da âncora do sujeito: ela sai pela retirada de cada
 * sujeito (`creation_subject_erasures`), que a purga também agenda.
 */
export function accountCanonicalCreationPrefixes(accountId: string, userIds: readonly string[]) {
  return [
    ...userIds.map((profileId) =>
      canonicalSubjectCreationPrefix({
        kind: 'learner_profile',
        profileId,
        creatorAccountSnapshotId: null,
      }),
    ),
    canonicalSubjectCreationPrefix({ kind: 'adult_account', accountId }),
  ]
}

export interface PurgeUserDataCommand {
  /** Conta (id do auth user) sendo excluída. */
  userId: string
  /** Perfis (kids) sob a conta — seus dados são keyados no id do perfil. */
  profileIds: string[]
}

/**
 * Purga TODOS os dados do aprendiz na área de membros (parte da exclusão de usuário
 * pelo painel). Orquestrado pelo BFF ANTES de apagar a identidade no auth. A lista
 * de alvos = a conta + os perfis; a conta também cobre, por `account_id`, os dados
 * kids que ficam keyados nela. Idempotente (DELETEs).
 *
 * MP-55: ANTES de apagar aqui, o Multiplayer cerca a conta e os perfis (lápide), fecha as salas e
 * revoga convites e lugares. Sem o recibo dele, nada é apagado e o pedido responde 503.
 */
export class PurgeUserDataService {
  constructor(
    private readonly repo: UserDataPurgeRepository,
    private readonly clock: () => Date = () => new Date(),
    private readonly newId: () => string = () => crypto.randomUUID(),
    private readonly multiplayer: MultiplayerSubjectPurge = NO_MULTIPLAYER,
  ) {}

  async execute({ userId, profileIds }: PurgeUserDataCommand): Promise<void> {
    const userIds = [...new Set([userId, ...profileIds])]
    await this.multiplayer.purge({
      accountId: userId,
      profileIds: userIds.filter((id) => id !== userId),
      source: 'account_purge',
    })
    const createdAt = this.clock()
    await this.repo.purgeForUser({
      userIds,
      accountId: userId,
      cleanup: {
        id: this.newId(),
        prefixes: [
          ...userIds.flatMap((ownerId) => [`creations/${ownerId}/`, `creations/adult/${ownerId}/`]),
          // Virada, lote V2: as pastas canônicas da conta e dos perfis.
          ...accountCanonicalCreationPrefixes(userId, userIds),
          // Molda Cenários: modelos e capas da conta (o espaço dela tem o id da conta).
          prefixoDoEspaco(userId),
        ],
        // O JWT de acesso vale 15 min por padrão. Mais 5 min absorvem skew,
        // operações iniciadas antes da cerca e URLs PUT ainda em voo.
        notBefore: new Date(createdAt.getTime() + 20 * 60_000),
        createdAt,
      },
    })
  }

  /**
   * Segunda purga pós-TTL, pedida pelo worker de limpeza (`/account-deletion/finalize`).
   * ⚠️ Só purga conta que JÁ está em exclusão: a cerca nasce na mesma transação da 1ª purga
   * (e do job que o worker recebe) e nunca é apagada. Sem cerca, o pedido não veio de uma
   * exclusão de conta — ex.: um worker antigo tratando a limpeza de um PLANO do Pensa como
   * exclusão — e apagar seria levar matrículas, progresso e XP da família inteira. → 409,
   * nada apagado. A segunda chamada ao Multiplayer (dentro de `execute`) só repete o que já foi
   * feito lá; a segunda varredura dele roda sozinha depois do prazo.
   */
  async finalize({ userId, profileIds }: PurgeUserDataCommand): Promise<void> {
    if (!(await this.repo.isFenced(userId)))
      throw new InvalidStateTransitionError(
        'Esta conta não está em exclusão; a finalização foi recusada sem apagar nada.',
      )
    await this.execute({ userId, profileIds })
  }
}
