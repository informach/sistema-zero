import { Elysia, t } from 'elysia'
import type { InstitutionSchoolAccessService } from '../../application/institution-school-access.service'
import type { InstitutionSchoolActivitiesService } from '../../application/institution-school-activities.service'
import { UpstreamUnavailableError } from '../../domain/invitation'
import { SchoolInvalidError } from '../../domain/school'
import {
  assertInternalCaller,
  familyAccount,
  familyGuardianSession,
  homeLearner,
  requireInternalConsumer,
  schoolActor,
} from './auth'

const uuid = t.String({ format: 'uuid' })
const id = t.String({ maxLength: 64 })
const spaceParams = t.Object({ institutionId: uuid })
const activityParams = t.Object({ institutionId: uuid, activityId: uuid })
const threadParams = t.Object({ institutionId: uuid, activityId: uuid, enrollmentId: uuid })
const classParams = t.Object({ institutionId: uuid, classId: uuid })
const sessionParams = t.Object({ institutionId: uuid, sessionId: uuid })
const childParams = t.Object({ profileId: uuid })
// A régua de cada campo é a do serviço e a do core (a frase vai no 400 `SCHOOL_INVALID`): aqui só a
// forma. A instrução e o recado passam do teto do core (2.000 caracteres) de propósito: quem passa
// recebe a frase, não o envelope fixo; o teto de verdade é o corpo (16 KB).
const content = t.Object({
  kind: t.String({ maxLength: 40 }),
  lessonId: t.Optional(id),
  activityId: t.Optional(id),
})
const text = t.String({ maxLength: 6000 })
const enrollmentIds = t.Array(id, { maxItems: 60 })
const activityBody = t.Object({
  pedagogicalPlan: t.Optional(t.Unknown()),
  requestId: t.Optional(t.Nullable(id)),
  classId: id,
  content,
  instruction: t.Optional(t.Nullable(text)),
  dueOn: t.Optional(t.Nullable(t.String({ maxLength: 20 }))),
  mayContinueAtHome: t.Optional(t.Boolean()),
  audience: t.Optional(t.String({ maxLength: 20 })),
  enrollmentIds: t.Optional(enrollmentIds),
  open: t.Optional(t.Boolean()),
})
const activityPatchBody = t.Object({
  content: t.Optional(content),
  instruction: t.Optional(text),
  dueOn: t.Optional(t.Nullable(t.String({ maxLength: 20 }))),
  mayContinueAtHome: t.Optional(t.Boolean()),
  audience: t.Optional(t.String({ maxLength: 20 })),
  enrollmentIds: t.Optional(enrollmentIds),
})
const joinersBody = t.Object({ enrollmentIds })
const messageBody = t.Object({ body: text })
const sessionBody = t.Object({
  durationMinutes: t.Optional(t.Number()),
  zappyWindow: t.Optional(t.Boolean()),
  assignmentId: t.Optional(t.Nullable(id)),
})
const sessionPatchBody = t.Object({ zappyWindow: t.Boolean() })
const listQuery = t.Object({
  classId: t.Optional(uuid),
  state: t.Optional(t.String({ maxLength: 20 })),
  cursor: t.Optional(t.String({ maxLength: 1000 })),
  limit: t.Optional(t.String({ maxLength: 10 })),
})
const pageQuery = t.Object({
  cursor: t.Optional(t.String({ maxLength: 1000 })),
  limit: t.Optional(t.String({ maxLength: 10 })),
})
const statusBody = t.Object({
  institutionId: id,
  classId: t.Optional(id),
  profileId: t.Optional(id),
})
const emptyBody = t.Optional(t.Object({}))

