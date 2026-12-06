import { Elysia, t } from 'elysia'
import type { SchoolContentService } from '../../../application/school-content/school-content.service'
import type { SchoolWorkshopContentService } from '../../../application/school-content/school-workshop-content.service'
import { assertInternalCaller } from '../auth'

const UNAVAILABLE = {
  error: {
    code: 'SCHOOL_CONTENT_UNAVAILABLE',
    message: 'O conteúdo da escola não está disponível.',
  },
}
const FORBIDDEN_CONSUMER = { error: { code: 'FORBIDDEN', message: 'Consumidor não permitido.' } }

// Todo campo do fio PRECISA estar declarado: campo não declarado o Elysia apaga em silêncio (lição
// do lote 5), e a régua do core nunca o veria. A forma de cada um é conferida pelo core.
const ResolveBody = t.Object({
  kind: t.Optional(t.Unknown()),
  lessonId: t.Optional(t.Unknown()),
  activityId: t.Optional(t.Unknown()),
})
const AttemptsBody = t.Object({
  institutionId: t.Optional(t.Unknown()),
  assignmentId: t.Optional(t.Unknown()),
  profileIds: t.Optional(t.Unknown()),
})

export interface SchoolContentRoutesDeps {
  /** Token interno do gateway (defesa em profundidade). Vazio em dev → checagem desligada. */
  internalToken?: string
  /** Sem o serviço montado, as rotas respondem 424 (como os conjuntos de aulas). */
  service?: SchoolContentService
  /** Oficinas da escola E-3: os cursos que a escola pode escolher. */
  workshops?: SchoolWorkshopContentService
}

/**
 * Sistema Zero Escola, lote E4 (04/12/2026): as leituras do serviço das escolas para a atividade da
 * escola. Só o consumidor `institutions` (o `x-consumer-id` que a borda re-injeta depois do HMAC) com
 * o token interno configurado; senão 403. Respostas `private, no-store`. O token é conferido no
 * `onTransform`, antes da validação (401 antes de 400).
 *
 * - `POST /members/internal/school-content/resolve` `{kind, lessonId | activityId}`: a aula da
 *   Jornada com a revisão publicada do curso, ou a atividade da biblioteca com a revisão de agora
 *   (200 `{content}`; 404 `SCHOOL_CONTENT_NOT_FOUND`; 409 `SCHOOL_CONTENT_UNAVAILABLE` na aula de
 *   curso sem as evidências da aula, que não é Kids, das crianças, gravado).
 * - `POST /members/internal/school-content/attempts` `{institutionId, assignmentId, profileIds}`: a
 *   tentativa mais nova de cada perfil (até 60) com a origem `institution_assignment` da atividade
 *   (200 `{attempts}`).
 * - Oficinas da escola E-3: `GET /members/internal/school-content/workshop-courses` (200
 *   `{courses}`: os cursos ao vivo das crianças, publicados, com os formatos possíveis) e
 *   `GET …/workshop-courses/:courseId` (200 `{course}`, `null` quando não está apto).
 */
export function schoolContentRoutes(deps: SchoolContentRoutesDeps) {
  const institutionsOnly = (consumer: string | undefined) =>
    Boolean(deps.internalToken) && consumer === 'institutions'
  return new Elysia({ prefix: '/members/internal/school-content' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .post(
      '/resolve',
      async ({ headers, body, set }) => {
        if (!institutionsOnly(headers['x-consumer-id'])) {
          set.status = 403
          return FORBIDDEN_CONSUMER
        }
        if (!deps.service) {
          set.status = 424
          return UNAVAILABLE
        }
        return deps.service.resolve(body)
      },
      { body: ResolveBody },
    )
    .post(
      '/attempts',
      async ({ headers, body, set }) => {
        if (!institutionsOnly(headers['x-consumer-id'])) {
          set.status = 403
          return FORBIDDEN_CONSUMER
        }
        if (!deps.service) {
          set.status = 424
          return UNAVAILABLE
        }
        return deps.service.attempts(body)
      },
      { body: AttemptsBody },
    )
    .get('/workshop-courses', async ({ headers, set }) => {
      if (!institutionsOnly(headers['x-consumer-id'])) {
        set.status = 403
        return FORBIDDEN_CONSUMER
      }
      if (!deps.workshops) {
        set.status = 424
        return UNAVAILABLE
      }
      return deps.workshops.courses()
    })
    .get(
      '/workshop-courses/:courseId',
      async ({ headers, params, set }) => {
        if (!institutionsOnly(headers['x-consumer-id'])) {
          set.status = 403
          return FORBIDDEN_CONSUMER
        }
        if (!deps.workshops) {
          set.status = 424
          return UNAVAILABLE
        }
        return deps.workshops.course(params.courseId.toLowerCase())
      },
      { params: t.Object({ courseId: t.String({ format: 'uuid' }) }) },
    )
}
