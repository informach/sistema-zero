import { SchoolClassRankingRequestSchema } from '@sistemazero/core/institutions'
import { Elysia } from 'elysia'
import type { ClassRankingService } from '../../../application/class-ranking/class-ranking.service'
import { assertInternalCaller } from '../auth'

/**
 * Trilhas por faixa (G1): `POST /members/internal/class-ranking`, o ranking do mês dos alunos de uma
 * turma. Só o consumidor `institutions` (o `x-consumer-id` que a borda re-injeta depois do HMAC),
 * que já conferiu quem vê, a turma e se a escola ligou o ranking dela. `private, no-store`.
 */
export function classRankingRoutes(deps: {
  internalToken?: string
  service?: Pick<ClassRankingService, 'rank'>
}) {
  return new Elysia({ prefix: '/members/internal/class-ranking' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .post('', async ({ headers, body, set }) => {
      if (!deps.internalToken || headers['x-consumer-id'] !== 'institutions') {
        set.status = 403
        return {
          error: { code: 'FORBIDDEN', message: 'Leitura reservada ao serviço das escolas.' },
        }
      }
      if (!deps.service) {
        set.status = 424
        return {
          error: {
            code: 'CLASS_RANKING_UNAVAILABLE',
            message: 'O ranking da turma não está disponível agora.',
          },
        }
      }
      const parsed = SchoolClassRankingRequestSchema.safeParse(body)
      if (!parsed.success) {
        set.status = 400
        return {
          error: { code: 'VALIDATION_ERROR', message: 'Confira a lista de alunos da turma.' },
        }
      }
      return deps.service.rank(parsed.data.profileIds, parsed.data.viewerProfileId ?? null)
    })
}
