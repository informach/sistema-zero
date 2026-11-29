import { Elysia, t } from 'elysia'
import type { InstitutionAreaService } from '../../application/institution-area.service'
import type { InstitutionCourtesyService } from '../../application/institution-courtesy.service'
import type { InstitutionEnrollmentService } from '../../application/institution-enrollment.service'
import type { InstitutionMuralService } from '../../application/institution-mural.service'
import { assertInternalCaller, familyAccount, requireFunnelConsumer } from './auth'

const code = t.Object({ code: t.String({ minLength: 1, maxLength: 64 }) })
const uuid = t.String({ minLength: 1, maxLength: 64 })

/**
 * Rotas da inscrição pelo código (lote 14), pelo gateway como todas (o `x-internal-token` em
 * todas, também na consulta pública). Todas respondem `private, no-store`.
 * - `POST /institutions/codes/lookup` `{code}`: pública na borda (limite por IP). Nunca devolve
 *   ids nem pessoas; código desconhecido, desativado ou de formato impossível → 404.
 * - `POST /institutions/internal/codes/lookup`: a mesma consulta, para o SSR do funil (consumidor
 *   HMAC `funnel`, conferido pelo `x-consumer-id` que a borda re-injeta).
 * - A família (JWT de conta ativa; `familyAccount`): `GET /enrollments/options?code=`,
 *   `POST /enrollments` (201 criada, 200 pendente atualizada), `GET /enrollments`,
 *   `GET /enrollments/:id`, `POST /enrollments/:id/child` `{profileId}` e
 *   `POST /enrollments/:id/end` `{}`. As escritas recusam a sessão de suporte.
 * - O funil (HMAC `funnel`): `POST /internal/enrollments/check` e `/confirm`; desde o lote 15,
 *   `POST /internal/families/code-plan-eligibility` `{accountId}` (o preço do código da conta,
 *   sempre só a conta pedida).
 * - Lote 16 (com o serviço da cortesia): as opções trazem `courtesy` (a indicação para o e-mail da
 *   conta) e `POST /enrollments/:id/courtesy` `{}` faz o aceite do plano de cortesia (200
 *   `{enrollment}`; a escrita recusa o suporte).
 * - Lote 17 (com o serviço do mural): a inscrição traz `mural` (só a confirmada da clínica) e
 *   `POST /enrollments/:id/mural` `{consent}` autoriza ou tira a autorização do mural da clínica
 *   (200 `{enrollment}`; a escrita recusa o suporte).
 * - Lote 19 (com o serviço da área): a inscrição traz `endedBy`, e `GET /enrollments/:id/follow-up`
 *   devolve o acompanhamento (`EnrollmentFollowUpView`).
 */
export function enrollmentRoutes(deps: {
  enrollments: InstitutionEnrollmentService
  courtesies?: InstitutionCourtesyService
  murals?: InstitutionMuralService
  /** Lote 19: o acompanhamento da família (`GET /enrollments/:id/follow-up`). */
  area?: InstitutionAreaService
  internalToken?: string
}) {
  const routes = new Elysia({ prefix: '/institutions' })
    .onTransform(({ headers, set, request }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
      // As internas são só do funil, conferido ANTES de validar o corpo.
      if (new URL(request.url).pathname.startsWith('/institutions/internal/')) {
        requireFunnelConsumer(headers, deps.internalToken)
      }
    })
    .post(
      '/codes/lookup',
      async ({ body }) => ({
        code: await deps.enrollments.lookupCode(body.code),
      }),
      { body: code },
    )
    .post(
      '/internal/codes/lookup',
      async ({ body }) => ({ code: await deps.enrollments.lookupCode(body.code) }),
      { body: code },
    )
    .get(
      '/enrollments/options',
      ({ query, headers }) => deps.enrollments.options(query.code, familyAccount(headers)),
      { query: code },
    )
    .get('/enrollments', async ({ headers }) => ({
      enrollments: await deps.enrollments.list(familyAccount(headers)),
    }))
    .post(
      '/enrollments',
      async ({ body, headers, set }) => {
        const { enrollment, created } = await deps.enrollments.create(
          body,
          familyAccount(headers, { write: true }),
        )
        set.status = created ? 201 : 200
        return { enrollment }
      },
      {
        body: t.Object({
          code: t.String({ minLength: 1, maxLength: 64 }),
          child: t.Union([
            t.Object({ profileId: uuid }),
            t.Object({
              name: t.String({ maxLength: 200 }),
              birthDate: t.String({ maxLength: 16 }),
            }),
          ]),
          grade: t.Optional(t.Union([t.String({ maxLength: 16 }), t.Null()])),
          professionalRef: t.Optional(t.Union([uuid, t.Null()])),
          authorizationVersion: t.String({ maxLength: 64 }),
          responsible: t.Boolean(),
        }),
      },
    )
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
    .post('/internal/enrollments/check', ({ body }) => deps.enrollments.check(body), {
      body: t.Object({
        enrollmentId: t.String({ format: 'uuid' }),
        accountId: t.String({ format: 'uuid' }),
      }),
    })
    .post(
      '/internal/families/code-plan-eligibility',
      ({ body }) => deps.enrollments.codePlanEligibility(body),
      { body: t.Object({ accountId: t.String({ format: 'uuid' }) }) },
    )
    .post('/internal/enrollments/confirm', ({ body }) => deps.enrollments.confirm(body), {
      body: t.Object({
        enrollmentId: t.String({ format: 'uuid' }),
        accountId: t.String({ format: 'uuid' }),
        planSource: t.String({ maxLength: 32 }),
        planSku: t.String({ maxLength: 64 }),
        offerSlug: t.Union([t.String({ maxLength: 140 }), t.Null()]),
        leadId: t.Union([t.String({ maxLength: 64 }), t.Null()]),
      }),
    })
  const courtesies = deps.courtesies
  // O Elysia registra a rota na própria instância (o `.use` do servidor lê depois).
  if (courtesies) {
    routes.post(
      '/enrollments/:id/courtesy',
      ({ params, headers }) =>
        courtesies.accept(params.id, familyAccount(headers, { write: true })),
      { body: t.Optional(t.Object({})) },
    )
  }
  const area = deps.area
  // Lote 19 (regra adotada 107): o acompanhamento que a família vê (a B10 e a aba Progresso). A
  // leitura da família (o suporte lê); de outra conta → 404; não confirmada ou de escola → 409.
  if (area) {
    routes.get(
      '/enrollments/:id/follow-up',
      ({ params, headers }) => area.followUp(params.id, familyAccount(headers)),
      { params: t.Object({ id: t.String({ format: 'uuid' }) }) },
    )
  }
  const murals = deps.murals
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
