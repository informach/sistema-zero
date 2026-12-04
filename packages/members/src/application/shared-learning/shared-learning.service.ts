import type {
  GuardianCoverageRequest,
  GuardianCoverageResponse,
} from '@sistemazero/core/access-rights'
import { GuardianCoverageResponseSchema } from '@sistemazero/core/access-rights'
import {
  ActivityCatalogueLibraryPageSchema,
  AttemptVersionCommandSchema,
  CreateSharedSessionCommandSchema,
  type GuardianCataloguePage,
  GuardianCatalogueQuerySchema,
  JoinSharedSessionCommandSchema,
  type SharedLearningSessionView,
  SharedLearningSessionViewSchema,
} from '@sistemazero/core/activity-attempts'
import { ValidationError } from '@sistemazero/core/errors'
import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import type { Logger } from '@sistemazero/core/logging'
import { CurrentActivityGuardian } from '../../domain/activity-attempts/activity-guardian-context'
import {
  attemptErrors,
  attemptIdFor,
  requestHashOf,
  sharedSessionIdFor,
} from '../../domain/activity-attempts/attempt'
import {
  ActivityAccessDeniedError,
  ActivityAccessUnavailableError,
} from '../../domain/activity-library/errors'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { ActivityCatalogueReader } from '../../domain/ports/activity-catalogue.port'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type {
  DrizzleActivityAttemptRepository,
  SharedSessionRecord,
} from '../../infrastructure/persistence/drizzle/activity-attempts.repository'
import type { DrizzleActivityLibraryRepository } from '../../infrastructure/persistence/drizzle/activity-library.repository'
import type {
  ActivityAttemptService,
  ActivityLearnerInput,
} from '../activity-attempts/activity-attempt.service'
import { qualifyCataloguePage } from '../activity-attempts/catalogue-page'
import { authorizeGuardianAction } from '../guardians/authorize-guardian-action'

type Repository = Pick<
  DrizzleActivityAttemptRepository,
  | 'inGuardianOperation'
  | 'inLearnerOperation'
  | 'insertSharedSession'
  | 'findSharedSession'
  | 'sharedSessionsOf'
  | 'sharedSessionsForProfile'
  | 'fixSessionFamily'
  | 'insertAttempt'
  | 'insertOriginalWorkStart'
  | 'activateParticipant'
  | 'withdrawParticipant'
  | 'abandonForWithdrawal'
  | 'findAttempt'
>
type Library = Pick<DrizzleActivityLibraryRepository, 'pinnedRevision'>
type Attempts = Pick<
  ActivityAttemptService,
  'learner' | 'allowed' | 'startable' | 'continuable' | 'policy' | 'prepareStart' | 'view'
>

/**
 * Dupla da família (P1-11, decisão da direção de 03/12/2026). O responsável cria com a
 * autorização atual do Auth (`organize_activities`) para os dois filhos e só vê bibliotecas que a
 * licença cobre para os dois. Cada criança entra pela própria sessão de estudo, com a própria
 * licença e tentativa; o projeto é um só e cada salvamento registra quem estava na vez.
 */
export class SharedLearningService {
  constructor(
    private readonly deps: {
      repository: Repository
      library: Library
      catalogue: ActivityCatalogueReader
      attempts: Attempts
      guardian: GuardianAuthorizationAuthority | undefined
      coverage: { coverage(input: GuardianCoverageRequest): Promise<GuardianCoverageResponse> }
      clock: () => Date
      logger: Logger
    },
  ) {}

  // ── Responsável ──────────────────────────────────────────────────────────────────────────

  private async organize(
    actor: ParentProfileActor,
    profileIds: readonly string[],
    current?: CurrentActivityGuardian,
  ) {
    const versions = new Map<string, number>()
    for (const profileId of profileIds) {
      const authorized = await authorizeGuardianAction(this.deps.guardian, this.deps.clock, {
        actor,
        profileId,
        permission: 'organize_activities',
      })
      current?.admit(authorized)
      versions.set(profileId, authorized.authorizationVersion)
    }
    return versions
  }

