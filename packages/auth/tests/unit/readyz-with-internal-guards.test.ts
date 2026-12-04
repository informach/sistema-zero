import { describe, expect, test } from 'bun:test'
import { GUARDIAN_SUBJECT_CONTEXT_PATH } from '@sistemazero/core/guardian-subject-context'
import { TEAM_OPERATION_AUTHORITY_PATH } from '@sistemazero/core/team-operations/authority'
import { Elysia } from 'elysia'
import { ReadGuardianSubjectContextService } from '../../src/application/internal/read-guardian-subject-context.service'
import { ReadTeamOperationAuthorityService } from '../../src/application/internal/read-team-operation-authority.service'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { guardianSubjectContextRoutes } from '../../src/interfaces/http/routes/guardian-subject-context.routes'
import { healthRoutes } from '../../src/interfaces/http/routes/health.routes'
import { teamOperationAuthorityRoutes } from '../../src/interfaces/http/routes/team-operation-authority.routes'
import { silentLogger } from '../fakes/in-memory'

/**
 * O `onRequest` das rotas internas roda antes do roteamento, para todo pedido do serviço. As
 * travas de token interno só podem agir no caminho delas: o healthcheck (`/readyz`, sem credencial)
 * precisa responder. Em 04/12/2026 a trava sem caminho fez o deploy do Auth na staging falhar com
 * 401 no healthcheck.
 */
describe('healthcheck com as rotas internas montadas', () => {
  let readinessCalls = 0
  const privateRead = async () => {
    throw new Error('Uma requisição sem credencial não pode alcançar o repositório privado.')
  }
  // Como o servidor real: hooks globais na aplicação antes das rotas (o `onError` global dá o 401).
  const app = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const { status, body } = buildErrorResponse({ code, error, logger: silentLogger })
      set.status = status
      return body
    })
    .use(
      teamOperationAuthorityRoutes({
        service: new ReadTeamOperationAuthorityService({ read: privateRead }),
        internalToken: 'token-interno',
      }),
    )
    .use(
      guardianSubjectContextRoutes({
        service: new ReadGuardianSubjectContextService({ read: privateRead }),
        internalToken: 'token-interno',
      }),
    )
    .use(
      healthRoutes(async () => {
        readinessCalls++
        return { ready: true, checks: { db: 'ok' } }
      }),
    )

  test('o /readyz responde sem credencial', async () => {
    for (const path of ['/health', '/readyz']) {
      const response = await app.handle(new Request(`http://localhost${path}`))
      expect(response.status).toBe(200)
    }
    expect(readinessCalls).toBe(1)
  })

  test('a rota interna continua exigindo o token', async () => {
    for (const path of [GUARDIAN_SUBJECT_CONTEXT_PATH, TEAM_OPERATION_AUTHORITY_PATH])
      for (const suffix of ['', '/']) {
        const response = await app.handle(
          new Request(`http://localhost${path}${suffix}`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: '{}',
          }),
        )
        expect(response.status).toBe(401)
        expect(response.headers.get('cache-control')).toBe('private, no-store')
      }
  })

  test('variações do caminho não alcançam a fonte privada e a autenticação antecede o parse', async () => {
    for (const path of [GUARDIAN_SUBJECT_CONTEXT_PATH, TEAM_OPERATION_AUTHORITY_PATH]) {
      const variants = [
        path,
        `${path}/`,
        path.replace('/auth/', '/%61uth/'),
        path.replace('/internal/', '/%69nternal/'),
        path.replace('/auth/', '//auth/'),
        `/temporary/..${path}`,
      ]
      for (const variant of variants) {
        const response = await app.handle(
          new Request(`http://localhost${variant}`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: '{',
          }),
        )
        expect([401, 404].includes(response.status), `${variant}: ${response.status}`).toBe(true)
      }
    }
  })
})
