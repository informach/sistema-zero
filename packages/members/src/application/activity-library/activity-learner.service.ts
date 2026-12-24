import type { AccessDecision, LearnerAccessDecisionRequest } from '@sistemazero/core/access-rights'
import {
  type LearnerActivityContent,
  toLearnerActivityContent,
} from '@sistemazero/core/activity-library'
import {
  ActivityAccessDeniedError,
  ActivityAccessUnavailableError,
  ActivityRevisionWithdrawnError,
} from '../../domain/activity-library/errors'
import type {
  DrizzleActivityLibraryRepository,
  PublishedActivitySummary,
} from '../../infrastructure/persistence/drizzle/activity-library.repository'

type Actor = LearnerAccessDecisionRequest['actor']

export type LearnerActivityRevision = Readonly<{
  activityId: string
  libraryId: string
  revisionId: string
  number: number
  current: boolean
  /** Retirada que não bloqueia: a criança continua na versão que abriu, com o aviso. */
  withdrawn: boolean
  variants: readonly Readonly<{ id: string; title: string }>[]
  content: LearnerActivityContent
}>

/**
 * Leitura infantil: cada pedido pergunta à decisão de acesso (licença da biblioteca, política
 * dos responsáveis e identidade atual do Auth). Só variantes domésticas, sem guias nem solução.
 * A leitura fixada por `revisionId` não muda quando sai revisão nova; só a retirada por
 * segurança a interrompe.
 */
export class ActivityLearnerService {
  constructor(
    private readonly deps: {
      access: { decide(input: LearnerAccessDecisionRequest): Promise<AccessDecision> }
      repository: Pick<
        DrizzleActivityLibraryRepository,
        'listPublishedActivities' | 'pinnedRevision'
      >
    },
  ) {}

  private async assertReadable(
    actor: Actor,
    libraryId: string,
    supplement?: (id: string) => Promise<string | null>,
  ) {
    let unavailable = false
    for (const catalogAudience of ['family', 'institution'] as const) {
      const decision = await this.deps.access.decide({
        actor,
        resource: { kind: 'activity_library', libraryId, catalogAudience },
        action: 'read',
      })
      if (decision.status === 'allowed') return
      if (
        catalogAudience === 'family' &&
        decision.status === 'denied' &&
        decision.reason === 'not_covered' &&
        supplement &&
        (await supplement(libraryId))
      )
        return
      if (decision.status === 'temporarily_unavailable') unavailable = true
    }
    if (unavailable) throw new ActivityAccessUnavailableError()
    throw new ActivityAccessDeniedError()
  }

  async list(actor: Actor, libraryId: string): Promise<readonly PublishedActivitySummary[]> {
    await this.assertReadable(actor, libraryId)
    return this.deps.repository.listPublishedActivities(libraryId)
  }

  async read(
    actor: Actor,
    revisionId: string,
    variantId: string | null,
    supplement?: (id: string) => Promise<string | null>,
  ): Promise<LearnerActivityRevision> {
    const pinned = await this.deps.repository.pinnedRevision(revisionId)
    if (!pinned) throw new ActivityAccessDeniedError()
    await this.assertReadable(
      actor,
      pinned.revision.libraryId,
      pinned.revision.current && !pinned.revision.withdrawal ? supplement : undefined,
    )
    if (pinned.revision.withdrawal?.blocksExecution) throw new ActivityRevisionWithdrawnError()
    const home = pinned.content.variants.filter((variant) => variant.audience === 'home')
    const selected = variantId ? home.find((variant) => variant.id === variantId) : home[0]
    const content = selected ? toLearnerActivityContent(pinned.content, selected.id) : null
    if (!content) throw new ActivityAccessDeniedError()
    return {
      activityId: pinned.revision.activityId,
      libraryId: pinned.revision.libraryId,
      revisionId: pinned.revision.id,
      number: pinned.revision.number,
      current: pinned.revision.current,
      withdrawn: pinned.revision.withdrawal !== null,
      variants: home.map(({ id, title }) => ({ id, title })),
      content,
    }
  }
}
