import { Elysia, t } from 'elysia'
import type { InstitutionSchoolAccessService } from '../../application/institution-school-access.service'
import type { InstitutionSchoolActivitiesService } from '../../application/institution-school-activities.service'
import { SchoolNotFoundError } from '../../domain/school'
import { assertInternalCaller, requireInternalConsumer, schoolActor, schoolStudent } from './auth'

const uuid = t.String({ format: 'uuid' })
const id = t.String({ maxLength: 64 })
const classParams = t.Object({ institutionId: uuid, classId: uuid })
const spaceParams = t.Object({ institutionId: uuid })
const deviceParams = t.Object({ institutionId: uuid, deviceId: uuid })
const activityParams = t.Object({ activityId: uuid })
// A régua de cada campo é a do serviço, a do core e a do Auth (a frase vai no 400): aqui só a forma.
const printBody = t.Optional(t.Object({ enrollmentIds: t.Optional(t.Array(id, { maxItems: 40 })) }))
const deviceCodeBody = t.Object({
  label: t.String({ maxLength: 80 }),
  location: t.Optional(t.Nullable(t.String({ maxLength: 120 }))),
})
const pageQuery = t.Object({
  cursor: t.Optional(t.String({ maxLength: 200 })),
  limit: t.Optional(t.String({ maxLength: 10 })),
})
// Lote K: `kind: 'ajuda'` é o "Chamar a professora" (o texto é opcional; a parte da aula vai junto).
const messageBody = t.Object({
  body: t.Optional(t.String({ maxLength: 6000 })),
  kind: t.Optional(t.String({ maxLength: 20 })),
  part: t.Optional(t.String({ maxLength: 400 })),
})
const recipientBody = t.Object({ institutionId: uuid, profileId: uuid, activityId: uuid })
const lessonAssignmentBody = t.Object({ institutionId: uuid, profileId: uuid, lessonId: uuid })
const emptyBody = t.Optional(t.Object({}))

/**
 * E5 (Sistema Zero Escola): bilhetes, crachás e tablets da escola, no espaço da escola (prefixo
 * `/institutions/space/:institutionId/school`), todas pelo gateway, com o `x-internal-token` e
 * `private, no-store`. Os códigos aparecem só nestas respostas (para imprimir) e nunca no log.
 *
 * - `POST /classes/:classId/tickets` `{enrollmentIds?}` (G10): os bilhetes das famílias, cada um troca
 *   o anterior. Gestão e coordenação.
 * - `POST /classes/:classId/badges` `{enrollmentIds?}` (G10): os crachás, cada um troca o anterior e
 *   vale o ano letivo da turma. Gestão e coordenação.
 * - `GET /devices` (G11): os tablets e a situação. Gestão e coordenação.
 * - `POST /devices/codes` `{label, location?}` (201): o código de 10 minutos para preparar um tablet.
 *   Quem trabalha na escola (gestão, coordenação ou professor), com o vínculo em vigor.
 * - `POST /devices/:deviceId/revoke`: desliga o tablet perdido ou trocado. Gestão e coordenação.
 */
export function schoolAccessRoutes(deps: {
  access: InstitutionSchoolAccessService
  internalToken?: string
}) {
  return new Elysia({ prefix: '/institutions/space' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .post(
      '/:institutionId/school/classes/:classId/tickets',
      ({ params, headers, body }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return deps.access.tickets(institutionId, params.classId, body ?? {}, actor)
      },
      { params: classParams, body: printBody },
    )
    .post(
      '/:institutionId/school/classes/:classId/badges',
      ({ params, headers, body }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return deps.access.badges(institutionId, params.classId, body ?? {}, actor)
      },
      { params: classParams, body: printBody },
    )
    .get(
      '/:institutionId/school/devices',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.access.devices(institutionId, schoolActor(headers, institutionId))
      },
      { params: spaceParams },
    )
    .post(
      '/:institutionId/school/devices/codes',
      async ({ params, headers, body, set }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        const result = await deps.access.deviceCode(institutionId, body, actor)
        set.status = 201
        return result
      },
      { params: spaceParams, body: deviceCodeBody },
    )
    .post(
      '/:institutionId/school/devices/:deviceId/revoke',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return deps.access.revokeDevice(institutionId, params.deviceId, actor)
      },
      { params: deviceParams, body: emptyBody },
    )
}

/**
 * E5: as rotas do aluno no tablet da escola (prefixo `/institutions/school-student`), pela sessão do
 * crachá (a borda conferiu no Auth e só deixa a sessão da escola chegar aqui). A escola é a da claim,
 * nunca a da URL; o perfil é o do `sub`. Quando o perfil ainda não está na matrícula (a família ligou
 * o perfil que já tinha), o serviço pergunta ao Auth e corrige a matrícula, uma vez por pedido.
 *
 * - `GET /activities` (K7 "Da escola", K3): as atividades abertas que o aluno recebeu.
 * - `POST /activities/:activityId/open` (K3): a instrução de agora; a versão vista fica guardada.
 * - `GET /activities/:activityId/thread?cursor=&limit=` (K4): os recados; abrir marca os da professora.
 * - `POST /activities/:activityId/messages` `{body}` (201, K4): o recado do aluno (atividade aberta).
 *   Lote K: `{kind: 'ajuda', body?, part?}` é o "Chamar a professora" (K3), na conversa da própria
 *   atividade; chamar de novo antes de a professora ler devolve o mesmo chamado (200).
 */
