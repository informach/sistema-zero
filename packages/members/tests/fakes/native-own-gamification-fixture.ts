/** Dublê de protocolo/HTTP. SQL atômico, Auth e origem financeira reais têm provas separadas. */

import { randomUUID } from 'node:crypto'
import { isParentsCourse } from '@sistemazero/core/course/learner'
import { learnerToolsView } from '@sistemazero/core/creator-tools'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import type { CheckAccessService } from '../../src/application/access/check-access.service'
import type { AccessCheckService } from '../../src/application/access-check/access-check.service'
import type { ToolAccessService } from '../../src/application/creator-tools/tool-access.service'
import { claimAssignedMissionReward } from '../../src/application/gamification/claim-mission-reward'
import type { KidsProfileRegistry } from '../../src/application/gamification/get-gamification.service'
import { GetGamificationService } from '../../src/application/gamification/get-gamification.service'
import { resolveMissionAccess } from '../../src/application/gamification/mission-access'
import { readMissionCatalogue } from '../../src/application/gamification/mission-catalogue'
import { readMissionShelf } from '../../src/application/gamification/mission-shelf'
import {
  NativeOwnGamificationService,
  type NativeOwnGamificationStore,
} from '../../src/application/gamification/native-own-gamification.service'
import { SetVacationService } from '../../src/application/gamification/set-vacation.service'
import { toGamificationDeltaView } from '../../src/application/mappers/views'
import type { ParentControlsService } from '../../src/application/parent-controls/parent-controls.service'
import type { GetStudioUnlocksService } from '../../src/application/studio-unlocks/get-studio-unlocks.service'
import { ContentNotFoundError } from '../../src/domain/course/course.errors'
import type { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { localDateSaoPaulo } from '../../src/domain/gamification/gamification'
import {
  MissionNotFoundError,
  UnitNotCompletedError,
} from '../../src/domain/gamification/gamification.errors'
import { trackChestEvents, unitChestEvents } from '../../src/domain/gamification/learning-awards'
import { MISSIONS_BY_SLUG } from '../../src/domain/gamification/missions'
import {
  ADULT_LEARNER_BAND_READING,
  UNKNOWN_LEARNER_BAND_READING,
} from '../../src/domain/learner-band/learner-band-snapshot'
import { captureLearningStorageWindow } from '../../src/domain/learning/learning-storage-window'
import type { CourseRepository } from '../../src/domain/ports/course-repository.port'
import type { CurrentLearningActorAuthority } from '../../src/domain/ports/current-learning-actor-authority.port'
import type { EntitlementRepository } from '../../src/domain/ports/entitlement-repository.port'
import type { GamificationRepository } from '../../src/domain/ports/gamification-repository.port'
import type { HubGateway } from '../../src/domain/ports/hub-gateway.port'
import type { LearningCourseProgressReader } from '../../src/domain/ports/learning-course-progress-reader.port'
import type { LiveLessonAccessPort } from '../../src/domain/ports/live-lesson-access.port'
import { currentLearningActorFixture } from '../support/learning-creation-context-fixture'

export function nativeOwnGamificationFixture(input: {
  clock: () => Date
  gamification: GamificationRepository
  studioUnlocks: Pick<GetStudioUnlocksService, 'execute' | 'read'>
  kids: KidsProfileRegistry
  parents: ParentControlsService
  courses: CourseRepository
  entitlements: EntitlementRepository
  access: AccessCheckService
  courseAccess: Pick<CheckAccessService, 'requireById'>
  progress: LearningCourseProgressReader
  live: Pick<LiveLessonAccessPort, 'hasActiveSeat'>
  community: Pick<HubGateway, 'canUseAdultShowcase'>
  creators: ReadonlyMap<string, string>
  authority?: CurrentLearningActorAuthority
  /** As ferramentas de quem aprende (o fake do `ToolAccessService` do harness); sem ele, o padrão. */
  tools?: Pick<ToolAccessService, 'forSession'>
}) {
  const actors: CurrentLearningActorAuthority = input.authority ?? {
    resolve: async (actor) =>
      actor.kind === 'owned_learner_profile'
        ? Promise.reject(new Error('Injete autoridade de titularidade explícita nesta fixture.'))
        : currentLearningActorFixture(
            actor.kind === 'adult_account'
              ? {
                  kind: 'adult_account',
                  accountId: actor.accountId,
                  role: 'customer',
                  deliveryActor: actor,
                  clock: input.clock,
                  authCreatedAtUTC6: '2026-01-01T00:00:00.000001Z',
                }
              : {
                  kind: 'learner_profile',
                  profileId: actor.actor.profileId,
                  creatorAccountSnapshotId:
                    input.creators.get(actor.actor.profileId) ?? actor.actor.userId,
                  authorizerAccountId: actor.actor.userId,
                  familyId: randomUUID(),
                  financialOriginAccountId: actor.actor.userId,
                  deliveryActor: actor,
                  clock: input.clock,
                  authCreatedAtUTC6: '2026-01-01T00:00:00.000002Z',
                },
          ),
  }
  // O modelo HTTP antigo declara A=C=B na coorte default. Casos distintos injetam frames explícitos.
  const own = (context: LearningCreationContext) => {
    context.assertCurrent()
    const identity = context.identity
    return {
      userId: identity.kind === 'learner_profile' ? identity.profileId : identity.accountId,
      accountId:
        identity.kind === 'learner_profile'
          ? identity.creatorAccountSnapshotId
          : identity.accountId,
      audience: identity.kind === 'learner_profile' ? ('kids' as const) : ('adult' as const),
      privileged: context.commercialExempt,
    }
  }
  const shelf = async (context: LearningCreationContext, community: boolean) => {
    const s = own(context),
      payer = context.financialOrigin.accountId,
      hasAccess =
        payer === null
          ? () => s.privileged
          : await resolveMissionAccess({
              accessCheck: input.access,
              liveSeats: input.live,
              accountId: payer,
              userId: s.userId,
              audience: s.audience,
              privileged: s.privileged,
              now: input.clock(),
            }),
      active =
        payer === null ? [] : await input.entitlements.listActiveByUser(payer, input.clock()),
      catalogue = await readMissionCatalogue({
        ...s,
        owner: { userId: s.userId, accountId: s.accountId },
        hasAccess,
        active,
        courses: input.courses,
      }),
      today = localDateSaoPaulo(input.clock()),
      view = await readMissionShelf({
        ...s,
        today,
        hasAccess,
        ...catalogue,
        communityAvailable: community,
        repo: input.gamification,
      })
    return { ...s, hasAccess, today, view }
  }
  const store: NativeOwnGamificationStore = {
    studioUnlocks: (context, { pack, reconcile }) => {
      if (pack) throw new Error('Esta fixture não declara pacotes essenciais publicados.')
      const s = own(context)
      if (!reconcile) return input.studioUnlocks.read(s.userId, s.audience)
      if (s.accountId === null)
        throw new Error(
          'A fixture V1 exige criador factual; sujeitos sem conta usam o stack nativo.',
        )
      return input.studioUnlocks.execute(s.userId, s.audience, s.accountId)
    },
    courseUnlocks: async (context) => {
      const s = own(context)
      const grants = await input.gamification.listStudioUnlocksByCourse(s.userId, s.audience)
      return { blocks: [...new Set(grants.flatMap((grant) => grant.blocks))] }
    },
    me: (context) => {
      const s = own(context)
      return new GetGamificationService(
        input.gamification,
        input.clock,
        input.kids,
        input.parents,
      ).execute(s.userId, s.accountId, { audience: s.audience, privileged: false })
    },
    vacation: (context, from, to) => {
      const s = own(context)
      return new SetVacationService(input.gamification, input.clock).execute(
        s.userId,
        s.accountId,
        s.audience,
        from,
        to,
      )
    },
    missions: async (context, community) => (await shelf(context, community)).view,
    claimMission: async (context, community, slug) => {
      const mission = MISSIONS_BY_SLUG.get(slug)
      if (!mission) throw new MissionNotFoundError()
      const s = await shelf(context, community)
      if (
        s.audience === 'adult' &&
        ![...s.view.daily, ...s.view.weekly, ...s.view.monthly].some((view) => view.slug === slug)
      )
        throw new MissionNotFoundError()
      return claimAssignedMissionReward({
        ...s,
        repo: input.gamification,
        mission,
        now: input.clock,
      })
    },
    // Trilhas por faixa (G2): sem retrato da faixa neste fixture, nenhuma faixa nova (a regra e o
    // SQL têm prova própria: `tests/unit/track-rewards.test.ts` e `tests/db/track-rewards.test.ts`).
    celebrateBand: async () => ({ view: null, coinsGranted: 0 }),
    unitChest: async (context, authorized, moduleId) => {
      if (authorized.mode !== 'study') throw new AccessDeniedError()
      const s = own(context),
        progress = await input.progress.read(context.storage, authorized.course.id),
        module = progress.modules.find((item) => item.id === moduleId)
      if (!module) throw new ContentNotFoundError('Unidade não encontrada neste curso')
      if (
        !module.lessons.length ||
        !module.lessons.every((lesson) => progress.completedLessonIds.includes(lesson.id))
      )
        throw new UnitNotCompletedError()
      if (isParentsCourse(progress.course)) return null
      return toGamificationDeltaView(
        await input.gamification.awardForSubject(context.storage, {
          userId: s.userId,
          accountId: s.accountId,
          audience: s.audience,
          events: unitChestEvents(moduleId),
          now: input.clock(),
          today: localDateSaoPaulo(input.clock()),
          privileged: false,
        }),
      )
    },
    // Marco B (B4): o baú da etapa (as unidades terminadas de uma vez) e o baú do fim da trilha.
    courseChest: async (context, authorized) => {
      if (authorized.mode !== 'study') throw new AccessDeniedError()
      const s = own(context),
        progress = await input.progress.read(context.storage, authorized.course.id),
        finished = progress.modules.filter(
          (module) =>
            module.lessons.length > 0 &&
            module.lessons.every((lesson) => progress.completedLessonIds.includes(lesson.id)),
        )
      if (!finished.length) throw new UnitNotCompletedError()
      if (isParentsCourse(progress.course)) return null
      return toGamificationDeltaView(
        await input.gamification.awardForSubject(context.storage, {
          userId: s.userId,
          accountId: s.accountId,
          audience: s.audience,
          events: finished.flatMap((module) => unitChestEvents(module.id)),
          now: input.clock(),
          today: localDateSaoPaulo(input.clock()),
          privileged: false,
        }),
      )
    },
    trackChest: async (context, trackId, prize) => {
      const s = own(context)
      return toGamificationDeltaView(
        await input.gamification.awardForSubject(context.storage, {
          userId: s.userId,
          accountId: s.accountId,
          audience: s.audience,
          events: trackChestEvents(trackId, prize),
          now: input.clock(),
          today: localDateSaoPaulo(input.clock()),
          privileged: false,
        }),
      )
    },
  }
  return new NativeOwnGamificationService({
    essentialPackage: () => null,
    actors,
    store,
    // Trilhas por faixa (T4): o adulto é Realizador; a criança sem as fontes fica sem faixa.
    bands: {
      readingOf: async (identity) =>
        identity.kind === 'adult_account'
          ? ADULT_LEARNER_BAND_READING
          : UNKNOWN_LEARNER_BAND_READING,
    },
    // Trilhas por faixa (T8): o adulto é Realizador; a criança sem faixa tem as da primeira faixa.
    tools: input.tools ?? {
      forSession: async (identity, reading) =>
        learnerToolsView({
          band: identity.kind === 'adult_account' ? 'realizador' : reading.view.band,
          ageBand: identity.kind === 'adult_account' ? 'realizador' : reading.ageBand,
          policy: new Map(),
          retained: [],
          legacyJourney: [],
        }),
    },
    clock: input.clock,
    community: input.community,
    courses: {
      course: async (request, reference) => {
        const context = await request.storage.resolve()
        if (context.kind === 'owned_learner_profile')
          throw new Error(
            'Esta fixture legada de cursos não declara titularidade adulta de perfil.',
          )
        const window = captureLearningStorageWindow(context, input.clock),
          delivery: LearningDeliveryActor =
            context.kind === 'learner_profile'
              ? {
                  kind: 'learner_profile',
                  actor: context.scope.actor,
                  sessionExpiresAt: request.actor.sessionExpiresAt ?? '',
                }
              : {
                  kind: 'adult_account',
                  accountId: context.accountId,
                  sessionId: request.actor.regularSessionId ?? '',
                  sessionExpiresAt: request.actor.sessionExpiresAt ?? '',
                },
          source = await actors.resolve(delivery),
          payer = source.financialOrigin.accountId,
          course =
            reference.kind === 'id'
              ? await input.courses.findCourseById(reference.courseId)
              : await input.courses.findCourseBySlug(reference.slug)
        if (!course) throw new AccessDeniedError()
        if (request.actor.privileged)
          return {
            mode: 'content_preview',
            course,
            context: null,
            commerceAccessSource: null,
            liveLessonIds: null,
            access: { accessType: 'staff_preview', expiresAt: null },
            period: null,
            readReceipt: null,
            window: {
              checkedAt: window.started.toISOString(),
              validUntil: new Date(window.deadline).toISOString(),
            },
            assertCurrent: window.assertCurrent,
          }
        if (
          (context.kind === 'learner_profile') !==
          (course.audience === 'kids' && course.learner === 'child')
        )
          throw new AccessDeniedError()
        if (payer === null) throw new AccessDeniedError()
        const checked = await input.courseAccess.requireById(
            payer,
            course.id,
            false,
            request.actor.userId,
            'course',
          ),
          state = checked.entitlement.toSnapshot()
        return {
          mode: 'study',
          context,
          course,
          commerceAccessSource: {
            entitlementId: state.id,
            sourceKind: state.sourceKind,
            sourceId: state.sourceId,
            subscriptionId: state.subscriptionId,
          },
          liveLessonIds: null,
          access: {
            accessType: state.accessType,
            expiresAt: state.expiresAt?.toISOString() ?? null,
          },
          period: null,
          readReceipt: null,
          window: {
            checkedAt: window.started.toISOString(),
            validUntil: new Date(window.deadline).toISOString(),
          },
          assertCurrent: window.assertCurrent,
        }
      },
    },
  })
}