  /** Cobertura da licença para os dois (P1-03). Recusa ou queda nunca vira "coberto". */
  private async coveredForBoth(
    actor: ParentProfileActor,
    profileIds: readonly string[],
    libraryId: string,
    current?: CurrentActivityGuardian,
  ) {
    const parsed = GuardianCoverageResponseSchema.safeParse(
      await this.deps.coverage.coverage({
        actor,
        profileIds: [...profileIds],
        resource: { kind: 'activity_library', libraryId, catalogAudience: 'family' },
        action: 'start',
      }),
    )
    if (!parsed.success) throw new ParentAuthorityUnavailableError()
    const response = parsed.data
    current?.assertCurrent()
    if (
      response.profiles.length !== profileIds.length ||
      new Set(response.profiles.map((item) => item.profileId)).size !== profileIds.length ||
      response.profiles.some((item) => !profileIds.includes(item.profileId))
    )
      throw new ParentAuthorityUnavailableError()
    for (const profile of response.profiles)
      if (profile.state === 'covered' && profile.validUntil !== null)
        current?.shorten(profile.validUntil)
    if (response.profiles.some((profile) => profile.state === 'unavailable'))
      throw new ParentAuthorityUnavailableError()
    return (
      response.profiles.length === profileIds.length &&
      response.profiles.every((profile) => profile.state === 'covered')
    )
  }

  /** Current guardian + both coverages for each bounded metadata page. */
  async options(
    actor: ParentProfileActor,
    profileIds: readonly string[],
    rawQuery: unknown = {},
    sessionExpiresAt?: string,
  ): Promise<GuardianCataloguePage> {
    if (profileIds.length !== 2 || profileIds[0] === profileIds[1])
      throw new ValidationError('Escolha duas crianças diferentes.')
    const parsed = GuardianCatalogueQuerySchema.safeParse(rawQuery)
    if (!parsed.success) throw new ValidationError('Página inválida. Abra a lista novamente.')
    const current = new CurrentActivityGuardian(actor, sessionExpiresAt, this.deps.clock)
    await this.organize(current.actor, profileIds, current)
    const { libraryId, ...query } = parsed.data
    if (libraryId) {
      if (!(await this.coveredForBoth(current.actor, profileIds, libraryId, current)))
        throw new ActivityAccessDeniedError()
      const library = await this.deps.catalogue.library(current, libraryId)
      if (!library) throw attemptErrors.notFound()
      const page = await this.deps.catalogue.activities(current, libraryId, query)
      current.assertCurrent()
      return { kind: 'activities', libraryId, page }
    }
    const page = await this.deps.catalogue.libraries(current, query)
    const allowed = await qualifyCataloguePage(page.items, async (library) =>
      (await this.coveredForBoth(current.actor, profileIds, library.libraryId, current))
        ? library
        : null,
    )
    current.assertCurrent()
    return {
      kind: 'libraries',
      page: ActivityCatalogueLibraryPageSchema.parse({
        ...page,
        items: allowed.filter((item) => item !== null),
      }),
    }
  }

