import { LearnerRemovalPeerRequestSchema } from '@sistemazero/core/account-removal/learner'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { ServicoDaExclusaoDaCrianca } from '../../application/exclusao-da-crianca'
import { exigirGateway } from './identidade'

/**
 * Exclusão definitiva do perfil da criança: só o trabalhador do Auth, S2S direto, com o token
 * interno; nunca uma sessão de pessoa. Sem o token configurado, a rota recusa tudo.
 */
export function rotasDaExclusaoDaCrianca(deps: {
  exclusao: ServicoDaExclusaoDaCrianca
  tokenInterno: string
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (!deps.tokenInterno.trim()) throw new UnauthorizedError('Exclusão indisponível.')
      if (headers.authorization || Object.keys(headers).some((nome) => nome.startsWith('x-auth-')))
        throw new UnauthorizedError('Origem interna inválida.')
      exigirGateway(headers['x-internal-token'], deps.tokenInterno)
    })
    .post('/arquipelago/internal/learner-removal/peer', ({ body }) => deps.exclusao.apagar(body), {
      body: LearnerRemovalPeerRequestSchema.unwrap(),
    })
}
