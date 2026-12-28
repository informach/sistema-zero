import { ForbiddenError } from '@sistemazero/core/http'
import { LIVE_CAPACITY_LIMITS } from '@sistemazero/core/live'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { Elysia, t } from 'elysia'
import type { LiveService } from '../../../application/live/live.service'
import type { LiveHomeCopyService } from '../../../application/live/live-home-copy.service'
import type { MyClassService } from '../../../application/live/my-class.service'
import { LiveUnavailableError } from '../../../domain/live/live.errors'
import type { LessonDraftRepository } from '../../../domain/ports/lesson-draft-repository.port'
import type { LiveActor } from '../../../domain/ports/live-repository.port'
import {
  assertInternalCaller,
  assertNoLiveSupportWrite,
  isPrivilegedActor,
  requireAdmin,
  resolveAccountId,
  resolveCourseSession,
  resolveLearnerSubjectKind,
  resolveStudentName,
  resolveUserId,
} from '../auth'
import { ownPersonaActor } from '../own-persona-actor'

const ADMIN_ROLES = new Set(['superadmin', 'admin'])
export interface LiveRoutesDeps {
  live: LiveService
  publishedLessons?: Pick<LessonDraftRepository, 'readPublished'>
  /** Item 10: o projeto de casa que a família traz para a oficina. */
  homeCopies?: LiveHomeCopyService
  /** "Nossa turma" (Arquiteto): a turma ao vivo e os colegas de quem aprende. */
  myClass?: MyClassService
  internalToken?: string
  requireAdminEnabled: boolean
}
const uuid = () => t.String({ format: 'uuid' })
const LIVE_MAX_CAPACITY = Math.max(...Object.values(LIVE_CAPACITY_LIMITS))
const integer = (minimum: number, maximum: number) => t.Number({ minimum, maximum, multipleOf: 1 })
/** As partes escolhidas para um encontro (a régua completa é do Core, `liveContentPlanFor`). */
const contentPlanParts = t.Array(
  t.Object({
    sectionId: t.String({ minLength: 1, maxLength: 64 }),
    purpose: t.Union([t.Literal('required'), t.Literal('enrichment')]),
  }),
  { minItems: 1, maxItems: 60 },
)
const idParams = t.Object({ id: uuid() })
/** The service checks the policy with `liveRecordingPolicyIssue` (Core); null turns it off. */
const recordingPolicy = t.Union([
  t.Object(
    {
      purpose: t.Literal('cohort_replay'),
      retentionDays: t.Integer({ minimum: 1, maximum: 90 }),
    },
    { additionalProperties: false },
  ),
  t.Null(),
])
const audience = t.Union([t.Literal('adult'), t.Literal('kids')])
const catalogQuery = t.Object({
  cursor: t.Optional(uuid()),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 50, multipleOf: 1 })),
  /** The course platform (Kids × adults). Admin filters its management by it. */
  audience: t.Optional(audience),
})
const teacherIds = t.Array(uuid(), { minItems: 1, maxItems: 4, uniqueItems: true })
const teacherNames = t.Record(
  t.String({ minLength: 1, maxLength: 64 }),
  t.String({ minLength: 1, maxLength: 80 }),
  {
    maxProperties: 4,
  },
)
const status = t.Union([
  t.Literal('draft'),
  t.Literal('open'),
  t.Literal('closed'),
  t.Literal('archived'),
])
const speakingMode = t.Union([t.Literal('open'), t.Literal('turns'), t.Literal('listen')])
const control = t.Union([
  /** The teacher opens a part of the published lesson and makes it current (only while live). */
  t.Object({ kind: t.Literal('open-section'), sectionId: uuid() }),
  t.Object({
    kind: t.Union([
      t.Literal('start'),
      t.Literal('end'),
      t.Literal('open-lobby'),
      t.Literal('cancel'),
    ]),
  }),
  t.Object({ kind: t.Literal('admit-all') }),
  t.Object({
    kind: t.Literal('lower-hands'),
    learnerId: t.Union([uuid(), t.Null()]),
    before: t.Optional(t.String({ format: 'date-time' })),
  }),
  t.Object({ kind: t.Literal('speaking-mode'), mode: speakingMode }),
  t.Object({ kind: t.Literal('chat'), enabled: t.Boolean() }),
  t.Object({
    kind: t.Literal('guide'),
    target: t.Union([
      t.Literal('studio-run'),
      t.Literal('studio-stop'),
      t.Literal('studio-blocks'),
      t.Literal('studio-code'),
      t.Literal('studio-save'),
      t.Literal('room-hand'),
      t.Literal('room-help'),
    ]),
    learnerId: t.Union([uuid(), t.Null()]),
  }),
  t.Object({
    kind: t.Union([
      t.Literal('admit'),
      t.Literal('remove'),
      t.Literal('grant-turn'),
      t.Literal('revoke-turn'),
    ]),
    learnerId: uuid(),
  }),
  t.Object({
    kind: t.Union([
      t.Literal('mute'),
      t.Literal('lock-microphone'),
      t.Literal('unlock-microphone'),
      t.Literal('lock-camera'),
      t.Literal('unlock-camera'),
    ]),
    learnerId: t.Union([uuid(), t.Null()]),
  }),
  t.Object({
    kind: t.Union([t.Literal('remove-message'), t.Literal('pin-message')]),
    messageId: uuid(),
  }),
])

