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
} from '../activity-attempts/guardian-catalogue'
import { authorizeGuardianAction } from '../guardians/authorize-guardian-action'
import { GuardianActivityAccess } from './guardian-activity-access'
import { readSuggesterNames, type SuggesterNamesSource } from './suggester-names'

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
      /** Fonte do nome público dos adultos (o Auth). Sem ela, a vista sai sem `suggestedByName`. */
      adultNames?: SuggesterNamesSource | null
    },
  ) {
    this.access = new GuardianActivityAccess(deps)
  }

  private readonly access: GuardianActivityAccess

  // ── Responsável ──────────────────────────────────────────────────────────────────────────

  private organize(current: CurrentActivityGuardian, profileId: string) {
    return this.access.organize(current, profileId)
  }

  private assertCovered(current: CurrentActivityGuardian, profileId: string, libraryId: string) {
    return this.access.assertCovered(current, profileId, libraryId)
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
    const page = await guardianCataloguePage(this.deps, current, [profileId], parsed.data)
    if (page.kind !== 'activities' || page.page.items.length === 0) return page
    // "Ele já fez / ainda não" (Mesa da família, lote 4): o andamento DESTA criança em cada
    // atividade da página, em qualquer revisão, pela régua das sugestões. Mesma autorização
    // (`organize_activities`) e mesma leitura que a lista de sugestões já faz.
    const facts = await this.deps.repository.inGuardianRead(current, profileId, (tx, beforeSql) =>
      this.deps.repository.suggestionAttemptFacts(
        profileId,
        page.page.items.map((item) => item.activityId),
        tx,
        beforeSql,
      ),
    )
    current.assertCurrent()
    return {
      ...page,
      page: {
        ...page.page,
        items: page.page.items.map((item) => ({
          ...item,
          learnerProgress: suggestionProgress(
            item.activityId,
            (facts.get(item.activityId)?.states ?? []).map((state) => ({
              activityId: item.activityId,
              state,
            })),
          ),
        })),
      },
    }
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
    const { pinned } = await this.access.currentHomeRevision(
      current,
      profileId,
      command.revisionId,
      command.variantId,
    )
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
    const read = await this.deps.repository.inGuardianRead(
      current,
      profileId,
      async (tx, beforeSql) => {
        const records = [
          await this.mustFind(String(response.suggestionId), profileId, tx, beforeSql),
        ]
        return {
          records,
          views: await this.guardianViews(actor.userId, profileId, records, tx, beforeSql),
        }
      },
    )
    current.assertCurrent()
    const [view] = await this.withSuggesterNames(read.views, read.records)
    return GuardianActivitySuggestionSchema.parse(view)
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
    const read = await this.deps.repository.inGuardianRead(
      current,
      profileId,
      async (tx, beforeSql) => {
        const page = await this.deps.suggestions.openPageForProfile(profileId, query, tx, beforeSql)
        return {
          page,
          views: await this.guardianViews(
            current.actor.userId,
            profileId,
            page.items,
            tx,
            beforeSql,
          ),
        }
      },
    )
    current.assertCurrent()
    return GuardianActivitySuggestionListSchema.parse({
      suggestions: await this.withSuggesterNames(read.views, read.page.items),
      nextCursor: read.page.nextCursor,
      hasMore: read.page.hasMore,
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
    const read = await this.deps.repository.inGuardianRead(
      current,
      profileId,
      async (tx, beforeSql) => {
        const records = [await this.mustFind(suggestionId, profileId, tx, beforeSql)]
        return {
          records,
          views: await this.guardianViews(actor.userId, profileId, records, tx, beforeSql),
        }
      },
    )
    current.assertCurrent()
    const [view] = await this.withSuggesterNames(read.views, read.records)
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

  /**
   * Quem sugeriu (Mesa da família, lote 3): o apelido público do adulto ou o primeiro nome, lido
   * no Auth DEPOIS da leitura autorizada e da conferência da janela (a chamada de rede não gasta
   * a janela de 2 s da autoridade). Falha ou prazo deixam `null`: a lista nunca cai por isso.
   * Sem a fonte composta, a vista sai como antes (sem o campo).
   */
  private async withSuggesterNames(
    views: GuardianActivitySuggestion[],
    records: readonly ActivitySuggestionRecord[],
  ): Promise<GuardianActivitySuggestion[]> {
    const source = this.deps.adultNames
    if (!source || views.length === 0) return views
    const names = await readSuggesterNames(
      source,
      records.map((record) => record.suggestedByAccountId),
    ).catch(() => new Map<string, string | null>())
    return views.map((view, index) => {
      const accountId = records[index]?.suggestedByAccountId
      return { ...view, suggestedByName: (accountId && names.get(accountId)) ?? null }
    })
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
