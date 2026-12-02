import { Elysia } from 'elysia'
import type { CustomerTicketService } from '../../../application/tickets/customer-ticket.service'
import { assertInternalCaller, resolveLearner } from '../auth'
import { LearnerReportBody } from '../dtos'

export interface LearnerReportsRoutesDeps {
  tickets: Pick<CustomerTicketService, 'createLearnerReport'>
  internalToken?: string
}

/**
 * P1-14: "Quero contar algo que me incomodou". A criança abre só o relato protegido; recebe o
 * recibo, sem lista nem leitura posterior (o aparelho pode ser usado pelo responsável).
 */
export function learnerReportsRoutes(deps: LearnerReportsRoutesDeps) {
  return new Elysia().post(
    '/helpdesk/learner/protected-reports',
    async ({ headers, body, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      const learner = resolveLearner(headers)
      set.headers['cache-control'] = 'private, no-store'
      set.status = 201
      return deps.tickets.createLearnerReport(learner, body)
    },
    { body: LearnerReportBody },
  )
}
