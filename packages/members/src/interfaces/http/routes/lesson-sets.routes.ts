import { Elysia } from 'elysia'
import type { LessonEvidenceService } from '../../../application/lesson-sets/lesson-evidence.service'
import type { LessonSetAdminService } from '../../../application/lesson-sets/lesson-set-admin.service'
import type { LessonSetCatalogService } from '../../../application/lesson-sets/lesson-set-catalog.service'
import { assertInternalCaller, requireAdmin, resolveUserId } from '../auth'
import {
  IdParams,
  LessonEvidenceBody,
  LessonSetCreateBody,
  LessonSetListQuery,
  LessonSetUpdateBody,
} from '../dtos'

export interface LessonSetsRoutesDeps {
  requireAdminEnabled: boolean
  /** Token interno do gateway (defesa em profundidade). Vazio em dev → checagem desligada. */
  internalToken?: string
  /** Sem os repositórios montados, as rotas respondem 424 (como `skills/coverage`). */
  admin?: LessonSetAdminService
  catalog?: LessonSetCatalogService
  evidence?: LessonEvidenceService
}

const UNAVAILABLE = {
  error: {
    code: 'LESSON_SETS_UNAVAILABLE',
    message: 'Os conjuntos de aulas não estão disponíveis.',
  },
}
const FORBIDDEN_CONSUMER = { error: { code: 'FORBIDDEN', message: 'Consumidor não permitido.' } }

/**
 * Os conjuntos de aulas e as evidências de vários perfis (Famílias e Escolas, lote 18; contrato
 * `docs/familias-e-escolas/contratos/lote-18-tarefas.md`, seções 2.6 e 3). Todas exigem o
 * `x-internal-token` (o `onTransform`, antes da validação: 401 antes de 400).
 * - **Autoria (equipe):** `requireAdmin`; quem separa leitura (`TEAM_ROLES`) de escrita
 *   (`TEAM_ADMIN_ROLES`) é a borda (`members-admin-lesson-sets-read|write`).
 * - **Leituras do `institutions`:** token interno configurado e `x-consumer-id === 'institutions'`
 *   (que a borda re-injeta depois do HMAC), senão 403. Respostas `private, no-store`. Lote 19: os
 *   campos `timelineSince`/`skillsSince` das evidências. E1 do Sistema Zero Escola (04/12/2026): o
 *   `POST /internal/journey-levels` (o posto guardado, da área de clínica e parceira) saiu.
 * O literal `courses` vem antes do `:id`, e o `:id` é conferido como uuid.
 */
export function lessonSetsRoutes(deps: LessonSetsRoutesDeps) {
  const institutionsOnly = (consumer: string | undefined) =>
    Boolean(deps.internalToken) && consumer === 'institutions'
  return new Elysia({ prefix: '/members' })
    .onTransform(({ headers }) =>
      assertInternalCaller(headers['x-internal-token'], deps.internalToken),
    )
    .get(
      '/admin/lesson-sets',
      async ({ headers, query, set }) => {
        requireAdmin(headers, deps.requireAdminEnabled)
        if (!deps.admin) {
          set.status = 424
          return UNAVAILABLE
        }
        const filter: Parameters<LessonSetAdminService['list']>[0] = {}
        if (query.courseId) filter.courseId = query.courseId.toLowerCase()
        if (query.status) filter.status = query.status
        return { sets: await deps.admin.list(filter) }
      },
      { query: LessonSetListQuery },
    )
    .get('/admin/lesson-sets/courses', async ({ headers, set }) => {
      requireAdmin(headers, deps.requireAdminEnabled)
      if (!deps.admin) {
        set.status = 424
        return UNAVAILABLE
      }
      return { courses: await deps.admin.courses() }
    })
    .get(
      '/admin/lesson-sets/:id',
      async ({ headers, params, set }) => {
        requireAdmin(headers, deps.requireAdminEnabled)
        if (!deps.admin) {
          set.status = 424
          return UNAVAILABLE
        }
        return { set: await deps.admin.get(params.id.toLowerCase()) }
      },
      { params: IdParams },
    )
    .post(
      '/admin/lesson-sets',
      async ({ headers, body, set }) => {
        requireAdmin(headers, deps.requireAdminEnabled)
        if (!deps.admin) {
          set.status = 424
          return UNAVAILABLE
        }
        const created = await deps.admin.create(body, resolveUserId(headers))
        set.status = 201
        return { set: created }
      },
      { body: LessonSetCreateBody },
    )
    .patch(
      '/admin/lesson-sets/:id',
      async ({ headers, params, body, set }) => {
        requireAdmin(headers, deps.requireAdminEnabled)
        if (!deps.admin) {
          set.status = 424
          return UNAVAILABLE
        }
        return {
          set: await deps.admin.update(params.id.toLowerCase(), body, resolveUserId(headers)),
        }
      },
      { params: IdParams, body: LessonSetUpdateBody },
    )
    .delete(
      '/admin/lesson-sets/:id',
      async ({ headers, params, set }) => {
        requireAdmin(headers, deps.requireAdminEnabled)
        if (!deps.admin) {
          set.status = 424
          return UNAVAILABLE
        }
        await deps.admin.remove(params.id.toLowerCase())
        set.status = 204
      },
      { params: IdParams },
    )
    .get('/internal/lesson-sets', async ({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (!institutionsOnly(headers['x-consumer-id'])) {
        set.status = 403
        return FORBIDDEN_CONSUMER
      }
      if (!deps.catalog) {
        set.status = 424
        return UNAVAILABLE
      }
      return { sets: await deps.catalog.usable() }
    })
    .get(
      '/internal/lesson-sets/:id',
      async ({ headers, params, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        if (!institutionsOnly(headers['x-consumer-id'])) {
          set.status = 403
          return FORBIDDEN_CONSUMER
        }
        if (!deps.catalog) {
          set.status = 424
          return UNAVAILABLE
        }
        return deps.catalog.get(params.id.toLowerCase())
      },
      { params: IdParams },
    )
    .post(
      '/internal/lesson-evidence',
      async ({ headers, body, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        if (!institutionsOnly(headers['x-consumer-id'])) {
          set.status = 403
          return FORBIDDEN_CONSUMER
        }
        if (!deps.evidence) {
          set.status = 424
          return UNAVAILABLE
        }
        return deps.evidence.read(body)
      },
      { body: LessonEvidenceBody },
    )
}
