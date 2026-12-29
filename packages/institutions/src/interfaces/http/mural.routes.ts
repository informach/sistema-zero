import { Elysia, t } from 'elysia'
import type { InstitutionMuralService } from '../../application/institution-mural.service'
import { assertInternalCaller, institutionMuralManager, requireTeam, staffActor } from './auth'

const uuid = t.String({ format: 'uuid' })
const adminParams = t.Object({ id: uuid })
const spaceParams = t.Object({ institutionId: uuid })

/**
 * Rotas do mural de cada instituição (lote 17, seção 10.3 do contrato), todas pelo gateway, com o
 * `x-internal-token` e `private, no-store`. Respondem a `InstitutionMuralView` do core.
 *
 * - Equipe (prefixo `/institutions/admin/institutions`, a mesma defesa do `admin.routes.ts`: leitura
 *   da equipe, escrita só admin): `GET /:id/mural` (o bloco do Admin) e `POST /:id/mural`
 *   `{on, reason}` (só a clínica; o motivo, de 10 a 500, vira entrada da equipe).
 * - O espaço da instituição (prefixo `/institutions/space/:institutionId`): a coordenação da
 *   clínica, pelo vínculo do cabeçalho `x-auth-institutions` (`institutionMuralManager`); o id da
 *   URL sozinho nunca autoriza. `GET /mural` e `POST /mural` `{on}` (a escrita confere o vínculo
 *   de novo na hora, no auth).
 *
 * A autorização da família fica em `enrollment.routes.ts` (`POST /institutions/enrollments/:id/mural`).
 */
export function muralRoutes(deps: {
  murals: InstitutionMuralService
  requireAdminEnabled: boolean
  internalToken?: string
}) {
  const admin = new Elysia({ prefix: '/institutions/admin/institutions' })
    .onTransform(({ headers, request, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
      requireTeam(headers, deps.requireAdminEnabled, {
        admin: request.method !== 'GET' && request.method !== 'HEAD',
      })
    })
    .get('/:id/mural', ({ params }) => deps.murals.adminView(params.id), { params: adminParams })
    .post(
      '/:id/mural',
      ({ params, body, headers }) =>
        deps.murals.staffSet(params.id, body, staffActor(headers, deps.requireAdminEnabled)),
      {
        params: adminParams,
        // A régua do motivo é do serviço (a frase vai no 400 `INSTITUTION_INVALID`).
        body: t.Object({ on: t.Boolean(), reason: t.String({ maxLength: 1000 }) }),
      },
    )

  const space = new Elysia({ prefix: '/institutions/space' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/:institutionId/mural',
      ({ params, headers }) => {
        institutionMuralManager(headers, params.institutionId)
        return deps.murals.spaceView(params.institutionId.toLowerCase())
      },
      { params: spaceParams },
    )
    .post(
      '/:institutionId/mural',
      ({ params, body, headers }) => {
        const manager = institutionMuralManager(headers, params.institutionId, { write: true })
        return deps.murals.spaceSet(params.institutionId.toLowerCase(), body, manager)
      },
      { params: spaceParams, body: t.Object({ on: t.Boolean() }) },
    )

  return new Elysia().use(admin).use(space)
}
