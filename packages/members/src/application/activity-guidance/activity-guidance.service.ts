import {
  type GuardianCataloguePage,
  GuardianCatalogueQuerySchema,
} from '@sistemazero/core/activity-attempts'
import {
  type ActivityMediationGuide,
  ActivitySuggestionPageQuerySchema,
  type GuardianActivitySuggestion,
  GuardianActivitySuggestionListSchema,
  GuardianActivitySuggestionSchema,
  type LearnerActivitySuggestion,
  LearnerActivitySuggestionListSchema,
  SuggestActivityCommandSchema,
  toActivityMediationGuide,
  WithdrawActivitySuggestionCommandSchema,
} from '@sistemazero/core/activity-guidance'
import { ValidationError } from '@sistemazero/core/errors'
import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import { CurrentActivityGuardian } from '../../domain/activity-attempts/activity-guardian-context'
import { attemptErrors, requestHashOf } from '../../domain/activity-attempts/attempt'
import {
  ActivityAccessDeniedError,
  ActivityRevisionWithdrawnError,
} from '../../domain/activity-library/errors'
import {
  type ActivitySuggestionRecord,
  suggestionIdFor,
  suggestionNotFound,
  suggestionProgress,
} from '../../domain/activity-suggestions/suggestion'
import type { ActivityCatalogueReader } from '../../domain/ports/activity-catalogue.port'
import type { ActivitySuggestionStore } from '../../domain/ports/activity-suggestions.port'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type { DrizzleActivityAttemptRepository } from '../../infrastructure/persistence/drizzle/activity-attempts.repository'
import type {
  DrizzleActivityLibraryRepository,
  PinnedActivityRevision,
} from '../../infrastructure/persistence/drizzle/activity-library.repository'
import type {
  ActivityAttemptService,
  ActivityLearnerInput,
} from '../activity-attempts/activity-attempt.service'
import {
  type GuardianCoverageSource,
  guardianCataloguePage,
  guardianLibraryCovered,
} from '../activity-attempts/guardian-catalogue'
import { authorizeGuardianAction } from '../guardians/authorize-guardian-action'

type Tx = Parameters<Parameters<DrizzleActivityAttemptRepository['inGuardianOperation']>[5]>[0]

/**
 * Bibliotecas de atividades no Família (proposta Família, Etapa 3): o responsável escolhe um
 * filho com direito, vê o catálogo que a licença atual cobre para ele, lê o guia de mediação e
 * sugere uma atividade sem entrar na conta da criança. A sugestão não concede licença, não começa
 * tentativa nem vira tarefa: a criança a encontra em Atividades → Para fazer, e começar passa pela
 * mesma conferência de licença do player (P1-11).
 *
 * Toda leitura e escrita do responsável confere no Auth a permissão do filho (catálogo, guia e
 * sugestão: `organize_activities`; acompanhar: `read_progress`) e, no catálogo, guia e sugestão,
 * a cobertura atual da licença (P1-03). As escritas usam a operação do responsável da dupla
 * (ledger por ator e operação, trava da revisão e prazo da autorização).
 */
export class ActivityGuidanceService {
  constructor(
    private readonly deps: {
      suggestions: ActivitySuggestionStore<Tx>
      repository: Pick<
        DrizzleActivityAttemptRepository,
        'inGuardianOperation' | 'inGuardianRead' | 'inLearnerRead' | 'suggestionAttemptFacts'
      >
      library: Pick<DrizzleActivityLibraryRepository, 'pinnedRevision'>
      catalogue: ActivityCatalogueReader
      attempts: Pick<ActivityAttemptService, 'learner' | 'readLicense'>
      guardian: GuardianAuthorizationAuthority | undefined
      coverage: GuardianCoverageSource
      clock: () => Date
    },
  ) {}

  // ── Responsável ──────────────────────────────────────────────────────────────────────────

  private async organize(current: CurrentActivityGuardian, profileId: string) {
    const authorized = await authorizeGuardianAction(this.deps.guardian, this.deps.clock, {
      actor: current.actor,
      profileId,
      permission: 'organize_activities',
    })
    current.admit(authorized)
    return authorized.authorizationVersion
  }

  private async assertCovered(
    current: CurrentActivityGuardian,
    profileId: string,
    libraryId: string,
  ) {
    if (
      !(await guardianLibraryCovered(
        this.deps.coverage,
        current.actor,
        [profileId],
        libraryId,
        current,
      ))
    )
      throw new ActivityAccessDeniedError('Esta biblioteca não está liberada para esta criança.')
  }