  async create(
    actor: ParentProfileActor,
    raw: unknown,
    sessionExpiresAt?: string,
  ): Promise<SharedLearningSessionView> {
    const parsed = CreateSharedSessionCommandSchema.safeParse(raw)
    if (!parsed.success) throw new ValidationError('Escolha a atividade e duas crianças.')
    const command = parsed.data
    const current = new CurrentActivityGuardian(actor, sessionExpiresAt, this.deps.clock)
    actor = current.actor
    const versions = await this.organize(actor, command.profileIds, current)
    const pinned = await this.deps.attempts.startable(command.revisionId, command.variantId)
    if (!(await this.coveredForBoth(actor, command.profileIds, pinned.revision.libraryId, current)))
      throw new ActivityAccessDeniedError(
        'A biblioteca desta atividade não está liberada para as duas crianças.',
      )
    const now = this.deps.clock()
    const id = sharedSessionIdFor(actor.userId, command.operationId)
    await this.deps.repository.inGuardianOperation(
      current,
      this.deps.library,
      { revisionId: pinned.revision.id, profileIds: command.profileIds },
      {
        actorId: actor.userId,
        operationId: command.operationId,
        kind: 'shared.create',
        requestHash: requestHashOf('shared.create', actor.userId, command),
      },
      now,
      async (tx) => {
        await this.deps.repository.insertSharedSession(
          tx,
          {
            id,
            familyId: null,
            createdByAccountId: actor.userId,
            libraryId: pinned.revision.libraryId,
            activityId: pinned.revision.activityId,
            revisionId: pinned.revision.id,
            variantId: command.variantId,
            createdAt: now,
            operationId: command.operationId,
            requestHash: requestHashOf('shared.create', actor.userId, command),
          },
          command.profileIds.map((profileId) => ({
            profileId,
            authorizationVersion: versions.get(profileId) ?? 1,
          })),
        )
        return { sessionId: id }
      },
    )
    const view = await this.toView(await this.mustFind(id))
    current.assertCurrent()
    return view
  }

  async listForGuardian(actor: ParentProfileActor, profileId: string) {
    await authorizeGuardianAction(this.deps.guardian, this.deps.clock, {
      actor,
      profileId,
      permission: 'read_progress',
    })
    const sessions = await this.deps.repository.sharedSessionsForProfile(profileId)
    return Promise.all(sessions.map((session) => this.toView(session)))
  }

  /** Retira uma criança da dupla; a tentativa dela fica preservada como encerrada. */
  async withdraw(
    actor: ParentProfileActor,
    sessionId: string,
    profileId: string,
    raw: unknown,
    sessionExpiresAt?: string,
  ) {
    const parsed = AttemptVersionCommandSchema.safeParse(raw)
    if (!parsed.success) throw new ValidationError('Informe a versão da dupla.')
    const command = parsed.data
    const current = new CurrentActivityGuardian(actor, sessionExpiresAt, this.deps.clock)
    actor = current.actor
    await this.organize(actor, [profileId], current)
    const session = await this.mustFind(sessionId)
    if (!session.participants.some((participant) => participant.profileId === profileId))
      throw attemptErrors.sharedNotFound()
    const now = this.deps.clock()
    await this.deps.repository.inGuardianOperation(
      current,
      this.deps.library,
      { revisionId: session.revisionId, profileIds: [profileId] },
      {
        actorId: actor.userId,
        operationId: command.operationId,
        kind: 'shared.withdraw',
        requestHash: requestHashOf('shared.withdraw', `${sessionId}:${profileId}`, command),
      },
      now,
      async (tx) => {
        const participant = await this.deps.repository.withdrawParticipant(
          tx,
          sessionId,
          profileId,
          command.expectedVersion,
          now,
        )
        if (participant.attemptId)
          await this.deps.repository.abandonForWithdrawal(tx, participant.attemptId, now)
        return { sessionId }
      },
    )
    const view = await this.toView(await this.mustFind(sessionId))
    current.assertCurrent()
    return view
  }

  // ── Criança ──────────────────────────────────────────────────────────────────────────────

  async mine(input: ActivityLearnerInput) {
    const learner = await this.deps.attempts.learner(input)
    const sessions = await this.deps.repository.sharedSessionsOf(learner.profileId)
    const views = await Promise.all(sessions.map((session) => this.toView(session)))
    learner.assertCurrent()
    return views
  }

