import { ForbiddenError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { SchoolWallService } from '../../../application/institution-walls/school-wall.service'
import { assertInternalCaller } from '../auth'

export interface SchoolWallRoutesDeps {
  walls: SchoolWallService
  /** Token interno do gateway (defesa em profundidade). */
  internalToken?: string
}

/** O consumidor HMAC que a borda re-injeta depois de autenticar o serviço das escolas. */
const INSTITUTIONS_CONSUMER = 'institutions'

/**
 * C4 (Sistema Zero Escola, S03): o mural da escola, só para o serviço das escolas
 * (`/hub/internal/school-wall/*`, POST). A borda autentica o HMAC do consumidor `institutions`,
 * re-injeta o `x-consumer-id` e o `x-internal-token`. Nenhuma sessão de pessoa chega aqui: os
 * cabeçalhos de identidade da borda (`x-auth-*`) e o `authorization` são recusados.
 *
 * - `POST /submit`: o envio do aluno, com a fonte já conferida no Members.
 * - `POST /query`: os envios dos autores que a autoridade de agora alcança.
 * - `POST /count`: quantos envios cada um desses autores tem (a conta exata do P1 e do P2).
 * - `POST /decide`: aprovar, não aprovar ou tirar do mural, presos à revisão e à impressão.
 * - `POST /withdraw`: o próprio aluno tira o envio vivo.
 */
export function schoolWallRoutes(deps: SchoolWallRoutesDeps) {
  return new Elysia({ prefix: '/hub/internal/school-wall' })
    .onBeforeHandle(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      if (headers['x-consumer-id'] !== INSTITUTIONS_CONSUMER)
        throw new ForbiddenError('Consumidor não permitido.')
      if (
        headers.authorization !== undefined ||
        Object.keys(headers).some((name) => name.toLowerCase().startsWith('x-auth-'))
      )
        throw new ForbiddenError('Use somente a consulta interna do serviço das escolas.')
      set.headers['cache-control'] = 'private, no-store'
    })
    .post('/submit', async ({ body, set }) => {
      const result = await deps.walls.submit(body)
      set.status = result.created ? 201 : 200
      return result
    })
    .post('/query', ({ body }) => deps.walls.query(body))
    .post('/count', ({ body }) => deps.walls.count(body))
    .post('/decide', async ({ body }) => ({ post: await deps.walls.decide(body) }))
    .post('/withdraw', async ({ body }) => ({ post: await deps.walls.withdraw(body) }))
}
