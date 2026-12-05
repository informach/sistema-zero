import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { SCHOOL_TEACHING_LESSONS_MAX } from '@sistemazero/core/institutions'
import { Elysia, t } from 'elysia'
import type { SchoolTeachingService } from '../../../application/school-teaching/school-teaching.service'
import { assertInternalCaller, resolveCourseSession } from '../auth'

/**
 * A régua das leituras da equipe da escola no app Escola (A2 e A3): só a sessão do app Escola com
 * vínculo de equipe com uma escola (os cabeçalhos que só a borda injeta, `x-auth-app` e
 * `x-auth-institutions`), da conta adulta. A sessão de perfil, a do Kids, a de outro app e a de
 * suporte (`x-auth-impersonator-id` ou o modo de impersonação) recebem 403. Devolve a conta de quem
 * pede (a Jornada do professor é a progressão dela).
 */
export function assertSchoolStaffSession(headers: Record<string, string | undefined>): string {
  const userId = headers['x-auth-user-id']
  if (!userId) throw new UnauthorizedError('Autenticação necessária')
  if (
    headers['x-auth-impersonator-id'] !== undefined ||
    headers['x-auth-impersonation-mode'] !== undefined
  )
    throw new ForbiddenError('A sessão de suporte não lê os relatórios da escola.')
  const session = resolveCourseSession(headers)
  if (
    session.app !== 'escola' ||
    !session.schoolStaff ||
    session.subjectKind !== 'adult_account' ||
    headers['x-auth-kids-context']
  )
    throw new ForbiddenError('Esta parte é da equipe da escola, no app Escola.')
  return userId.toLowerCase()
}

export interface SchoolTeachingRoutesDeps {
  service: Pick<SchoolTeachingService, 'journey' | 'lessons' | 'library' | 'formation'>
  internalToken?: string
}

/**
 * A3 (Sistema Zero Escola, telas do professor): o que quem dá aula lê no app Escola. Só leitura, com
 * a régua `assertSchoolStaffSession`.
 *
 * - `GET /members/school/journey?level=` (P4): os postos do currículo publicado e o posto pedido,
 *   com os cursos da trilha, a missão, as aulas e as conclusões da própria conta.
 * - `POST /members/school/lessons` `{lessonIds}` (até 20; P1, P4 e P7): o cartão de cada aula.
 * - `GET /members/school/library` (P3): a Biblioteca Escolar publicada e o resumo das atividades.
 * - `GET /members/school/formation` (P9): as trilhas da formação (cursos do destino `escola`).
 */
export function schoolTeachingRoutes(deps: SchoolTeachingRoutesDeps) {
  return new Elysia({ prefix: '/members/school' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/journey',
      ({ headers, query }) => deps.service.journey(assertSchoolStaffSession(headers), query.level),
      {
        query: t.Object(
          { level: t.Optional(t.String({ maxLength: 40, pattern: '^[a-z]+$' })) },
          { additionalProperties: false },
        ),
      },
    )
    .post(
      '/lessons',
      ({ headers, body }) =>
        deps.service.lessons(assertSchoolStaffSession(headers), body.lessonIds),
      {
        body: t.Object(
          {
            lessonIds: t.Array(t.String({ format: 'uuid' }), {
              minItems: 1,
              maxItems: SCHOOL_TEACHING_LESSONS_MAX,
            }),
          },
          { additionalProperties: false },
        ),
      },
    )
    .get('/library', ({ headers }) => {
      assertSchoolStaffSession(headers)
      return deps.service.library()
    })
    .get('/formation', ({ headers }) => deps.service.formation(assertSchoolStaffSession(headers)))
}
