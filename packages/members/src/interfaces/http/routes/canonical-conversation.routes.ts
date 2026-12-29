import {
  ConversationBroadcastConfirmSchema,
  ConversationBroadcastCursorSchema,
  ConversationBroadcastDetailSchema,
  ConversationBroadcastPageSchema,
  ConversationBroadcastPrepareSchema,
  ConversationPreviousSubmissionSchema,
  ConversationSubmissionViewSchema,
} from '@sistemazero/core/conversations'
import { PintaRecoveryHelpReportSchema } from '@sistemazero/core/creations/pinta-recovery-help'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IdentityUuidSchema, TEAM_ROLES } from '@sistemazero/core/identity'
import { LearningSubjectSchema } from '@sistemazero/core/learning-identity'
import { PedagogicalObservationSaveSchema } from '@sistemazero/core/pedagogical-observations'
import { REGULAR_SESSION_HEADER } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { StaffLearningReviewService } from '../../../application/learning/staff-learning-review.service'
import type { LearnerConversationsService } from '../../../application/teacher-threads/learner-conversations.service'
import type { SystemTeamBroadcastService } from '../../../application/teacher-threads/system-team-broadcast.service'
import type { SystemTeamConversationsService } from '../../../application/teacher-threads/system-team-conversations.service'
import { StaffConversationWorkflowSchema } from '../../../domain/conversations/learning-conversation'
import { StaffConversationAuthorityUnavailableError } from '../../../domain/conversations/staff-conversation-authorization'
import { MarkSystemTeamConversationsReadSchema } from '../../../domain/conversations/system-team-conversation-read'
import { ContentNotFoundError } from '../../../domain/course/course.errors'
import { assertInternalCaller, requireAdmin, resolveStudentName } from '../auth'
import type { LearnerSubjectFactory } from '../learner-subject'

/** A regular own session, never a profile, delegation or support identity. Auth rechecks this SID. */
export function staffConversationActor(headers: Record<string, string | undefined>) {
  if (
    [
      'x-auth-impersonator-id',
      'x-auth-impersonation-mode',
      'x-auth-kids-context',
      'x-auth-kids-session-id',
      'x-auth-desktop-device-id',
      'x-auth-account-id',
    ].some((key) => headers[key] !== undefined)
  )
    throw new ForbiddenError('Use uma sessão própria regular da equipe.')
  const role = headers['x-auth-user-role']
  if (!TEAM_ROLES.some((candidate) => candidate === role))
    throw new ForbiddenError('Acesso exclusivo da equipe.')
  const userId = IdentityUuidSchema.safeParse(headers['x-auth-user-id']),
    sessionId = IdentityUuidSchema.safeParse(headers[REGULAR_SESSION_HEADER])
  if (!userId.success || !sessionId.success)
    throw new UnauthorizedError('Entre novamente com sua conta da equipe.')
  return { userId: userId.data, sessionId: sessionId.data }
}
const audience = z.enum(['kids', 'adult'])
const idParams = z.strictObject({ id: IdentityUuidSchema })
const audienceQuery = z.strictObject({ audience: audience.default('adult') })
const pageQuery = audienceQuery.extend({ before: z.string().max(300).optional() })
const reply = z.strictObject({
  id: IdentityUuidSchema,
  body: z.string().trim().min(1).max(8000),
  spoken: z.boolean().optional(),
})
const list = audienceQuery.extend({
  limit: z.coerce.number().int().min(1).max(100).default(30),
  before: z.string().max(300).optional(),
})
const teamList = z.strictObject({
  audience: audience.optional(),
  subject: LearningSubjectSchema.optional(),
  subjectId: IdentityUuidSchema.optional(),
  subjects: z.array(LearningSubjectSchema).min(1).max(100).optional(),
  context: z
    .enum(['studio_submission', 'mural_publication', 'general', 'lesson_section', 'pinta_recovery'])
    .optional(),
  workflowStatus: z.enum(['waiting_teacher', 'waiting_student', 'resolved']).optional(),
  courseId: IdentityUuidSchema.optional(),
  unread: z.enum(['true', 'false']).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  before: z.string().max(300).optional(),
})