  /** Catálogo da criança: só bibliotecas que a licença atual cobre para ela. */
  async catalogue(
    actor: ParentProfileActor,
    profileId: string,
    rawQuery: unknown = {},
    sessionExpiresAt?: string,
  ): Promise<GuardianCataloguePage> {
    const parsed = GuardianCatalogueQuerySchema.safeParse(rawQuery)
    if (!parsed.success) throw new ValidationError('Página inválida. Abra a lista novamente.')
    const current = new CurrentActivityGuardian(actor, sessionExpiresAt, this.deps.clock)
    await this.organize(current, profileId)
    return guardianCataloguePage(this.deps, current, [profileId], parsed.data)
  }

  /** Guia de mediação da revisão vigente (só variantes domésticas). */
  async guide(
    actor: ParentProfileActor,
    profileId: string,
    libraryId: string,
    activityId: string,
    sessionExpiresAt?: string,
  ): Promise<ActivityMediationGuide> {
    const current = new CurrentActivityGuardian(actor, sessionExpiresAt, this.deps.clock)
    await this.organize(current, profileId)
    await this.assertCovered(current, profileId, libraryId)
    const revisionId = await this.deps.catalogue.currentRevision(current, libraryId, activityId)
    if (!revisionId) throw attemptErrors.notFound()
    const pinned = await this.deps.repository.inGuardianRead(current, profileId, (tx, beforeSql) =>
      this.deps.library.pinnedRevision(revisionId, tx, beforeSql),
    )
    if (
      !pinned ||
      pinned.revision.libraryId !== libraryId ||
      pinned.revision.activityId !== activityId
    )
      throw attemptErrors.notFound()
    if (pinned.revision.withdrawal?.blocksExecution) throw new ActivityRevisionWithdrawnError()
    const guide = toActivityMediationGuide(pinned.content, { libraryId, activityId, revisionId })
    if (!guide) throw new ActivityAccessDeniedError('Esta atividade não tem versão para casa.')
    current.assertCurrent()
    return guide
  }

  /**
   * Sugere a revisão vista no catálogo. Uma sugestão aberta por criança e atividade: sugerir de
   * novo devolve a que já existe. O mesmo `operationId` repete a resposta; outro pedido com ele é
   * conflito.
   */
  async suggest(
    actor: ParentProfileActor,
    profileId: string,
    raw: unknown,
    sessionExpiresAt?: string,
  ): Promise<GuardianActivitySuggestion> {
    const parsed = SuggestActivityCommandSchema.safeParse(raw)
    if (!parsed.success) throw new ValidationError('Escolha a atividade para sugerir.')
    const command = parsed.data
    const current = new CurrentActivityGuardian(actor, sessionExpiresAt, this.deps.clock)
    actor = current.actor
    const authorizationVersion = await this.organize(current, profileId)
    const pinned = await this.suggestable(current, profileId, command.revisionId, command.variantId)
    await this.assertCovered(current, profileId, pinned.revision.libraryId)
    const now = this.deps.clock()
    const requestHash = requestHashOf('suggestion.create', actor.userId, { profileId, ...command })
    const { response } = await this.deps.repository.inGuardianOperation(
      current,
      this.deps.library,
      { revisionId: pinned.revision.id, profileIds: [profileId] },
      {
        actorId: actor.userId,
        operationId: command.operationId,
        kind: 'suggestion.create',
        requestHash,
      },
      now,
      async (tx, beforeSql) => {
        const open = await this.deps.suggestions.openFor(
          tx,
          profileId,
          pinned.revision.activityId,
          beforeSql,
        )
        if (open) return { suggestionId: open.id }
        const inserted = await this.deps.suggestions.insert(
          tx,
          {
            id: suggestionIdFor(actor.userId, command.operationId),
            profileId,
            libraryId: pinned.revision.libraryId,
            activityId: pinned.revision.activityId,
            revisionId: pinned.revision.id,
            variantId: command.variantId,
            suggestedByAccountId: actor.userId,
            authorizationVersion,
            operationId: command.operationId,
            requestHash,
            createdAt: now,
          },
          beforeSql,
        )
        if (inserted) return { suggestionId: inserted.id }
        const raced = await this.deps.suggestions.openFor(
          tx,
          profileId,
          pinned.revision.activityId,
          beforeSql,
        )
        if (!raced) throw attemptErrors.version()
        return { suggestionId: raced.id }
      },
    )
    const [view] = await this.deps.repository.inGuardianRead(
      current,
      profileId,
      async (tx, beforeSql) =>
        this.guardianViews(
          actor.userId,
          profileId,
          [await this.mustFind(String(response.suggestionId), profileId, tx, beforeSql)],
          tx,
          beforeSql,
        ),
    )
    current.assertCurrent()
    return GuardianActivitySuggestionSchema.parse(view)
  }

