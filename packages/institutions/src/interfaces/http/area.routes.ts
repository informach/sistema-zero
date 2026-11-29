import { ForbiddenError } from '@sistemazero/core/http'
import { Elysia, t } from 'elysia'
import type { InstitutionAreaService } from '../../application/institution-area.service'
import { AREA_FORBIDDEN_MESSAGES, type AreaActor } from '../../domain/area'
import { areaAccount, areaViewer, assertInternalCaller, childProfileActor } from './auth'

const uuid = t.String({ format: 'uuid' })
const spaceParams = t.Object({ institutionId: uuid })
const childParams = t.Object({ institutionId: uuid, profileId: uuid })
const invitationParams = t.Object({ institutionId: uuid, invitationId: uuid })
const enrollmentParams = t.Object({ institutionId: uuid, enrollmentId: uuid })
const emptyBody = t.Optional(t.Object({}))
// A régua do e-mail é a do core (`parseSpaceInviteInput`); aqui só a forma e um teto.
const inviteBody = t.Object({ email: t.String({ maxLength: 320 }) })
// `professionalRef`: o uuid de um convite aceito ou `null` ("Ainda não sei"); a régua é do core.
const professionalBody = t.Object({
  professionalRef: t.Union([t.String({ maxLength: 64 }), t.Null()]),
})

/**
 * A área das instituições (Famílias e Escolas, lote 19; contrato
 * `docs/familias-e-escolas/contratos/lote-19-area.md`, seção 5.3), prefixo `/institutions`, todas
 * pelo gateway, com o `x-internal-token` e `private, no-store`. O id da URL só escolhe: quem
 * autoriza é o vínculo de área do `x-auth-institutions` e, no serviço, o convite aceito no banco.
 * - `GET /space` (a conta com vínculo de área): as áreas com o convite aceito.
 * - `GET /space/:institutionId`, `/overview`, `/children` e `/professionals`: o membro ou a visita
 *   da equipe (a entrada com motivo nas últimas 2 horas), que só lê.
 * - `GET /space/:institutionId/children/:profileId`: a ficha, só do profissional da criança.
 * - As escritas da coordenação (sem a visita e sem o suporte): os convites, quem atende e tirar do
 *   espaço.
 * - `GET /me/plans`: a criança na sessão de perfil (o cartão do plano no Início).
 * Os ids são conferidos como uuid (`t.String({ format: 'uuid' })`). Nenhuma rota tem query.
 */
export function areaRoutes(deps: { area: InstitutionAreaService; internalToken?: string }) {
  const lower = (id: string) => id.toLowerCase()
  return new Elysia({ prefix: '/institutions' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .get('/space', ({ headers }) => deps.area.spaces(areaAccount(headers)))
    .get(
      '/space/:institutionId',
      ({ params, headers }) => {
        const id = lower(params.institutionId)
        return deps.area.space(id, areaViewer(headers, id))
      },
      { params: spaceParams },
    )
    .get(
      '/space/:institutionId/overview',
      ({ params, headers }) => {
        const id = lower(params.institutionId)
        return deps.area.overview(id, areaViewer(headers, id))
      },
      { params: spaceParams },
    )
    .get(
      '/space/:institutionId/children',
      ({ params, headers }) => {
        const id = lower(params.institutionId)
        return deps.area.children(id, areaViewer(headers, id))
      },
      { params: spaceParams },
    )
    .get(
      '/space/:institutionId/children/:profileId',
      ({ params, headers }) => {
        const id = lower(params.institutionId)
        return deps.area.childFile(id, lower(params.profileId), areaViewer(headers, id))
      },
      { params: childParams },
    )
    .get(
      '/space/:institutionId/professionals',
      ({ params, headers }) => {
        const id = lower(params.institutionId)
        return deps.area.professionals(id, areaViewer(headers, id))
      },
      { params: spaceParams },
    )
    .post(
      '/space/:institutionId/invitations',
      async ({ params, headers, body, set }) => {
        const id = lower(params.institutionId)
        const actor = writer(headers, id)
        const result = await deps.area.invite(id, body, actor)
        set.status = 201
        return result
      },
      { params: spaceParams, body: inviteBody },
    )
    .post(
      '/space/:institutionId/invitations/:invitationId/resend',
      ({ params, headers }) => {
        const id = lower(params.institutionId)
        return deps.area.resend(id, lower(params.invitationId), writer(headers, id))
      },
      { params: invitationParams, body: emptyBody },
    )
    .post(
      '/space/:institutionId/invitations/:invitationId/revoke',
      ({ params, headers }) => {
        const id = lower(params.institutionId)
        return deps.area.revoke(id, lower(params.invitationId), writer(headers, id))
      },
      { params: invitationParams, body: emptyBody },
    )
    .post(
      '/space/:institutionId/enrollments/:enrollmentId/professional',
      ({ params, headers, body }) => {
        const id = lower(params.institutionId)
        return deps.area.assignProfessional(
          id,
          lower(params.enrollmentId),
          body,
          writer(headers, id),
        )
      },
      { params: enrollmentParams, body: professionalBody },
    )
    .post(
      '/space/:institutionId/enrollments/:enrollmentId/end',
      ({ params, headers }) => {
        const id = lower(params.institutionId)
        return deps.area.endEnrollment(id, lower(params.enrollmentId), writer(headers, id))
      },
      { params: enrollmentParams, body: emptyBody },
    )
    .get('/me/plans', ({ headers }) => deps.area.childPlans(childProfileActor(headers)))
}

/**
 * Quem escreve: a visita da equipe só olha (403, no `areaViewer`), o suporte não escreve (403) e o
 * resto é o `areaActor` com `write`.
 */
function writer(headers: Record<string, string | undefined>, institutionId: string): AreaActor {
  const viewer = areaViewer(headers, institutionId, { write: true })
  if (viewer.kind !== 'member') throw new ForbiddenError(AREA_FORBIDDEN_MESSAGES.visitReadOnly)
  return viewer.actor
}
