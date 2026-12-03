import type { KidsJourneyQueryService } from './application/kids-journey/kids-journey-query.service'
import { StaffLearningReviewService } from './application/learning/staff-learning-review.service'
import { LearnerConversationsService } from './application/teacher-threads/learner-conversations.service'
import { SystemTeamBroadcastService } from './application/teacher-threads/system-team-broadcast.service'
import { SystemTeamConversationsService } from './application/teacher-threads/system-team-conversations.service'
import type { CourseRepository } from './domain/ports/course-repository.port'
import { createConversationDeliveryLifecycleHttpGateway } from './infrastructure/gateways/conversation-delivery-lifecycle-http.gateway'
import { createLearningEventDeliveryLifecycleHttpGateway } from './infrastructure/gateways/learning-event-delivery-lifecycle-http.gateway'
import { createStaffConversationAuthorityHttpGateway } from './infrastructure/gateways/staff-conversation-authority-http.gateway'
import { createStaffRecipientDirectoryHttpGateway } from './infrastructure/gateways/staff-recipient-directory-http.gateway'
import { DrizzleAccessRightsRepository } from './infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleBroadcastEligibilityReader } from './infrastructure/persistence/drizzle/broadcast-eligibility.reader'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzleLearningConversationRepository } from './infrastructure/persistence/drizzle/learning-conversation.repository'
import { DrizzleLearningLiveLessonReader } from './infrastructure/persistence/drizzle/learning-live-lesson.reader'
import { DrizzleStaffConversationRepository } from './infrastructure/persistence/drizzle/staff-conversation.repository'
import { DrizzleStaffLearnerLessonProgressReader } from './infrastructure/persistence/drizzle/staff-learner-lesson-progress.reader'
import { DrizzleStaffLearningReviewRepository } from './infrastructure/persistence/drizzle/staff-learning-review.repository'
import { DrizzleSystemTeamBroadcastRepository } from './infrastructure/persistence/drizzle/system-team-broadcast.repository'
import { DrizzleSystemTeamConversationInboxReader } from './infrastructure/persistence/drizzle/system-team-conversation-inbox.reader'
import { DrizzleSystemTeamConversationReadRepository } from './infrastructure/persistence/drizzle/system-team-conversation-read.repository'
import { DrizzleSystemTeamConversationTargetReader } from './infrastructure/persistence/drizzle/system-team-conversation-target.reader'
import type { LearnerSubjectFactory } from './interfaces/http/learner-subject'
import type { canonicalConversationRoutes } from './interfaces/http/routes/canonical-conversation.routes'

export function createConversations(input: {
  db: Database
  courses: Pick<CourseRepository, 'findCourseById' | 'findCoursesByIds'>
  journey: Pick<KidsJourneyQueryService, 'courseState'>
  env: Readonly<{
    AUTH_BASE_URL?: string
    AUTH_INTERNAL_TOKEN?: string
    INTERNAL_API_TOKEN?: string
    REQUIRE_ADMIN: boolean
  }>
  clock: () => Date
  learnerSubject: LearnerSubjectFactory
}): {
  broadcasts?: SystemTeamBroadcastService
  httpDeps: { conversations?: Parameters<typeof canonicalConversationRoutes>[0] }
} {
  const { db, env, clock, learnerSubject } = input
  if (!env.AUTH_BASE_URL || !env.AUTH_INTERNAL_TOKEN) return { httpDeps: {} }
  const authority = createStaffConversationAuthorityHttpGateway({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
      clock,
    }),
    targets = new DrizzleSystemTeamConversationTargetReader(db, clock)
  const directory = createStaffRecipientDirectoryHttpGateway({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
      clock,
    }),
    lifecycle = createConversationDeliveryLifecycleHttpGateway({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
      clock,
    }),
    broadcasts = new SystemTeamBroadcastService(
      authority,
      directory,
      lifecycle,
      new DrizzleSystemTeamBroadcastRepository(db, clock),
      clock,
      new DrizzleBroadcastEligibilityReader({
        db,
        rights: new DrizzleAccessRightsRepository(db),
        courses: input.courses,
        journey: input.journey,
        live: new DrizzleLearningLiveLessonReader(db),
        eventLifecycle: createLearningEventDeliveryLifecycleHttpGateway({
          baseUrl: env.AUTH_BASE_URL,
          internalToken: env.AUTH_INTERNAL_TOKEN,
          clock,
        }),
        clock,
      }),
    )
  return {
    broadcasts,
    httpDeps: {
      conversations: {
        broadcasts,
        learner: new LearnerConversationsService(
          new DrizzleLearningConversationRepository(db, clock),
          clock,
        ),
        team: new SystemTeamConversationsService({
          authority,
          targets,
          conversations: new DrizzleStaffConversationRepository(db, clock),
          inbox: new DrizzleSystemTeamConversationInboxReader(db, clock),
          reads: new DrizzleSystemTeamConversationReadRepository(db, clock),
          progress: new DrizzleStaffLearnerLessonProgressReader(db, clock),
          clock,
          directory: createStaffRecipientDirectoryHttpGateway({
            baseUrl: env.AUTH_BASE_URL,
            internalToken: env.AUTH_INTERNAL_TOKEN,
            clock,
          }),
        }),
        review: new StaffLearningReviewService({
          authority,
          targets,
          repository: new DrizzleStaffLearningReviewRepository(db, clock),
          clock,
        }),
        learnerSubject,
        internalToken: env.INTERNAL_API_TOKEN,
        requireAdminEnabled: env.REQUIRE_ADMIN,
      },
    },
  }
}
