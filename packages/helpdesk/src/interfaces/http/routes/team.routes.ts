import { ForbiddenError } from '@sistemazero/core/http'
import { Elysia, t } from 'elysia'
import type { TeamService } from '../../../application/team/team.service'
import type { TeamHoursService } from '../../../application/team/team-hours.service'
import type { WeeklyReviewService } from '../../../application/team/weekly-review.service'
import { assertInternalCaller, requireStaff, resolveActor } from '../auth'

export interface TeamRoutesDeps {
  team: TeamService
  /** Revisão da semana (Lote 14). */
  weekly: WeeklyReviewService
  /** Horas da equipe (Lote 15). */
  hours: TeamHoursService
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
    .post(
      '/helpdesk/team/owners/resolve',
      ({ headers, body }) => deps.team.resolveOwners(resolveActor(headers), body),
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
    .get('/helpdesk/team/weekly-reviews/:week', ({ headers, params }) =>
      deps.weekly.get(resolveActor(headers), params.week),
    )
    .post(
      '/helpdesk/team/weekly-reviews/:week/agreements',
      ({ headers, params, body, set }) => {
        set.status = 201
        return deps.weekly.addAgreement(resolveActor(headers), params.week, body)
      },
      { body: t.Unknown() },
    )
    .post(
      '/helpdesk/team/weekly-reviews/:week/learnings',
      ({ headers, params, body, set }) => {
        set.status = 201
        return deps.weekly.addLearning(resolveActor(headers), params.week, body)
      },
      { body: t.Unknown() },
    )
    .post(
      '/helpdesk/team/weekly-reviews/:week/close',
      ({ headers, params, body }) => {
        // A borda só injeta este produtor após conferir JWT humano e HMAC do BFF juntos.
        if (headers['x-consumer-id'] !== 'admin-bff')
          throw new ForbiddenError('O fechamento exige os sinais lidos pelo painel.')
        return deps.weekly.close(resolveActor(headers), params.week, body)
      },
      { body: t.Unknown() },
    )
    .get(
      '/helpdesk/team/hours',
      ({ headers, query }) => deps.hours.get(resolveActor(headers), query.week),
      { query: t.Object({ week: t.Optional(t.String({ maxLength: 10 })) }) },
    )
    .put(
      '/helpdesk/team/hours/:week',
      ({ headers, params, body }) => deps.hours.saveMine(resolveActor(headers), params.week, body),
      { body: t.Unknown() },
    )
    .patch(
      '/helpdesk/team/weekly-agreements/:id',
      ({ headers, params, body }) =>
        deps.weekly.setAgreementState(resolveActor(headers), params.id, body),
      { body: t.Unknown() },
    )
}
