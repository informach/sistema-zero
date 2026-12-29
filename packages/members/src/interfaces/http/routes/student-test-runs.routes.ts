import { UnauthorizedError } from '@sistemazero/core/http'
import {
  STUDENT_TEST_RUN_RECENT_DAYS,
  StudentTestRunInputSchema,
} from '@sistemazero/core/studio/student-test-runs'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { StudentTestRunsService } from '../../../application/creations/student-test-runs.service'
import { assertInternalCaller } from '../auth'
import { ownPersonaActor, ownPersonaReadActor } from '../own-persona-actor'

export interface StudentTestRunsRoutesDeps {
  runs: Pick<StudentTestRunsService, 'save' | 'failing' | 'latest'>
  clock: () => Date
  internalToken?: string
}

/**
 * O último resultado dos casos de teste de cada projeto (proposta visual do Arquiteto): o Estúdio
 * grava ao fim de cada rodada; o Início lê os que falharam e o envio lê o do projeto. Só o dono.
 */
export function studentTestRunsRoutes(deps: StudentTestRunsRoutesDeps) {
  return new Elysia({ prefix: '/members/studio/student-test-runs' })
    .onTransform(({ headers, set }) => {
      if (!deps.internalToken?.trim())
        throw new UnauthorizedError('Origem interna não configurada.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .put(
      '',
      async ({ headers, body }) => {
        await deps.runs.save(ownPersonaActor(headers), body)
        return { saved: true }
      },
      { body: StudentTestRunInputSchema },
    )
    .get('/failing', async ({ headers }) => {
      const since = new Date(deps.clock().getTime() - STUDENT_TEST_RUN_RECENT_DAYS * 86_400_000)
      return deps.runs.failing(ownPersonaReadActor(headers), since, 3)
    })
    .get(
      '/projects/:projectId',
      async ({ headers, params }) => ({
        run: await deps.runs.latest(ownPersonaReadActor(headers), params.projectId),
      }),
      { params: z.strictObject({ projectId: z.string().min(1).max(80) }) },
    )
}