export function schoolStudentRoutes(deps: {
  access: InstitutionSchoolAccessService
  activities: InstitutionSchoolActivitiesService
  internalToken?: string
}) {
  /**
   * Na falta da matrícula do perfil (o 404 do serviço), corrige pelo Auth e tenta de novo uma vez.
   * A matrícula encontrada nunca chama o Auth, nem quando a lista vem vazia.
   */
  async function withProfile<T>(
    student: { institutionId: string; profileId: string },
    work: () => Promise<T>,
  ): Promise<T> {
    try {
      return await work()
    } catch (error) {
      if (!(error instanceof SchoolNotFoundError)) throw error
      if (!(await deps.access.syncStudentProfile(student.institutionId, student.profileId)))
        throw error
      return work()
    }
  }
  return new Elysia({ prefix: '/institutions/school-student' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .get('/activities', async ({ headers }) => {
      const student = schoolStudent(headers)
      // Sem matrícula nesta escola nem depois da correção: a lista vazia (como antes).
      const activities = await withProfile(student, () =>
        deps.activities.studentActivities(student.institutionId, student.profileId),
      ).catch((error: unknown) => {
        if (error instanceof SchoolNotFoundError) return []
        throw error
      })
      return { activities }
    })
    .post(
      '/activities/:activityId/open',
      ({ headers, params }) => {
        const student = schoolStudent(headers)
        return withProfile(student, () =>
          deps.activities.studentOpen(student.institutionId, student.profileId, params.activityId),
        )
      },
      { params: activityParams, body: emptyBody },
    )
    .get(
      '/activities/:activityId/thread',
      ({ headers, params, query }) => {
        const student = schoolStudent(headers)
        return withProfile(student, () =>
          deps.activities.studentThread(
            student.institutionId,
            student.profileId,
            params.activityId,
            query,
          ),
        )
      },
      { params: activityParams, query: pageQuery },
    )
    .post(
      '/activities/:activityId/messages',
      async ({ headers, params, body, set }) => {
        const student = schoolStudent(headers)
        if (body.kind === 'ajuda') {
          const help = await withProfile(student, () =>
            deps.activities.studentHelp(
              student.institutionId,
              student.profileId,
              params.activityId,
              body,
            ),
          )
          set.status = help.created ? 201 : 200
          return help.message
        }
        const message = await withProfile(student, () =>
          deps.activities.studentSend(
            student.institutionId,
            student.profileId,
            params.activityId,
            body,
          ),
        )
        set.status = 201
        return message
      },
      { params: activityParams, body: messageBody },
    )
}

/**
 * Lote K: a rota interna do Members (`POST /institutions/internal/school-student/recipient`, só o
 * consumidor HMAC `members`, com o token interno). Antes de gravar a tentativa da escola na atividade
 * da biblioteca (sem conta nem família), o Members confirma quem recebeu: a matrícula ativa do perfil
 * da sessão do crachá nesta escola, o `recipientId` e a revisão presa. O perfil que ainda não está na
 * matrícula é corrigido pelo Auth uma vez, como nas rotas do aluno.
 */
export function schoolStudentInternalRoutes(deps: {
  access: InstitutionSchoolAccessService
  activities: InstitutionSchoolActivitiesService
  internalToken?: string
}) {
  return (
    new Elysia({ prefix: '/institutions/internal/school-student' })
      .onTransform(({ headers, set }) => {
        requireInternalConsumer(headers, 'members', deps.internalToken)
        set.headers['cache-control'] = 'private, no-store'
      })
      .post(
        '/recipient',
        async ({ body }) => {
          const institutionId = body.institutionId.toLowerCase()
          const profileId = body.profileId.toLowerCase()
          try {
            return await deps.activities.studentRecipient(body)
          } catch (error) {
            if (!(error instanceof SchoolNotFoundError)) throw error
            if (!(await deps.access.syncStudentProfile(institutionId, profileId))) throw error
            return deps.activities.studentRecipient(body)
          }
        },
        { body: recipientBody },
      )
      // Revisão do C2: a aula da Jornada que a professora mandou abre fora da sequência no tablet. O
      // Members pergunta antes de manter a trava; a resposta é só sim (com o id) ou não, sempre 200.
      // O perfil fora da matrícula é corrigido pelo Auth uma vez, como em quem recebeu.
      .post(
        '/lesson-assignment',
        async ({ body }) => {
          const institutionId = body.institutionId.toLowerCase()
          const profileId = body.profileId.toLowerCase()
          const ask = async () => {
            try {
              return await deps.activities.studentLessonAssignment(body)
            } catch (error) {
              if (error instanceof SchoolNotFoundError) return null
              throw error
            }
          }
          const first = await ask()
          if (first) return first
          const again = (await deps.access.syncStudentProfile(institutionId, profileId))
            ? await ask()
            : null
          return again ?? { assigned: false, assignmentId: null }
        },
        { body: lessonAssignmentBody },
      )
  )
}
