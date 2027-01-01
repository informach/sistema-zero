import type { CurrentActivityGuardian } from '../../domain/activity-attempts/activity-guardian-context'
import { attemptErrors } from '../../domain/activity-attempts/attempt'
import {
  ActivityAccessDeniedError,
  ActivityRevisionWithdrawnError,
} from '../../domain/activity-library/errors'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type { DrizzleActivityAttemptRepository } from '../../infrastructure/persistence/drizzle/activity-attempts.repository'
import type {
  DrizzleActivityLibraryRepository,
  PinnedActivityRevision,
} from '../../infrastructure/persistence/drizzle/activity-library.repository'
import {
  type GuardianCoverageSource,
  guardianLibraryCovered,
} from '../activity-attempts/guardian-catalogue'
import { authorizeGuardianAction } from '../guardians/authorize-guardian-action'

/**
 * A régua única do responsável nas bibliotecas do Família (guia, sugestão e demonstração):
 * `organize_activities` do filho no Auth, cobertura atual da licença da biblioteca para ele e a
 * revisão VIGENTE com versão para casa.
 */
export class GuardianActivityAccess {
  constructor(
    private readonly deps: {
      guardian: GuardianAuthorizationAuthority | undefined
      coverage: GuardianCoverageSource
      repository: Pick<DrizzleActivityAttemptRepository, 'inGuardianRead'>
      library: Pick<DrizzleActivityLibraryRepository, 'pinnedRevision'>
      clock: () => Date
    },
  ) {}

  /** Confere `organize_activities` no Auth e devolve a versão da autorização. */
  async organize(current: CurrentActivityGuardian, profileId: string) {
    const authorized = await authorizeGuardianAction(this.deps.guardian, this.deps.clock, {
      actor: current.actor,
      profileId,
      permission: 'organize_activities',
    })
    current.admit(authorized)
    return authorized.authorizationVersion
  }

  async assertCovered(
    current: CurrentActivityGuardian,
    profileId: string,
    libraryId: string,
    action: 'start' | 'read' = 'start',
  ) {
    if (
      !(await guardianLibraryCovered(
        this.deps.coverage,
        current.actor,
        [profileId],
        libraryId,
        current,
        action,
      ))
    )
      throw new ActivityAccessDeniedError('Esta biblioteca não está liberada para esta criança.')
  }

  /**
   * Só a revisão vigente, não retirada, com versão `home` (e a variante pedida, se houver).
   * Devolve a revisão e as variantes domésticas, na ordem da autoria. A leitura fica dentro da
   * janela da autoridade do responsável (`inGuardianRead`).
   */
  async currentHomeRevision(
    current: CurrentActivityGuardian,
    profileId: string,
    revisionId: string,
    variantId: string | null,
  ) {
    const pinned = await this.pinned(current, profileId, revisionId)
    return this.requireCurrentHomeRevision(pinned, variantId)
  }

  requireCurrentHomeRevision(pinned: PinnedActivityRevision | null, variantId: string | null) {
    if (!pinned) throw new ActivityAccessDeniedError()
    if (pinned.revision.withdrawal?.blocksExecution) throw new ActivityRevisionWithdrawnError()
    if (!pinned.revision.current || pinned.revision.withdrawal) throw attemptErrors.notCurrent()
    const home = pinned.content.variants.filter((variant) => variant.audience === 'home')
    if (home.length === 0 || (variantId && !home.some((variant) => variant.id === variantId)))
      throw new ActivityAccessDeniedError('Esta atividade não tem essa versão para casa.')
    return { pinned, home }
  }

  /** A revisão fixada, lida dentro da janela da autoridade do responsável. */
  pinned(current: CurrentActivityGuardian, profileId: string, revisionId: string) {
    return this.deps.repository.inGuardianRead(current, profileId, (tx, beforeSql) =>
      this.deps.library.pinnedRevision(revisionId, tx, beforeSql),
    )
  }
}