/**
 * E4 (Sistema Zero Escola): a atividade da escola, o resultado, os recados e a aula em sala, no
 * espaço da escola (prefixo `/institutions/space/:institutionId/school`), todas pelo gateway, com o
 * `x-internal-token` e `private, no-store`. Quem age vem do vínculo de escola do cabeçalho
 * (`schoolActor`): a professora da turma (`class_teachers`), a gestão e a coordenação. O serviço
 * confere o convite aceito no banco a cada pedido; as escritas recusam o suporte e conferem o vínculo
 * de novo no auth.
 *
 * - `GET /activities?classId=&state=&cursor=&limit=` (P3): as atividades (a professora, só as das
 *   turmas dela), as mais novas primeiro, em páginas.
 * - `POST /activities` (201 criada; 200 com o mesmo `requestId`), `GET` e `PATCH /activities/:id`,
 *   `POST /activities/:id/open` (atribuir), `/close` (encerrar ou descartar) e `/students`
 *   (`{enrollmentIds}`: "enviar para quem entrou depois").
 * - `GET /activities/:id/results?cursor=&limit=` (P7): o que cada aluno fez, em páginas.
 * - `GET /activities/:id/threads/:enrollmentId?cursor=&limit=`, `POST …/messages` `{body}` (201) e
 *   `POST …/read` (P8): a conversa com o aluno.
 * - `GET` e `POST /classes/:classId/session` (201), `PATCH /sessions/:sessionId` `{zappyWindow}` e
 *   `POST /sessions/:sessionId/close` (P6): a aula em sala e a janela do Zappy.
 * - A3: `GET /classes/:classId/students` (P2 e P5): os alunos da turma com a matrícula aberta (a
 *   professora, só nas turmas dela).
 * - Revisão da A3: `GET /attention` (P1): o que pede a atenção de quem dá aula, só nas turmas da
 *   própria pessoa (os recados sem ler e os trabalhos para olhar, por atividade).
 *
 * Fora do espaço: `POST /institutions/internal/class-sessions/status` (só o Members, pelo HMAC da
 * borda: a regra do Zappy do E6) e `GET /institutions/family/children/:profileId/school-messages` (a
 * família lê os recados; o auth confere que o perfil é da conta ou, revisão do lote F, que quem
 * acompanha tem `read_progress` na guarda de agora). As rotas do aluno chegam com a
 * sessão do crachá (E5): o serviço já tem as costuras (`student*`).
 */