export function canonicalConversationRoutes(deps: {
  broadcasts?: SystemTeamBroadcastService
  learner: LearnerConversationsService
  team: SystemTeamConversationsService
  review: Pick<
    StaffLearningReviewService,
    'current' | 'previous' | 'restore' | 'markReviewed' | 'pinta' | 'gallery'
  >
  learnerSubject: LearnerSubjectFactory
  internalToken: string | undefined
  requireAdminEnabled: boolean
}) {
  const broadcasts = () => {
    if (!deps.broadcasts) throw new StaffConversationAuthorityUnavailableError()
    return deps.broadcasts
  }
  const guard = (headers: Record<string, string | undefined>) => {
    if (!deps.internalToken?.trim()) throw new StaffConversationAuthorityUnavailableError()
    assertInternalCaller(headers['x-internal-token'], deps.internalToken)
  }
  const teamActor = (headers: Record<string, string | undefined>) => {
    guard(headers)
    requireAdmin(headers, deps.requireAdminEnabled)
    return staffConversationActor(headers)
  }
  return new Elysia({ prefix: '/members' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .onBeforeHandle(({ headers }) => guard(headers))
    .get(
      '/teacher-threads',
      ({ headers, query }) => deps.learner.list(deps.learnerSubject(headers), query),
      { query: list },
    )
    .get(
      '/teacher-threads/unread-count',
      ({ headers, query }) => deps.learner.unread(deps.learnerSubject(headers), query.audience),
      { query: audienceQuery },
    )
    .post(
      '/teacher-threads/pinta-recovery-help',
      ({ headers, body, query }) =>
        deps.learner.requestPintaRecoveryHelp(
          deps.learnerSubject(headers),
          query.audience,
          body.id,
          body.report,
        ),
      {
        query: audienceQuery,
        body: z.strictObject({ id: IdentityUuidSchema, report: PintaRecoveryHelpReportSchema }),
      },
    )
    .get(
      '/teacher-threads/:id',
      ({ headers, params, query }) =>
        deps.learner.read(deps.learnerSubject(headers), query.audience, params.id, query.before),
      { params: idParams, query: pageQuery },
    )
    .post(
      '/teacher-threads/:id/messages',
      ({ headers, params, query, body }) =>
        deps.learner.reply(deps.learnerSubject(headers), query.audience, params.id, body),
      { params: idParams, query: audienceQuery, body: reply },
    )
    .post(
      '/teacher-threads/:id/read',
      ({ headers, params, query }) =>
        deps.learner.markRead(deps.learnerSubject(headers), query.audience, params.id),
      { params: idParams, query: audienceQuery },
    )
    .get(
      '/admin/teacher-threads',
      ({ headers, query }) =>
        deps.team.list(teamActor(headers), {
          audience: query.audience,
          subject: query.subject,
          subjectId: query.subjectId,
          subjects: query.subjects,
          contextType: query.context,
          workflowStatus: query.workflowStatus,
          courseId: query.courseId,
          unreadOnly: query.unread === 'true',
          limit: query.limit,
          before: query.before,
        }),
      { query: teamList },
    )
    .get(
      '/admin/teacher-threads/unread-count',
      ({ headers, query }) => deps.team.unread(teamActor(headers), query.audience),
      { query: z.strictObject({ audience: audience.optional() }) },
    )
    .get(
      '/admin/teacher-threads/recipients',
      ({ headers, query }) =>
        deps.team.recipientChoices(teamActor(headers), {
          kind: 'search',
          q: query.q,
          after: query.after ?? null,
          limit: query.limit,
        }),
      {
        query: z.strictObject({
          q: z.string().max(200).default(''),
          after: IdentityUuidSchema.optional(),
          limit: z.coerce.number().int().min(1).max(100).default(50),
        }),
      },
    )
    .post(
      '/admin/teacher-threads/read-all',
      ({ headers, body }) => deps.team.markSelectedRead(teamActor(headers), body),
      { body: MarkSystemTeamConversationsReadSchema },
    )
    .post(
      '/admin/teacher-threads',
      ({ headers, body }) => {
        const actor = teamActor(headers)
        if (body.subject.kind !== 'learner_profile')
          throw new ContentNotFoundError('Abra uma conversa existente do adulto para responder.')
        return deps.team.start(actor, {
          id: body.id,
          profileId: body.subject.profileId,
          contextType: body.contextType,
          contextRef: body.contextRef,
          metadata: { courseId: body.courseId, lessonId: body.lessonId, title: body.title },
          body: body.body,
          authorName: resolveStudentName(headers) || null,
        })
      },
      {
        body: z
          .strictObject({
            id: IdentityUuidSchema,
            subject: LearningSubjectSchema,
            contextType: z.enum(['studio_submission', 'general']),
            contextRef: z.string().min(1).max(500).nullable(),
            courseId: IdentityUuidSchema.nullable(),
            lessonId: IdentityUuidSchema.nullable(),
            title: z.string().nullable(),
            body: z.string().trim().min(1).max(8000),
          })
          // A mesma regra do comando do serviço, já na borda: Entrega sem a referência do bloco
          // (ou recado geral com referência) é entrada inválida (400), não erro interno.
          .superRefine((value, ctx) => {
            if ((value.contextType === 'general') !== (value.contextRef === null))
              ctx.addIssue({
                code: 'custom',
                path: ['contextRef'],
                message: 'Referência incompatível com o contexto.',
              })
          }),
      },
    )
    .get(
      '/admin/teacher-threads/by-context',
      ({ headers, query }) =>
        deps.team.byContext(
          teamActor(headers),
          {
            subject: query.subject,
            contextType: query.contextType,
            contextRef: query.contextRef,
          },
          query.before,
        ),
      {
        query: z.strictObject({
          subject: LearningSubjectSchema,
          contextType: z.enum(['studio_submission', 'mural_publication']),
          contextRef: z.string().min(1).max(500),
          before: z.string().max(300).optional(),
        }),
      },
    )
    .get(
      '/admin/teacher-threads/submission-target',
      ({ headers, query }) => deps.team.submissionTarget(teamActor(headers), query),
      {
        query: z.strictObject({ userId: IdentityUuidSchema, blockId: IdentityUuidSchema }),
      },
    )
    .post(
      '/admin/teacher-threads/submission-messages',
      ({ headers, body }) =>
        deps.team.startForSubmission(teamActor(headers), {
          ...body,
          authorName: resolveStudentName(headers) || null,
        }),
      {
        body: z.strictObject({
          id: IdentityUuidSchema,
          userId: IdentityUuidSchema,
          blockId: IdentityUuidSchema,
          body: z.string().trim().min(1).max(8000),
        }),
      },
    )
    .get(
      '/admin/teacher-threads/:id/learning-progress',
      ({ headers, params }) => deps.team.review(teamActor(headers), params.id),
      { params: idParams },
    )
    .get(
      '/admin/teacher-threads/:id/pedagogical-observations',
      ({ headers, params }) => deps.team.observations(teamActor(headers), params.id),
      { params: idParams },
    )
    .post(
      '/admin/teacher-threads/:id/pedagogical-observations',
      ({ headers, params, body }) =>
        deps.team.observations(
          teamActor(headers),
          params.id,
          body,
          resolveStudentName(headers) || null,
        ),
      { params: idParams, body: PedagogicalObservationSaveSchema },
    )
    .get(
      '/admin/teacher-threads/:id/learning-report',
      ({ headers, params }) => deps.team.report(teamActor(headers), params.id),
      { params: idParams },
    )
    .get(
      '/admin/teacher-threads/:id/learning-evidence',
      ({ headers, params, query }) =>
        deps.team.evidencePage(teamActor(headers), params.id, query.beforeId),
      { params: idParams, query: z.strictObject({ beforeId: IdentityUuidSchema.optional() }) },
    )
    .get(
      '/admin/teacher-threads/:id/learning-evidence/:evidenceId',
      ({ headers, params }) => deps.team.evidence(teamActor(headers), params.id, params.evidenceId),
      { params: z.strictObject({ id: IdentityUuidSchema, evidenceId: IdentityUuidSchema }) },
    )
    .get(
      '/admin/teacher-threads/:id/learning-evidence/:evidenceId/pinta-review',
      ({ headers, params }) =>
        deps.team.pintaEvidence(teamActor(headers), params.id, params.evidenceId),
      { params: z.strictObject({ id: IdentityUuidSchema, evidenceId: IdentityUuidSchema }) },
    )
    .get(
      '/admin/teacher-threads/:id/submission',
      async ({ headers, params }) =>
        ConversationSubmissionViewSchema.parse(
          await deps.review.current(teamActor(headers), params.id),
        ),
      { params: idParams },
    )
    .get(
      '/admin/teacher-threads/:id/submission/previous',
      async ({ headers, params }) =>
        ConversationPreviousSubmissionSchema.parse(
          await deps.review.previous(teamActor(headers), params.id),
        ),
      { params: idParams },
    )
    .post(
      '/admin/teacher-threads/:id/submission/restore',
      async ({ headers, params, body }) =>
        ConversationSubmissionViewSchema.parse(
          await deps.review.restore(teamActor(headers), params.id, body),
        ),
      {
        params: idParams,
        body: z.strictObject({ expectedRevision: z.string().regex(/^[a-f0-9]{64}$/) }),
      },
    )
    .post(
      '/admin/teacher-threads/:id/submission/review',
      async ({ headers, params, body }) =>
        ConversationSubmissionViewSchema.parse(
          await deps.review.markReviewed(teamActor(headers), params.id, body),
        ),
      {
        params: idParams,
        body: z.strictObject({
          expectedRevision: z.string().regex(/^[a-f0-9]{64}$/),
          reviewed: z.boolean(),
        }),
      },
    )
    .get(
      '/admin/teacher-threads/:id/submission/pinta-review',
      ({ headers, params, query }) =>
        deps.review.pinta(teamActor(headers), params.id, query.version),
      {
        params: idParams,
        query: z.strictObject({ version: z.enum(['current', 'previous']).default('current') }),
      },
    )
    .get(
      '/admin/teacher-threads/:id/submission/gallery/:itemId',
      ({ headers, params, query }) =>
        deps.review.gallery(teamActor(headers), params.id, { ...query, itemId: params.itemId }),
      {
        params: z.strictObject({ id: IdentityUuidSchema, itemId: z.string().min(1).max(200) }),
        query: z.strictObject({
          version: z.enum(['current', 'previous']).default('current'),
          requestId: IdentityUuidSchema,
        }),
      },
    )
    .get(
      '/admin/teacher-threads/broadcasts',
      async ({ headers, query }) =>
        ConversationBroadcastPageSchema.parse(await broadcasts().list(teamActor(headers), query)),
      {
        query: z.strictObject({
          state: z.enum(['draft', 'confirmed', 'cancelled']).default('confirmed'),
          limit: z.coerce.number().int().min(1).max(100).default(50),
          before: ConversationBroadcastCursorSchema.optional(),
        }),
      },
    )
    .post(
      '/admin/teacher-threads/broadcasts',
      async ({ headers, body }) =>
        ConversationBroadcastDetailSchema.parse(
          await broadcasts().prepareAudience(
            teamActor(headers),
            body,
            resolveStudentName(headers) || null,
          ),
        ),
      { body: ConversationBroadcastPrepareSchema },
    )
    .get(
      '/admin/teacher-threads/broadcasts/:id',
      async ({ headers, params, query }) =>
        ConversationBroadcastDetailSchema.parse(
          await broadcasts().detail(teamActor(headers), params.id, query),
        ),
      {
        params: idParams,
        query: z.strictObject({
          limit: z.coerce.number().int().min(1).max(100).default(50),
          after: IdentityUuidSchema.optional(),
          status: z.enum(['pending', 'delivered', 'cancelled']).optional(),
        }),
      },
    )
    .post(
      '/admin/teacher-threads/broadcasts/:id/confirm',
      async ({ headers, params, body }) =>
        ConversationBroadcastDetailSchema.parse(
          await broadcasts().confirmAudience(teamActor(headers), {
            ...body,
            broadcastId: params.id,
          }),
        ),
      { params: idParams, body: ConversationBroadcastConfirmSchema },
    )
    .post(
      '/admin/teacher-threads/broadcasts/:id/retry',
      async ({ headers, params }) =>
        ConversationBroadcastDetailSchema.parse(
          await broadcasts().retryAudience(teamActor(headers), params.id),
        ),
      { params: idParams, body: z.strictObject({}) },
    )
    .post(
      '/admin/teacher-threads/broadcasts/:id/cancel',
      async ({ headers, params }) => {
        await broadcasts().cancel(teamActor(headers), params.id)
        return ConversationBroadcastDetailSchema.parse(
          await broadcasts().detail(teamActor(headers), params.id),
        )
      },
      { params: idParams, body: z.strictObject({}) },
    )
    .get(
      '/admin/teacher-threads/:id',
      ({ headers, params, query }) => deps.team.read(teamActor(headers), params.id, query.before),
      { params: idParams, query: z.strictObject({ before: z.string().max(300).optional() }) },
    )
    .post(
      '/admin/teacher-threads/:id/messages',
      ({ headers, params, body }) =>
        deps.team.reply(teamActor(headers), {
          id: body.id,
          conversationId: params.id,
          body: body.body,
          authorName: resolveStudentName(headers) || null,
        }),
      { params: idParams, body: reply.omit({ spoken: true }) },
    )
    .post(
      '/admin/teacher-threads/:id/read',
      ({ headers, params }) => deps.team.markRead(teamActor(headers), params.id),
      { params: idParams },
    )
    .post(
      '/admin/teacher-threads/:id/status',
      ({ headers, params, body }) =>
        deps.team.setWorkflow(teamActor(headers), {
          ...body,
          conversationId: params.id,
        }),
      { params: idParams, body: StaffConversationWorkflowSchema.omit({ conversationId: true }) },
    )
}