export function resolveLiveActor(headers: Record<string, string | undefined>): LiveActor {
  return {
    id: resolveUserId(headers),
    accountId: resolveAccountId(headers),
    name: resolveStudentName(headers),
    staff: isPrivilegedActor(headers),
    admin: isPrivilegedActor(headers) && ADMIN_ROLES.has(headers['x-auth-user-role'] ?? ''),
    // A professora fora da equipe interna (papel `professor`): só o escopo de cada turma vale.
    educator: !isPrivilegedActor(headers) && headers['x-auth-user-role'] === 'professor',
    subjectKind: resolveLearnerSubjectKind(headers),
    sessionKind: 'regular',
    sessionId: headers[REGULAR_SESSION_HEADER],
    sessionExpiresAt: headers[SESSION_EXPIRATION_HEADER],
    support: Boolean(headers['x-auth-impersonator-id'] || headers['x-auth-impersonation-mode']),
    ...schoolStaffOf(headers),
  }
}

/**
 * Oficinas da escola E-6: a sessão do app Escola da conta adulta com vínculo de equipe (sem suporte
 * nem Kids) leva as escolas do vínculo. Só a conferência da sala (`qualifySchoolEducator`) faz dela
 * educadora, e só na turma da escola, com a delegação de agora.
 */
function schoolStaffOf(
  headers: Record<string, string | undefined>,
): Pick<LiveActor, 'schoolStaffInstitutionIds'> {
  if (headers['x-auth-impersonator-id'] || headers['x-auth-impersonation-mode']) return {}
  if (headers['x-auth-kids-context']) return {}
  const session = resolveCourseSession(headers)
  if (session.app !== 'escola' || session.subjectKind !== 'adult_account') return {}
  return session.schoolStaffInstitutionIds?.length
    ? { schoolStaffInstitutionIds: [...session.schoolStaffInstitutionIds] }
    : {}
}

/** Entrar, acompanhar e falar na sala: conduzir ou ajudar. Conduzir a sala: só conduzir. */
const ROOM_ACTIONS = ['conduct', 'assist'] as const
const CONDUCT_ACTIONS = ['conduct'] as const