  /** A criança entra com a própria sessão de estudo e a própria licença; ganha a tentativa dela. */
  async join(input: ActivityLearnerInput, sessionId: string, raw: unknown) {
    const parsed = JoinSharedSessionCommandSchema.safeParse(raw)
    if (!parsed.success) throw new ValidationError('Pedido inválido para esta dupla.')
    const command = parsed.data
    const learner = await this.deps.attempts.learner(input)
    const session = await this.mustFind(sessionId)
    const me = session.participants.find((item) => item.profileId === learner.profileId)
    if (!me) throw attemptErrors.sharedNotFound()
    if (session.state !== 'open' || me.status === 'withdrawn') throw attemptErrors.sharedClosed()
    if (!learner.familyId || (session.familyId && session.familyId !== learner.familyId))
      throw attemptErrors.sharedNotFound()
    const familyId = learner.familyId
    if (me.attemptId) {
      await this.deps.attempts.allowed(learner, session.libraryId, 'read', me.attemptId)
      return this.deps.attempts.view(learner, await this.mustAttempt(me.attemptId))
    }
    // A dupla fixou a revisão na criação: nova publicação não impede a segunda criança de entrar.
    const pinned = await this.deps.attempts.continuable(session.revisionId, session.variantId)
    const decision = await this.deps.attempts.allowed(learner, session.libraryId, 'start', null)
    if (!decision.sourceGrantIds.includes(command.libraryLicenseId))
      throw new ActivityAccessDeniedError()
    const policy = this.deps.attempts.policy(pinned, session.variantId)
    const attemptId = attemptIdFor(learner.profileId, command.operationId)
    const originalStart = await this.deps.attempts.prepareStart(
      learner,
      session.libraryId,
      attemptId,
      decision,
    )
    const now = originalStart.startedAt
    await this.deps.repository.inLearnerOperation(
      learner,
      this.deps.library,
      { revisionId: session.revisionId, requireCurrent: false },
      {
        actorId: learner.profileId,
        operationId: command.operationId,
        kind: 'shared.join',
        requestHash: requestHashOf('shared.join', sessionId, command),
      },
      now,
      async (tx) => {
        await this.deps.repository.fixSessionFamily(tx, sessionId, familyId)
        const inserted = await this.deps.repository.insertAttempt(tx, {
          id: attemptId,
          profileId: learner.profileId,
          creatorAccountId: learner.accountId,
          familyId,
          libraryId: session.libraryId,
          activityId: session.activityId,
          revisionId: session.revisionId,
          variantId: session.variantId,
          origin: { kind: 'family_library', familyId, libraryLicenseId: command.libraryLicenseId },
          libraryLicenseId: command.libraryLicenseId,
          policy,
          state: 'created',
          completedAt: null,
          completionMode: null,
          closedReason: null,
          predecessorAttemptId: null,
          sharedSessionId: sessionId,
          startedAt: now,
        })
        if (!inserted) throw attemptErrors.version()
        await this.deps.repository.insertOriginalWorkStart(tx, originalStart, learner.profileId)
        await this.deps.repository.activateParticipant(
          tx,
          sessionId,
          learner.profileId,
          attemptId,
          now,
        )
        return { attemptId }
      },
    )
    return this.deps.attempts.view(learner, await this.mustAttempt(attemptId))
  }

  // ── Apoio ────────────────────────────────────────────────────────────────────────────────

  private async mustFind(id: string) {
    const session = await this.deps.repository.findSharedSession(id)
    if (!session) throw attemptErrors.sharedNotFound()
    return session
  }

  private async mustAttempt(id: string) {
    const attempt = await this.deps.repository.findAttempt(id)
    if (!attempt) throw attemptErrors.notFound()
    return attempt
  }

  private async toView(session: SharedSessionRecord): Promise<SharedLearningSessionView> {
    const pinned = await this.deps.library.pinnedRevision(session.revisionId)
    if (!pinned) throw new ActivityAccessUnavailableError()
    const [first, second] = session.participants
    if (!first || !second) throw attemptErrors.sharedNotFound()
    return SharedLearningSessionViewSchema.parse({
      id: session.id,
      libraryId: session.libraryId,
      activityId: session.activityId,
      activityTitle: pinned.content.title,
      revisionId: session.revisionId,
      variantId: session.variantId,
      owner: { kind: 'family', familyId: session.familyId },
      operatorProfileId: session.operatorProfileId,
      version: session.version,
      participants: [first, second].map((participant) => ({
        profileId: participant.profileId,
        attemptId: participant.attemptId,
        status: participant.status,
      })),
      createdAt: session.createdAt.toISOString(),
    })
  }
}
