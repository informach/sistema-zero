import { Elysia, t } from 'elysia'
import type { InstitutionEnrollmentService } from '../../application/institution-enrollment.service'
import type { InstitutionMuralService } from '../../application/institution-mural.service'
import { assertInternalCaller, familyAccount } from './auth'

const uuid = t.String({ minLength: 1, maxLength: 64 })

/**
 * As rotas da inscrição que já existe (lote 14), pelo gateway como todas (o `x-internal-token` em
 * todas). Todas respondem `private, no-store`.
 * - A família (JWT de conta ativa; `familyAccount`): `GET /enrollments`, `GET /enrollments/:id`,
 *   `POST /enrollments/:id/child` `{profileId}` e `POST /enrollments/:id/end` `{}`. As escritas
 *   recusam a sessão de suporte.
 * - Lote 17 (com o serviço do mural): a inscrição traz `mural` (só a confirmada da clínica) e
 *   `POST /enrollments/:id/mural` `{consent}` autoriza ou tira a autorização do mural da clínica
 *   (200 `{enrollment}`; a escrita recusa o suporte).
 *
 * E1 (04/12/2026): saíram a consulta do código, as opções, criar pelo código, as rotas internas do
 * funil (conferir, confirmar e o preço do código), o aceite da cortesia e o acompanhamento da área.
 */
export function enrollmentRoutes(deps: {
  enrollments: InstitutionEnrollmentService
  murals?: InstitutionMuralService
  internalToken?: string
}) {
  const routes = new Elysia({ prefix: '/institutions' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .get('/enrollments', async ({ headers }) => ({
      enrollments: await deps.enrollments.list(familyAccount(headers)),
    }))
    .get('/enrollments/:id', async ({ params, headers }) => ({
      enrollment: await deps.enrollments.get(params.id, familyAccount(headers)),
    }))
    .post(
      '/enrollments/:id/child',
      async ({ params, body, headers }) => {
        const account = familyAccount(headers, { write: true })
        if ('preview' in body)
          return {
            preview: await deps.enrollments.childAuthorization(params.id, body.profileId, account),
          }
        return { enrollment: await deps.enrollments.chooseChild(params.id, body, account) }
      },
      {
        body: t.Union([
          t.Object({ profileId: uuid, preview: t.Literal(true) }),
          t.Object({
            profileId: uuid,
            authorizationVersion: t.String({ maxLength: 64 }),
            authorizationContext: t.String({ pattern: '^[0-9a-f]{64}$' }),
            responsible: t.Literal(true),
          }),
        ]),
      },
    )
    .post(
      '/enrollments/:id/end',
      async ({ params, headers }) => ({
        enrollment: await deps.enrollments.end(params.id, familyAccount(headers, { write: true })),
      }),
      { body: t.Optional(t.Object({})) },
    )
  const murals = deps.murals
  // O Elysia registra a rota na própria instância (o `.use` do servidor lê depois).
  if (murals) {
    routes.post(
      '/enrollments/:id/mural',
      async ({ params, body, headers }) => ({
        enrollment: await murals.familySetConsent(
          params.id,
          body,
          familyAccount(headers, { write: true }),
        ),
      }),
      { body: t.Object({ consent: t.Boolean() }) },
    )
  }
  return routes
}