export function liveRoutes(deps: LiveRoutesDeps) {
  const guard = ({
    headers,
    set,
  }: {
    headers: Record<string, string | undefined>
    set: { headers: Record<string, string | number> }
  }) => {
    assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    set.headers['cache-control'] = 'private, no-store'
  }
  const support = ({
    headers,
    request,
  }: {
    headers: Record<string, string | undefined>
    request: Request
  }) => assertNoLiveSupportWrite(headers, request.method)
  // O ator da sala: quem vem do app Escola é conferido na turma da escola (E-6).
  const roomActor = (
    headers: Record<string, string | undefined>,
    sessionId: string,
    actions: readonly ('conduct' | 'assist' | 'review_recording')[] = ROOM_ACTIONS,
  ) => deps.live.qualifySchoolEducator(resolveLiveActor(headers), sessionId, actions)
  const student = new Elysia({ prefix: '/members/live' })
    .onTransform(guard)
    .onBeforeHandle(support)
    .get(
      '/sessions/:id/replay-progress',
      ({ headers, params, query }) =>
        deps.live.replayPosition(resolveLiveActor(headers), params.id, query.version),
      { params: idParams, query: t.Object({ version: t.Numeric({ minimum: 1, multipleOf: 1 }) }) },
    )
    .put(
      '/sessions/:id/replay-progress',
      ({ headers, params, body }) =>
        deps.live.saveReplayPosition(
          resolveLiveActor(headers),
          params.id,
          body.version,
          body.positionSeconds,
        ),
      {
        params: idParams,
        body: t.Object({
          version: integer(1, Number.MAX_SAFE_INTEGER),
          positionSeconds: t.Number({ minimum: 0, maximum: 14_400 }),
        }),
      },
    )
    .get(
      '/catalog',
      ({ headers, query }) => deps.live.catalog(resolveLiveActor(headers), 'learner', query),
      { query: catalogQuery },
    )
    // "Nossa turma": a turma ao vivo de quem aprende e os colegas (só o próprio perfil).
    .get('/my-class', ({ headers }) =>
      deps.myClass ? deps.myClass.read(resolveLiveActor(headers).id) : { classroom: null },
    )
    .get(
      '/sessions/:id',
      async ({ headers, params }) => deps.live.room(await roomActor(headers, params.id), params.id),
      {
        params: idParams,
        // `planRevision` was the old script cache key: still accepted from older rooms, ignored.
        query: t.Object({ planRevision: t.Optional(t.String({ pattern: '^[a-f0-9]{64}$' })) }),
      },
    )
    .get(
      '/sessions/:id/published-lesson',
      async ({ headers, params }) => {
        // O cliente informa só o encontro. A sala resolve a atribuição vigente e a aula.
        const actor = resolveLiveActor(headers)
        if (actor.support || (!actor.educator && !actor.staff) || !deps.publishedLessons)
          throw new ForbiddenError('Prévia disponível para quem conduz o encontro.')
        const room = await deps.live.room(actor, params.id)
        if (room.role !== 'teacher' || !room.access.canOpen || !room.lesson)
          throw new ForbiddenError('A aula ainda não está disponível neste encontro.')
        const { lessonId } = room.lesson
        const { document } = await deps.publishedLessons.readPublished(lessonId)
        return { lessonId, document }
      },
      { params: idParams },
    )
    .post(
      '/sessions/:id/join',
      async ({ headers, params, body }) =>
        deps.live.join(await roomActor(headers, params.id), params.id, body),
      { params: idParams, body: t.Object({ deviceId: uuid(), takeover: t.Boolean() }) },
    )
    .post(
      '/sessions/:id/heartbeat',
      async ({ headers, params, body }) =>
        deps.live.heartbeat(
          await roomActor(headers, params.id),
          params.id,
          body.deviceId,
          body.activity && { ...body.activity, stepId: body.activity.stepId ?? null },
        ),
      {
        params: idParams,
        body: t.Object({
          deviceId: uuid(),
          activity: t.Optional(
            t.Object({
              /** Old script steps: only `null` is valid now (kept for older rooms). */
              stepId: t.Optional(t.Union([uuid(), t.Null()])),
              saveState: t.Union([
                t.Literal('not-open'),
                t.Literal('saving'),
                t.Literal('saved'),
                t.Literal('pending'),
                t.Literal('offline'),
                t.Literal('conflict'),
              ]),
              /** The part of the published lesson the child is in. */
              sectionId: t.Optional(t.Union([uuid(), t.Null()])),
              /** Parts she completed (the lesson progress), for the teacher's cards. */
              completedSectionIds: t.Optional(t.Array(uuid(), { maxItems: 60, uniqueItems: true })),
            }),
          ),
        }),
      },
    )
    .post(
      '/sessions/:id/requests',
      async ({ headers, params, body }) =>
        deps.live.request(
          await roomActor(headers, params.id),
          params.id,
          body.deviceId,
          body.kind,
          body.raised,
        ),
      {
        params: idParams,
        body: t.Object({
          deviceId: uuid(),
          kind: t.Union([t.Literal('hand'), t.Literal('help')]),
          raised: t.Boolean(),
        }),
      },
    )
    .post(
      '/sessions/:id/chat',
      async ({ headers, params, body }) =>
        deps.live.chat(
          await roomActor(headers, params.id),
          params.id,
          body.deviceId,
          body.text,
          body.toTeacher === true,
        ),
      {
        params: idParams,
        body: t.Object({
          deviceId: uuid(),
          text: t.String({ minLength: 1, maxLength: 500 }),
          toTeacher: t.Optional(t.Boolean()),
        }),
      },
    )
    .post(
      '/sessions/:id/control',
      async ({ headers, params, body }) =>
        deps.live.control(
          await roomActor(headers, params.id, CONDUCT_ACTIONS),
          params.id,
          body.expectedVersion,
          body.command,
        ),
      {
        params: idParams,
        // The version is checked only for state transitions (start/end/open-lobby/cancel).
        body: t.Object({
          expectedVersion: t.Optional(integer(1, Number.MAX_SAFE_INTEGER)),
          command: control,
        }),
      },
    )
    .get(
      '/sessions/:id/recording',
      async ({ headers, params, query }) =>
        deps.live.recording(
          {
            ...(await roomActor(headers, params.id, ['review_recording'])),
            deliveryActor: ownPersonaActor(headers),
          },
          params.id,
          query.occurrenceId,
        ),
      { params: idParams, query: t.Object({ occurrenceId: t.Optional(uuid()) }) },
    )

  const invitationToken = t.String({ minLength: 70, maxLength: 160 })
  // Venda às famílias: o preço por encontro, o do grupo se a turma também é vendida inteira e o
  // mínimo de crianças pagas para a turma acontecer (técnica 08, seção 11).
  const saleBody = t.Object({
    occurrencePriceCents: t.Integer(),
    groupOccurrencePriceCents: t.Optional(t.Union([t.Null(), t.Integer()])),
    minimumPaidSeats: t.Optional(t.Union([t.Null(), t.Integer()])),
  })
  const parents = new Elysia({ prefix: '/members/parents/live' })
    .onTransform(guard)
    .onBeforeHandle(support)
    // Turma exclusiva (Etapa 4): quem comprou vê os lugares, convida e libera; a família
    // convidada vê o convite e aceita com a própria criança.
    .get('/groups', ({ headers }) => deps.live.groupsOfBuyer(resolveLiveActor(headers)))
    .post(
      '/groups/:id/slots/:slotId/invite',
      ({ headers, params }) =>
        deps.live.inviteToGroupSlot(resolveLiveActor(headers), params.id, params.slotId),
      { params: t.Object({ id: uuid(), slotId: uuid() }) },
    )
    .post(
      '/groups/:id/slots/:slotId/release',
      ({ headers, params }) =>
        deps.live.releaseGroupSlot(resolveLiveActor(headers), params.id, params.slotId),
      { params: t.Object({ id: uuid(), slotId: uuid() }) },
    )
    .post(
      '/invitations/preview',
      ({ headers, body }) =>
        deps.live.previewGroupInvitation(resolveLiveActor(headers), body.token),
      { body: t.Object({ token: invitationToken }, { additionalProperties: false }) },
    )
    .post(
      '/invitations/accept',
      ({ headers, body }) =>
        deps.live.acceptGroupInvitation(resolveLiveActor(headers), body.token, body.learnerId),
      {
        body: t.Object(
          { token: invitationToken, learnerId: uuid() },
          { additionalProperties: false },
        ),
      },
    )
    .get(
      '/enrollments',
      ({ headers, query }) => deps.live.catalog(resolveLiveActor(headers), 'parents', query),
      { query: catalogQuery },
    )
    .post(
      '/enrollments/:id/assign',
      ({ headers, params, body }) =>
        deps.live.assignLearner(resolveLiveActor(headers), params.id, body.learnerId),
      { params: idParams, body: t.Object({ learnerId: uuid() }) },
    )
    // Item 10: a família vê as criações do Estúdio da criança e traz uma para a oficina.
    .get(
      '/enrollments/:id/home-copy',
      ({ headers, params }) => {
        if (!deps.homeCopies) throw new LiveUnavailableError()
        return deps.homeCopies.candidates(resolveLiveActor(headers), params.id)
      },
      { params: idParams },
    )
    .post(
      '/enrollments/:id/home-copy',
      ({ headers, params, body }) => {
        if (!deps.homeCopies) throw new LiveUnavailableError()
        return deps.homeCopies.choose(resolveLiveActor(headers), params.id, body)
      },
      {
        params: idParams,
        body: t.Object(
          {
            itemId: t.String({ minLength: 1, maxLength: 64 }),
            termsVersion: t.String({ minLength: 1, maxLength: 80 }),
            accepted: t.Boolean(),
          },
          { additionalProperties: false },
        ),
      },
    )
    .post(
      '/enrollments/:id/recording-consent',
      ({ headers, params, body }) =>
        deps.live.decideRecordingConsent(resolveLiveActor(headers), params.id, body),
      {
        params: idParams,
        body: t.Object(
          {
            granted: t.Boolean(),
            termsVersion: t.String({ minLength: 1, maxLength: 80 }),
            policy: t.Object(
              {
                purpose: t.Literal('cohort_replay'),
                retentionDays: t.Integer({ minimum: 1, maximum: 90 }),
              },
              { additionalProperties: false },
            ),
          },
          { additionalProperties: false },
        ),
      },
    )

  const admin = new Elysia({ prefix: '/members/admin/live' })
    .onTransform(guard)
    .onBeforeHandle(({ headers, request }) => {
      requireAdmin(headers, deps.requireAdminEnabled)
      assertNoLiveSupportWrite(headers, request.method)
      if (
        request.method !== 'GET' &&
        !/^\/members\/admin\/live\/(sessions\/[\da-f-]+\/(recording\/publish|occurrences)|occurrences\/[\da-f-]+\/recording\/vimeo)$/.test(
          new URL(request.url).pathname,
        ) &&
        !['superadmin', 'admin'].includes(headers['x-auth-user-role'] ?? '')
      )
        throw new ForbiddenError('Configuração disponível apenas para administradores.')
    })
    .get(
      '/catalog',
      ({ headers, query }) => deps.live.catalog(resolveLiveActor(headers), 'admin', query),
      { query: catalogQuery },
    )
    .post(
      '/courses/:courseId/cohorts',
      ({ headers, params, body, set }) => {
        set.status = 201
        return deps.live.createCohort(resolveLiveActor(headers), params.courseId, body)
      },
      {
        params: t.Object({ courseId: uuid() }),
        body: t.Object({
          title: t.String({ minLength: 1, maxLength: 160 }),
          timeZone: t.String({ minLength: 1, maxLength: 100 }),
          // The ceiling of each delivery mode is the service's (`LIVE_CAPACITY_LIMITS`).
          capacity: integer(1, LIVE_MAX_CAPACITY),
          deliveryMode: t.Optional(t.Union([t.Literal('online_live'), t.Literal('onsite')])),
          recordingPolicy: t.Optional(recordingPolicy),
          // Venda às famílias: o preço por encontro (a régua é do Core).
          sale: t.Optional(t.Union([t.Null(), saleBody])),
          accessDays: integer(1, 366),
          teacherIds,
          teacherNames: t.Optional(teacherNames),
          // Live course: one interval per PUBLISHED lesson, in the course order. Recorded course
          // marked for cohorts: each interval names its lesson (`lessonId`), a subset in order.
          schedule: t.Array(
            t.Object({
              startsAt: t.String({ format: 'date-time' }),
              endsAt: t.String({ format: 'date-time' }),
              lessonId: t.Optional(uuid()),
              // O recorte do encontro (plano de conteúdo); ausente = todas as partes obrigatórias.
              parts: t.Optional(t.Union([t.Null(), contentPlanParts])),
            }),
            { minItems: 1, maxItems: 24 },
          ),
        }),
      },
    )
    .patch(
      '/cohorts/:id',
      ({ headers, params, body }) =>
        deps.live.updateCohort(resolveLiveActor(headers), params.id, body),
      {
        params: idParams,
        body: t.Object({
          status: t.Optional(status),
          teacherIds: t.Optional(teacherIds),
          teacherNames: t.Optional(teacherNames),
          recordingPolicy: t.Optional(recordingPolicy),
          // Venda às famílias: o preço por encontro (a régua é do Core).
          sale: t.Optional(t.Union([t.Null(), saleBody])),
          // As ações de cada pessoa da equipe; a régua completa é do Core.
          educatorScopes: t.Optional(
            t.Union([
              t.Null(),
              t.Record(
                uuid(),
                t.Object({
                  role: t.Union([t.Literal('professor'), t.Literal('tutor'), t.Literal('monitor')]),
                  actions: t.Array(
                    t.Union([
                      t.Literal('conduct'),
                      t.Literal('assist'),
                      t.Literal('review_recording'),
                    ]),
                    { minItems: 1, maxItems: 3 },
                  ),
                  validUntil: t.Union([t.Null(), t.String({ format: 'date-time' })]),
                }),
              ),
            ]),
          ),
        }),
      },
    )
    .get(
      '/cohorts/:id/enrollments',
      ({ headers, params }) => deps.live.enrollments(resolveLiveActor(headers), params.id),
      { params: idParams },
    )
    // A troca excepcional de um lugar da turma exclusiva depois do início (só a administração).
    .post(
      '/cohorts/:id/group/slots/:slotId/recover',
      ({ headers, params, body }) =>
        deps.live.recoverGroupSlot(
          resolveLiveActor(headers),
          params.id,
          params.slotId,
          body.reason,
        ),
      {
        params: t.Object({ id: uuid(), slotId: uuid() }),
        body: t.Object({ reason: t.String({ minLength: 1, maxLength: 600 }) }),
      },
    )
    .post(
      '/cohorts/:id/enrollments',
      ({ headers, params, body, set }) => {
        set.status = 201
        return deps.live.enroll(resolveLiveActor(headers), params.id, body)
      },
      {
        params: idParams,
        body: t.Object({
          accountId: uuid(),
          learnerId: t.Union([uuid(), t.Null()]),
          learnerName: t.String({ minLength: 1, maxLength: 100 }),
        }),
      },
    )
    .post(
      '/enrollments/:id/revoke',
      ({ headers, params }) => deps.live.revoke(resolveLiveActor(headers), params.id),
      { params: idParams },
    )
    .post(
      '/enrollments/:id/assign',
      ({ headers, params, body }) =>
        deps.live.assignLearner(resolveLiveActor(headers), params.id, body.learnerId),
      { params: idParams, body: t.Object({ learnerId: uuid() }) },
    )
    .post(
      '/sessions/:id/recording/publish',
      ({ headers, params, body }) =>
        deps.live.publishRecording(
          resolveLiveActor(headers),
          params.id,
          body.expectedVersion,
          body.published,
          body.occurrenceId,
        ),
      {
        params: idParams,
        body: t.Object({
          expectedVersion: integer(0, Number.MAX_SAFE_INTEGER),
          published: t.Boolean(),
          occurrenceId: t.Optional(uuid()),
        }),
      },
    )
    .get(
      '/occurrences/:id/recording/source',
      ({ headers, params }) => deps.live.recordingSource(resolveLiveActor(headers), params.id),
      { params: idParams },
    )
    .get(
      '/occurrences/:id/recording/vimeo',
      ({ headers, params }) => deps.live.recordingVimeo(resolveLiveActor(headers), params.id),
      { params: idParams },
    )
    .put(
      '/occurrences/:id/recording/vimeo',
      ({ headers, params, body }) =>
        deps.live.setRecordingVimeo(resolveLiveActor(headers), params.id, body),
      {
        params: idParams,
        body: t.Object({
          videoId: t.String({ pattern: '^[0-9]{1,20}$' }),
          embedUrl: t.String({ minLength: 1, maxLength: 300 }),
          status: t.Union([t.Literal('processing'), t.Literal('ready'), t.Literal('failed')]),
        }),
      },
    )
    // Plano de conteúdo do encontro: a equipe da turma lê; só a administração revisa (auditado).
    .get(
      '/sessions/:id/content-plan',
      ({ headers, params }) => deps.live.contentPlan(resolveLiveActor(headers), params.id),
      { params: idParams },
    )
    .post(
      '/sessions/:id/content-plan',
      ({ headers, params, body }) =>
        deps.live.setContentPlan(resolveLiveActor(headers), params.id, body.parts),
      { params: idParams, body: t.Object({ parts: t.Union([t.Null(), contentPlanParts]) }) },
    )
    .post(
      '/sessions/:id/occurrences',
      ({ headers, params, body }) =>
        deps.live.replaceOccurrence(resolveLiveActor(headers), params.id, body),
      {
        params: idParams,
        body: t.Object({
          expectedVersion: integer(1, Number.MAX_SAFE_INTEGER),
          startsAt: t.String({ format: 'date-time' }),
          endsAt: t.String({ format: 'date-time' }),
          extendAccessUntil: t.Optional(t.String({ format: 'date-time' })),
        }),
      },
    )

  return new Elysia().use(student).use(parents).use(admin)
}
