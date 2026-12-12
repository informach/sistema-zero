import { studioEssentialPackage } from '@sistemazero/studio/essential-packages'
import type { AccessShadowService } from './application/access-rights/access-shadow.service'
import type { LearnerTracksService } from './application/band-tracks/learner-tracks.service'
import type { ToolAccessService } from './application/creator-tools/tool-access.service'
import type { CurrentRankingService } from './application/gamification/current-ranking.service'
import { NativeOwnGamificationService } from './application/gamification/native-own-gamification.service'
import type { LearnerBandService } from './application/learner-band/learner-band.service'
import type { LearningCourseAuthorization } from './application/learning/learning-course-authorization'
import type { HubGateway } from './domain/ports/hub-gateway.port'
import { createCurrentLearningActorHttpGateway } from './infrastructure/gateways/current-learning-actor-http.gateway'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzleNativeOwnGamificationRepository } from './infrastructure/persistence/drizzle/native-own-gamification.repository'

/** Preparada para a composição Root; nenhuma fonte ausente permite fallback por UUID. */
export function createNativeOwnGamification(input: {
  db: Database
  clock: () => Date
  env: { AUTH_BASE_URL?: string; AUTH_INTERNAL_TOKEN?: string }
  courses: Pick<LearningCourseAuthorization, 'course'>
  community: Pick<HubGateway, 'canUseAdultShowcase'>
  shadow: Pick<AccessShadowService, 'observeTools' | 'observeRecordedCourse'>
  bands: Pick<LearnerBandService, 'readingOf'>
  tools: Pick<ToolAccessService, 'forSession'>
  ranking?: Pick<CurrentRankingService, 'monthly'>
  /** Marco B (B5): a leitura das trilhas para o baú de cada unidade. */
  tracks?: Pick<LearnerTracksService, 'unitChest'>
}) {
  return new NativeOwnGamificationService({
    essentialPackage: studioEssentialPackage,
    actors: createCurrentLearningActorHttpGateway({
      includeTeamAccess: true,
      baseUrl: input.env.AUTH_BASE_URL,
      internalToken: input.env.AUTH_INTERNAL_TOKEN,
      clock: input.clock,
    }),
    store: new DrizzleNativeOwnGamificationRepository(input.db, input.clock, input.shadow),
    courses: input.courses,
    community: input.community,
    bands: input.bands,
    tools: input.tools,
    clock: input.clock,
    ranking: input.ranking,
    tracks: input.tracks,
  })
}
