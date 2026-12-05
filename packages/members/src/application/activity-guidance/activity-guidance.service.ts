import {
  type GuardianCataloguePage,
  GuardianCatalogueQuerySchema,
} from '@sistemazero/core/activity-attempts'
import {
  type ActivityMediationGuide,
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
      repository: Pick<DrizzleActivityAttemptRepository, 'inGuardianOperation' | 'listAttempts'>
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
    const pinned = await this.deps.library.pinnedRevision(revisionId)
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
    const pinned = await this.suggestable(command.revisionId, command.variantId)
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
    const [view] = await this.guardianViews(actor.userId, profileId, [
      await this.mustFind(String(response.suggestionId), profileId),
    ])
    current.assertCurrent()
    return GuardianActivitySuggestionSchema.parse(view)
  }

  /** Só a revisão vigente, não retirada, com versão para casa (e a variante, se escolhida). */
  private async suggestable(revisionId: string, variantId: string | null) {
    const pinned = await this.deps.library.pinnedRevision(revisionId)
    if (!pinned) throw new ActivityAccessDeniedError()
    if (pinned.revision.withdrawal?.blocksExecution) throw new ActivityRevisionWithdrawnError()
    if (!pinned.revision.current || pinned.revision.withdrawal) throw attemptErrors.notCurrent()
    const home = pinned.content.variants.filter((variant) => variant.audience === 'home')
    if (home.length === 0 || (variantId && !home.some((variant) => variant.id === variantId)))
      throw new ActivityAccessDeniedError('Esta atividade não tem essa versão para casa.')
    return pinned
  }

  /** Sugestões abertas do filho, com o andamento lido das tentativas dele. */
  async listForGuardian(actor: ParentProfileActor, profileId: string) {
    await authorizeGuardianAction(this.deps.guardian, this.deps.clock, {
      actor,
      profileId,
      permission: 'read_progress',
    })
    const suggestions = await this.deps.suggestions.openForProfile(profileId)
    return GuardianActivitySuggestionListSchema.parse({
      suggestions: await this.guardianViews(actor.userId, profileId, suggestions),
    })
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
    const suggestion = await this.mustFind(suggestionId, profileId)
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
    const [view] = await this.guardianViews(actor.userId, profileId, [
      await this.mustFind(suggestionId, profileId),
    ])
    current.assertCurrent()
    return GuardianActivitySuggestionSchema.parse(view)
  }

  private async mustFind(id: string, profileId: string) {
    const suggestion = await this.deps.suggestions.find(id)
    if (!suggestion || suggestion.profileId !== profileId) throw suggestionNotFound()
    return suggestion
  }

  private async guardianViews(
    viewerId: string,
    profileId: string,
    suggestions: readonly ActivitySuggestionRecord[],
  ): Promise<GuardianActivitySuggestion[]> {
    if (suggestions.length === 0) return []
    const attempts = await this.deps.repository.listAttempts(profileId)
    const titles = this.titles()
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
        progress: suggestionProgress(suggestion.activityId, attempts),
        mine: suggestion.suggestedByAccountId === viewerId,
        suggestedAt: suggestion.createdAt.toISOString(),
      })
    return views
  }

  /** Revisões fixadas lidas uma vez por pedido. */
  private titles() {
    const cache = new Map<string, Promise<PinnedActivityRevision | null>>()
    return (revisionId: string) => {
      let pinned = cache.get(revisionId)
      if (!pinned) {
        pinned = this.deps.library.pinnedRevision(revisionId)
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
  async mine(input: ActivityLearnerInput) {
    const learner = await this.deps.attempts.learner(input)
    const suggestions = await this.deps.suggestions.openForProfile(learner.profileId)
    const licensed = new Map<string, Promise<string | null>>()
    const attempts = suggestions.length
      ? await this.deps.repository.listAttempts(learner.profileId)
      : []
    const revisions = this.titles()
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
      const pinned = await revisions(revisionId)
      if (!pinned || pinned.revision.withdrawal?.blocksExecution) continue
      const variantKept = pinned.content.variants.some(
        (variant) => variant.id === suggestion.variantId && variant.audience === 'home',
      )
      // `listAttempts` vem da mais recente para a mais antiga.
      const attempt = attempts.find((item) => item.activityId === suggestion.activityId)
      items.push({
        suggestionId: suggestion.id,
        libraryId: suggestion.libraryId,
        activityId: suggestion.activityId,
        revisionId,
        variantId: variantKept ? suggestion.variantId : null,
        activityTitle: pinned.content.title,
        suggestedAt: suggestion.createdAt.toISOString(),
        attempt: attempt ? { attemptId: attempt.id, state: attempt.state } : null,
      })
    }
    learner.assertCurrent()
    return LearnerActivitySuggestionListSchema.parse({ suggestions: items })
  }
}