  /** Só a revisão vigente, não retirada, com versão para casa (e a variante, se escolhida). */
  private async suggestable(
    current: CurrentActivityGuardian,
    profileId: string,
    revisionId: string,
    variantId: string | null,
  ) {
    const pinned = await this.deps.repository.inGuardianRead(current, profileId, (tx, beforeSql) =>
      this.deps.library.pinnedRevision(revisionId, tx, beforeSql),
    )
    if (!pinned) throw new ActivityAccessDeniedError()
    if (pinned.revision.withdrawal?.blocksExecution) throw new ActivityRevisionWithdrawnError()
    if (!pinned.revision.current || pinned.revision.withdrawal) throw attemptErrors.notCurrent()
    const home = pinned.content.variants.filter((variant) => variant.audience === 'home')
    if (home.length === 0 || (variantId && !home.some((variant) => variant.id === variantId)))
      throw new ActivityAccessDeniedError('Esta atividade não tem essa versão para casa.')
    return pinned
  }

  /** Sugestões abertas do filho, com o andamento lido das tentativas dele. */
  async listForGuardian(
    actor: ParentProfileActor,
    profileId: string,
    sessionExpiresAt?: string,
    rawQuery: unknown = {},
  ) {
    const query = this.pageQuery(rawQuery)
    const current = new CurrentActivityGuardian(
      actor,
      sessionExpiresAt,
      this.deps.clock,
      'read_progress',
    )
    current.admit(
      await authorizeGuardianAction(this.deps.guardian, this.deps.clock, {
        actor: current.actor,
        profileId,
        permission: 'read_progress',
      }),
    )
    const response = await this.deps.repository.inGuardianRead(
      current,
      profileId,
      async (tx, beforeSql) => {
        const page = await this.deps.suggestions.openPageForProfile(profileId, query, tx, beforeSql)
        return GuardianActivitySuggestionListSchema.parse({
          suggestions: await this.guardianViews(
            current.actor.userId,
            profileId,
            page.items,
            tx,
            beforeSql,
          ),
          nextCursor: page.nextCursor,
          hasMore: page.hasMore,
        })
      },
    )
    current.assertCurrent()
    return response
  }

  /** Retira a sugestão (de qualquer responsável do filho). Repetir não muda nada. */
  async withdraw(
    actor: ParentProfileActor,
    profileId: string,
    suggestionId: string,
    raw: unknown,
    sessionExpiresAt?: string,
  ): Promise<GuardianActivitySuggestion> {
    const parsed = WithdrawActivitySuggestionCommandSchema.safeParse(raw)
    if (!parsed.success) throw new ValidationError('Pedido inválido. Abra a lista novamente.')
    const command = parsed.data
    const current = new CurrentActivityGuardian(actor, sessionExpiresAt, this.deps.clock)
    actor = current.actor
    await this.organize(current, profileId)
    const suggestion = await this.deps.repository.inGuardianRead(
      current,
      profileId,
      (tx, beforeSql) => this.mustFind(suggestionId, profileId, tx, beforeSql),
    )
    const now = this.deps.clock()
    await this.deps.repository.inGuardianOperation(
      current,
      this.deps.library,
      { revisionId: suggestion.revisionId, profileIds: [profileId] },
      {
        actorId: actor.userId,
        operationId: command.operationId,
        kind: 'suggestion.withdraw',
        requestHash: requestHashOf('suggestion.withdraw', actor.userId, {
          profileId,
          suggestionId,
          ...command,
        }),
      },
      now,
      async (tx, beforeSql) => {
        await this.deps.suggestions.withdraw(tx, suggestionId, actor.userId, now, beforeSql)
        return { suggestionId }
      },
    )
    const [view] = await this.deps.repository.inGuardianRead(
      current,
      profileId,
      async (tx, beforeSql) =>
        this.guardianViews(
          actor.userId,
          profileId,
          [await this.mustFind(suggestionId, profileId, tx, beforeSql)],
          tx,
          beforeSql,
        ),
    )
    current.assertCurrent()
    return GuardianActivitySuggestionSchema.parse(view)
  }

  private async mustFind(id: string, profileId: string, tx: Tx, beforeSql: () => Promise<void>) {
    const suggestion = await this.deps.suggestions.find(id, tx, beforeSql)
    if (!suggestion || suggestion.profileId !== profileId) throw suggestionNotFound()
    return suggestion
  }

