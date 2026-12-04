import { Elysia, t } from 'elysia'
import type { TeamService } from '../../../application/team/team.service'
import { assertInternalCaller, requireStaff, resolveActor } from '../auth'

export interface TeamRoutesDeps {
  team: TeamService
  internalToken?: string
  requireStaffEnabled: boolean
}

/**
 * Operação da equipe (proposta de melhoria do admin, 03/12/2026): filas da Caixa com dono,
 * substituto e prazo, ausências e "Passar para". O gateway exige equipe ativa e administração
 * para configurar filas; o serviço confere de novo (inclusive a fila de casos protegidos).
 */
export function teamRoutes(deps: TeamRoutesDeps) {
  return new Elysia()
    .onBeforeHandle(({ headers }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      requireStaff(headers, deps.requireStaffEnabled)
    })
    .get('/helpdesk/team/members', ({ headers }) => deps.team.listMembers(resolveActor(headers)))
    .put(
      '/helpdesk/team/members/:userId',
      ({ headers, params, body }) =>
        deps.team.upsertMember(resolveActor(headers), params.userId, body),
      { params: t.Object({ userId: t.String({ format: 'uuid' }) }), body: t.Unknown() },
    )
    .get('/helpdesk/team/queues', ({ headers }) => deps.team.listQueues(resolveActor(headers)))
    .put(
      '/helpdesk/team/queues/:key',
      ({ headers, params, body }) => deps.team.updateQueue(resolveActor(headers), params.key, body),
      { body: t.Unknown() },
    )
    .get('/helpdesk/team/absences', ({ headers }) => deps.team.listAbsences(resolveActor(headers)))
    .post(
      '/helpdesk/team/absences',
      ({ headers, body }) => deps.team.addAbsence(resolveActor(headers), body),
      { body: t.Unknown() },
    )
    .delete(
      '/helpdesk/team/absences/:id',
      ({ headers, params }) => deps.team.removeAbsence(resolveActor(headers), params.id),
      { params: t.Object({ id: t.String({ format: 'uuid' }) }) },
    )
    .post(
      '/helpdesk/team/assignments/lookup',
      ({ headers, body }) => deps.team.lookupAssignments(resolveActor(headers), body),
      { body: t.Unknown() },
    )
    .put(
      '/helpdesk/team/assignments',
      ({ headers, body }) => deps.team.assign(resolveActor(headers), body),
      { body: t.Unknown() },
    )
    .post(
      '/helpdesk/team/assignments/clear',
      ({ headers, body }) => deps.team.clearAssignment(resolveActor(headers), body),
      { body: t.Unknown() },
    )
    .get('/helpdesk/team/settings', ({ headers }) => deps.team.getSettings(resolveActor(headers)))
    .put(
      '/helpdesk/team/settings',
      ({ headers, body }) => deps.team.updateSettings(resolveActor(headers), body),
      { body: t.Unknown() },
    )
}
