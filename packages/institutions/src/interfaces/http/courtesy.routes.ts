import { Elysia, t } from 'elysia'
import type { InstitutionCourtesyService } from '../../application/institution-courtesy.service'
import type { CourtesyActor } from '../../domain/courtesy'
import { assertInternalCaller, institutionManager, requireTeam, staffActor } from './auth'

const uuid = t.String({ format: 'uuid' })
const adminParams = t.Object({ id: uuid })
const adminCourtesyParams = t.Object({ id: uuid, courtesyId: uuid })
const spaceParams = t.Object({ institutionId: uuid })
const spaceCourtesyParams = t.Object({ institutionId: uuid, courtesyId: uuid })
// As réguas do e-mail, do nome e do motivo são do serviço (a frase vai no 400 `COURTESY_INVALID`).
const indication = {
  email: t.String({ minLength: 1, maxLength: 320 }),
  childName: t.String({ maxLength: 200 }),
}
const emptyBody = t.Optional(t.Object({}))

type Headers = Record<string, string | undefined>

/**
 * Rotas do plano de cortesia (lote 16, seção 6.8 do contrato), todas pelo gateway, com o
 * `x-internal-token` e `private, no-store`:
 *
 * - Equipe (prefixo `/institutions/admin/institutions`, a mesma defesa do `admin.routes.ts`: leitura
 *   da equipe, escrita só admin): `GET /:id/courtesy` (o bloco do Admin), `POST /:id/courtesies`
 *   `{email, childName, reason}` (201; a entrada da equipe é gravada com o motivo), `POST
 *   /:id/courtesies/:courtesyId/cancel` e `/stop`, `POST /:id/courtesy/recount` ("Contar de novo
 *   agora").
 * - O espaço da instituição (prefixo `/institutions/space/:institutionId`): autorizado pelo vínculo
 *   de gestão ou coordenação do cabeçalho `x-auth-institutions` (`institutionManager`); o id da URL
 *   sozinho nunca autoriza. As escritas conferem o vínculo de novo na hora, no auth. `GET
 *   /courtesy` (só as chaves da `InstitutionCourtesyView`: nunca quem paga), `POST /courtesies`
 *   `{email, childName}` (201), `POST /courtesies/:courtesyId/cancel` e `/stop`.
 */
export function courtesyRoutes(deps: {
  courtesies: InstitutionCourtesyService
  requireAdminEnabled: boolean
  internalToken?: string
}) {
  const staffCourtesyActor = (headers: Headers): CourtesyActor => {
    const actor = staffActor(headers, deps.requireAdminEnabled)
    return { via: 'equipe', userId: actor.id, name: actor.name }
  }
  const managerActor = (headers: Headers, institutionId: string): CourtesyActor => ({
    via: 'instituicao',
    ...institutionManager(headers, institutionId, { write: true }),
  })

  const admin = new Elysia({ prefix: '/institutions/admin/institutions' })
    .onTransform(({ headers, request, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
      requireTeam(headers, deps.requireAdminEnabled, {
        admin: request.method !== 'GET' && request.method !== 'HEAD',
      })
    })
    .get('/:id/courtesy', ({ params }) => deps.courtesies.adminView(params.id), {
      params: adminParams,
    })
    .post(
      '/:id/courtesies',
      async ({ params, body, headers, set }) => {
        const result = await deps.courtesies.staffIndicate(
          params.id,
          body,
          staffActor(headers, deps.requireAdminEnabled),
        )
        set.status = 201
        return result
      },
      {
        params: adminParams,
        body: t.Object({ ...indication, reason: t.String({ maxLength: 1000 }) }),
      },
    )
    .post(
      '/:id/courtesies/:courtesyId/cancel',
      ({ params, headers }) =>
        deps.courtesies.cancel(params.id, params.courtesyId, staffCourtesyActor(headers)),
      { params: adminCourtesyParams, body: emptyBody },
    )
    .post(
      '/:id/courtesies/:courtesyId/stop',
      ({ params, headers }) =>
        deps.courtesies.stop(params.id, params.courtesyId, staffCourtesyActor(headers)),
      { params: adminCourtesyParams, body: emptyBody },
    )
    .post('/:id/courtesy/recount', ({ params }) => deps.courtesies.recount(params.id), {
      params: adminParams,
      body: emptyBody,
    })

  const space = new Elysia({ prefix: '/institutions/space' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/:institutionId/courtesy',
      ({ params, headers }) => {
        institutionManager(headers, params.institutionId)
        return deps.courtesies.spaceView(params.institutionId.toLowerCase())
      },
      { params: spaceParams },
    )
    .post(
      '/:institutionId/courtesies',
      async ({ params, body, headers, set }) => {
        const manager = institutionManager(headers, params.institutionId, { write: true })
        const result = await deps.courtesies.indicate(
          params.institutionId.toLowerCase(),
          body,
          manager,
        )
        set.status = 201
        return result
      },
      { params: spaceParams, body: t.Object(indication) },
    )
    .post(
      '/:institutionId/courtesies/:courtesyId/cancel',
      ({ params, headers }) =>
        deps.courtesies.cancel(
          params.institutionId.toLowerCase(),
          params.courtesyId,
          managerActor(headers, params.institutionId),
        ),
      { params: spaceCourtesyParams, body: emptyBody },
    )
    .post(
      '/:institutionId/courtesies/:courtesyId/stop',
      ({ params, headers }) =>
        deps.courtesies.stop(
          params.institutionId.toLowerCase(),
          params.courtesyId,
          managerActor(headers, params.institutionId),
        ),
      { params: spaceCourtesyParams, body: emptyBody },
    )

  return new Elysia().use(admin).use(space)
}