function indicatorQuery(request: Request) {
  const params = new URL(request.url).searchParams
  if (new Set(params.keys()).size !== params.size)
    throw new SchoolInvalidError('Filtros repetidos.')
  return Object.fromEntries(params)
}
export function activityRoutes(deps: {
  activities: InstitutionSchoolActivitiesService
  internalToken?: string
  /** Lote F: a correção das matrículas depois do resgate do bilhete (sem ela, 503). */
  access?: Pick<InstitutionSchoolAccessService, 'syncProfileLinks'>
}) {
  const space = new Elysia({ prefix: '/institutions/space' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/:institutionId/school/activities',
      ({ params, headers, query }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.activities.list(institutionId, schoolActor(headers, institutionId), query)
      },
      { params: spaceParams, query: listQuery },
    )
    .get(
      '/:institutionId/school/attention',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.activities.attention(institutionId, schoolActor(headers, institutionId))
      },
      { params: spaceParams },
    )
    .get(
      '/:institutionId/school/classes/:classId/pedagogical-contents',
      ({ params, headers, request }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.activities.pedagogicalIndicatorContents(
          institutionId,
          params.classId.toLowerCase(),
          indicatorQuery(request),
          schoolActor(headers, institutionId),
        )
      },
      {
        params: classParams,
        query: t.Object(
          { q: t.Optional(t.String({ maxLength: 120 })), selected: t.Optional(uuid) },
          { additionalProperties: false },
        ),
      },
    )
    .get(
      '/:institutionId/school/classes/:classId/pedagogical-indicators',
      ({ params, headers, request }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.activities.pedagogicalIndicators(
          institutionId,
          params.classId.toLowerCase(),
          indicatorQuery(request),
          schoolActor(headers, institutionId),
        )
      },
      {
        params: classParams,
        query: t.Object(
          {
            from: t.String({ maxLength: 10 }),
            to: t.String({ maxLength: 10 }),
            band: t.Optional(t.String({ maxLength: 24 })),
            bandBasis: t.Optional(t.String({ maxLength: 24 })),
            area: t.Optional(t.String({ maxLength: 40 })),
            objectiveRef: t.Optional(t.String({ maxLength: 120 })),
            difficulty: t.Optional(t.String({ maxLength: 24 })),
            tool: t.Optional(t.String({ maxLength: 24 })),
            contentId: t.Optional(uuid),
          },
          { additionalProperties: false },
        ),
      },
    )
    .get(
      '/:institutionId/school/classes/:classId/students',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.activities.classStudents(
          institutionId,
          params.classId.toLowerCase(),
          schoolActor(headers, institutionId),
        )
      },
      { params: classParams },
    )
    .post(
      '/:institutionId/school/activities',
      async ({ params, headers, body, set }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        const result = await deps.activities.create(institutionId, body, actor)
        set.status = result.created ? 201 : 200
        return { activity: result.activity }
      },
      { params: spaceParams, body: activityBody },
    )
    .get(
      '/:institutionId/school/activities/:activityId',
      async ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        return {
          activity: await deps.activities.get(
            institutionId,
            params.activityId.toLowerCase(),
            schoolActor(headers, institutionId),
          ),
        }
      },
      { params: activityParams },
    )
    .get(
      '/:institutionId/school/activities/:activityId/threads/:enrollmentId/observations',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.activities.pedagogicalObservations(
          institutionId,
          params.activityId.toLowerCase(),
          params.enrollmentId.toLowerCase(),
          schoolActor(headers, institutionId),
        )
      },
      { params: threadParams },
    )
    .post(
      '/:institutionId/school/activities/:activityId/threads/:enrollmentId/observations',
      ({ params, headers, body }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.activities.savePedagogicalObservation(
          institutionId,
          params.activityId.toLowerCase(),
          params.enrollmentId.toLowerCase(),
          body,
          schoolActor(headers, institutionId, { write: true }),
        )
      },
      { params: threadParams, body: t.Unknown() },
    )
    .get(
      '/:institutionId/school/activities/:activityId/pedagogical-plan',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.activities.pedagogicalPlan(
          institutionId,
          params.activityId.toLowerCase(),
          schoolActor(headers, institutionId),
        )
      },
      { params: activityParams },
    )
    .put(
      '/:institutionId/school/activities/:activityId/pedagogical-plan',
      ({ params, headers, body }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.activities.savePedagogicalPlan(
          institutionId,
          params.activityId.toLowerCase(),
          body,
          schoolActor(headers, institutionId, { write: true }),
        )
      },
      { params: activityParams, body: t.Unknown() },
    )
    .patch(
      '/:institutionId/school/activities/:activityId',
      async ({ params, headers, body }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return {
          activity: await deps.activities.update(
            institutionId,
            params.activityId.toLowerCase(),
            body,
            actor,
          ),
        }
      },
      { params: activityParams, body: activityPatchBody },
    )
    .post(
      '/:institutionId/school/activities/:activityId/open',
      async ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return {
          activity: await deps.activities.open(
            institutionId,
            params.activityId.toLowerCase(),
            actor,
          ),
        }
      },
      { params: activityParams, body: emptyBody },
    )
    .post(
      '/:institutionId/school/activities/:activityId/close',
      async ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return {
          activity: await deps.activities.close(
            institutionId,
            params.activityId.toLowerCase(),
            actor,
          ),
        }
      },
      { params: activityParams, body: emptyBody },
    )
    .post(
      '/:institutionId/school/activities/:activityId/students',
      ({ params, headers, body }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return deps.activities.addStudents(
          institutionId,
          params.activityId.toLowerCase(),
          body,
          actor,
        )
      },
      { params: activityParams, body: joinersBody },
    )
    .get(
      '/:institutionId/school/activities/:activityId/results',
      ({ params, headers, query }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.activities.results(
          institutionId,
          params.activityId.toLowerCase(),
          schoolActor(headers, institutionId),
          query,
        )
      },
      { params: activityParams, query: pageQuery },
    )
    .get(
      '/:institutionId/school/activities/:activityId/threads/:enrollmentId',
      ({ params, headers, query }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.activities.thread(
          institutionId,
          params.activityId.toLowerCase(),
          params.enrollmentId.toLowerCase(),
          schoolActor(headers, institutionId),
          query,
        )
      },
      { params: threadParams, query: pageQuery },
    )
    .post(
      '/:institutionId/school/activities/:activityId/threads/:enrollmentId/messages',
      async ({ params, headers, body, set }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        const message = await deps.activities.sendMessage(
          institutionId,
          params.activityId.toLowerCase(),
          params.enrollmentId.toLowerCase(),
          body,
          actor,
        )
        set.status = 201
        return { message }
      },
      { params: threadParams, body: messageBody },
    )
    .post(
      '/:institutionId/school/activities/:activityId/threads/:enrollmentId/read',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return deps.activities.markThreadRead(
          institutionId,
          params.activityId.toLowerCase(),
          params.enrollmentId.toLowerCase(),
          actor,
        )
      },
      { params: threadParams, body: emptyBody },
    )
    .get(
      '/:institutionId/school/classes/:classId/session',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.activities.currentSession(
          institutionId,
          params.classId.toLowerCase(),
          schoolActor(headers, institutionId),
        )
      },
      { params: classParams },
    )
    .post(
      '/:institutionId/school/classes/:classId/session',
      async ({ params, headers, body, set }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        const session = await deps.activities.openSession(
          institutionId,
          params.classId.toLowerCase(),
          body,
          actor,
        )
        set.status = 201
        return { session }
      },
      { params: classParams, body: sessionBody },
    )
    .patch(
      '/:institutionId/school/sessions/:sessionId',
      async ({ params, headers, body }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return {
          session: await deps.activities.updateSession(
            institutionId,
            params.sessionId.toLowerCase(),
            body,
            actor,
          ),
        }
      },
      { params: sessionParams, body: sessionPatchBody },
    )
    .post(
      '/:institutionId/school/sessions/:sessionId/close',
      async ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return {
          session: await deps.activities.closeSession(
            institutionId,
            params.sessionId.toLowerCase(),
            actor,
          ),
        }
      },
      { params: sessionParams, body: emptyBody },
    )

  // A rota interna do Members (E6): o consumidor e o token conferidos antes de validar o corpo.
  const internal = new Elysia({ prefix: '/institutions/internal' })
    .onTransform(({ headers, set }) => {
      requireInternalConsumer(headers, 'members', deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .post(
      '/class-sessions/status',
      async ({ body }) => ({ status: await deps.activities.classSessionStatus(body) }),
      { body: statusBody },
    )

  // A família lê os recados e a escola do filho (o perfil conferido no auth pelo serviço: a dona ou,
  // revisão do lote F, quem acompanha com `read_progress`). Lote F: a única escrita é a correção das
  // matrículas depois do resgate do bilhete (a dona ou quem acompanha com `organize_activities`, a
  // mesma regra do resgate no Auth; sem sessão de suporte).
  const family = new Elysia({ prefix: '/institutions/family' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/children/:profileId/school-messages',
      async ({ params, headers }) => ({
        threads: await deps.activities.familyThreads(
          familyAccount(headers).userId,
          params.profileId.toLowerCase(),
          familyGuardianSession(headers),
        ),
      }),
      { params: childParams },
    )
    .get(
      '/children/:profileId/school',
      async ({ params, headers }) => ({
        school: await deps.activities.familySchool(
          familyAccount(headers).userId,
          params.profileId.toLowerCase(),
          familyGuardianSession(headers),
        ),
      }),
      { params: childParams },
    )
    .post(
      '/children/:profileId/school-sync',
      async ({ params, headers }) => {
        const { userId } = familyAccount(headers, { write: true })
        const profileId = params.profileId.toLowerCase()
        await deps.activities.assertFamilyChild(userId, profileId, {
          permission: 'organize_activities',
          guardianSessionId: familyGuardianSession(headers),
        })
        if (!deps.access) throw new UpstreamUnavailableError()
        return { changed: await deps.access.syncProfileLinks(profileId) }
      },
      { params: childParams, body: emptyBody },
    )

  // Marco B (B3): o "Para fazer" de casa da própria criança (a sessão do perfil no Kids ou o suporte
  // só leitura). Todas as atividades abertas da escola que ela recebeu, inclusive as só de sala.
  const learner = new Elysia({ prefix: '/institutions/learner' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .get('/school-activities', async ({ headers }) => {
      const { accountId, profileId } = homeLearner(headers)
      return { activities: await deps.activities.learnerHomeActivities(accountId, profileId) }
    })

  return new Elysia().use(space).use(internal).use(family).use(learner)
}