  private async guardianViews(
    viewerId: string,
    profileId: string,
    suggestions: readonly ActivitySuggestionRecord[],
    tx: Tx,
    beforeSql: () => Promise<void>,
  ): Promise<GuardianActivitySuggestion[]> {
    if (suggestions.length === 0) return []
    const attempts = await this.deps.repository.suggestionAttemptFacts(
      profileId,
      suggestions.map((item) => item.activityId),
      tx,
      beforeSql,
    )
    const titles = this.titles(tx, beforeSql)
    const views: GuardianActivitySuggestion[] = []
    for (const suggestion of suggestions)
      views.push({
        suggestionId: suggestion.id,
        profileId: suggestion.profileId,
        libraryId: suggestion.libraryId,
        activityId: suggestion.activityId,
        revisionId: suggestion.revisionId,
        variantId: suggestion.variantId,
        activityTitle: (await titles(suggestion.revisionId))?.content.title ?? '',
        state: suggestion.state,
        progress: suggestionProgress(
          suggestion.activityId,
          (attempts.get(suggestion.activityId)?.states ?? []).map((state) => ({
            activityId: suggestion.activityId,
            state,
          })),
        ),
        mine: suggestion.suggestedByAccountId === viewerId,
        suggestedAt: suggestion.createdAt.toISOString(),
      })
    return views
  }

  /** Revisões fixadas lidas uma vez por pedido. */
  private titles(tx: Tx, beforeSql: () => Promise<void>) {
    const cache = new Map<string, Promise<PinnedActivityRevision | null>>()
    return (revisionId: string) => {
      let pinned = cache.get(revisionId)
      if (!pinned) {
        pinned = this.deps.library.pinnedRevision(revisionId, tx, beforeSql)
        cache.set(revisionId, pinned)
      }
      return pinned
    }
  }

  // ── Criança ──────────────────────────────────────────────────────────────────────────────

  /**
   * "Para fazer": sugestões abertas cuja biblioteca a licença atual ainda cobre, apontando para
   * a revisão VIGENTE da atividade. Sem quem sugeriu. Atividade retirada some da lista.
   */
  private pageQuery(raw: unknown) {
    const parsed = ActivitySuggestionPageQuerySchema.safeParse(raw)
    if (!parsed.success) throw new ValidationError('Página inválida. Abra a lista novamente.')
    return parsed.data
  }

  async mine(input: ActivityLearnerInput, rawQuery: unknown = {}) {
    const query = this.pageQuery(rawQuery)
    const learner = await this.deps.attempts.learner(input)
    const { page, attempts } = await this.deps.repository.inLearnerRead(
      learner,
      async (tx, beforeSql) => {
        const page = await this.deps.suggestions.openPageForProfile(
          learner.profileId,
          query,
          tx,
          beforeSql,
        )
        const attempts = await this.deps.repository.suggestionAttemptFacts(
          learner.profileId,
          page.items.map((item) => item.activityId),
          tx,
          beforeSql,
        )
        return { page, attempts }
      },
    )
    const suggestions = page.items
    const licensed = new Map<string, Promise<string | null>>()
    const revisions = new Map<string, Promise<PinnedActivityRevision | null>>()
    const items: LearnerActivitySuggestion[] = []
    for (const suggestion of suggestions) {
      let license = licensed.get(suggestion.libraryId)
      if (!license) {
        license = this.deps.attempts.readLicense(learner, suggestion.libraryId)
        licensed.set(suggestion.libraryId, license)
      }
      if (!(await license)) continue
      const revisionId = await this.deps.catalogue.currentRevision(
        learner,
        suggestion.libraryId,
        suggestion.activityId,
      )
      if (!revisionId) continue
      let revision = revisions.get(revisionId)
      if (!revision) {
        revision = this.deps.repository.inLearnerRead(learner, (tx, beforeSql) =>
          this.deps.library.pinnedRevision(revisionId, tx, beforeSql),
        )
        revisions.set(revisionId, revision)
      }
      const pinned = await revision
      if (!pinned || pinned.revision.withdrawal?.blocksExecution) continue
      const variantKept = pinned.content.variants.some(
        (variant) => variant.id === suggestion.variantId && variant.audience === 'home',
      )
      const attempt = attempts.get(suggestion.activityId)?.latest
      items.push({
        suggestionId: suggestion.id,
        libraryId: suggestion.libraryId,
        activityId: suggestion.activityId,
        revisionId,
        variantId: variantKept ? suggestion.variantId : null,
        activityTitle: pinned.content.title,
        suggestedAt: suggestion.createdAt.toISOString(),
        attempt: attempt ?? null,
      })
    }
    learner.assertCurrent()
    return LearnerActivitySuggestionListSchema.parse({
      suggestions: items,
      nextCursor: page.nextCursor,
      hasMore: page.hasMore,
    })
  }
}
