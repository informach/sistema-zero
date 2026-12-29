import { Elysia, t } from 'elysia'
import type { SchoolAccessService } from '../../../application/school-access/school-access.service'
import { SchoolAccessInvalidError } from '../../../domain/school-access/school-access.errors'
import { assertInternalCaller } from '../auth'

const UNAVAILABLE = {
  error: {
    code: 'SCHOOL_ACCESS_UNAVAILABLE',
    message: 'As vagas da escola não estão disponíveis.',
  },
}
const FORBIDDEN_CONSUMER = { error: { code: 'FORBIDDEN', message: 'Consumidor não permitido.' } }

/** O corpo inteiro vai à régua do core (campo estranho recusa o pedido). */
const Body = t.Unknown()
const ContractParams = t.Object({ contractId: t.String({ format: 'uuid' }) })

export interface SchoolAccessRoutesDeps {
  /** Token interno do gateway (defesa em profundidade). */
  internalToken?: string
  /** Sem o serviço montado, as rotas respondem 424. */
  service?: Pick<SchoolAccessService, 'contract' | 'seats' | 'staff'>
}

/**
 * Sistema Zero Escola, lote E6: o serviço das escolas grava as vagas e as licenças. Só o consumidor
 * `institutions` (o `x-consumer-id` que a borda re-injeta depois do HMAC) com o token interno
 * configurado; senão 403. `private, no-store`. Os pedidos são o estado desejado (repetir não muda).
 *
 * - `PUT /members/internal/school-access/contracts/:contractId`: o contrato em vigor ou encerrado
 *   (`parseSchoolContractLicenseCommand`), com o `contractId` do corpo igual ao do caminho.
 * - `PUT /members/internal/school-access/seats`: quem tem vaga e quem perdeu, até 200 de cada.
 * - `PUT /members/internal/school-access/staff`: a Jornada do professor (vínculo aceito ou saída).
 */
export function schoolAccessRoutes(deps: SchoolAccessRoutesDeps) {
  const allowed = (consumer: string | undefined) =>
    Boolean(deps.internalToken) && consumer === 'institutions'
  return new Elysia({ prefix: '/members/internal/school-access' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .put(
      '/contracts/:contractId',
      async ({ headers, params, body, set }) => {
        if (!allowed(headers['x-consumer-id'])) {
          set.status = 403
          return FORBIDDEN_CONSUMER
        }
        if (!deps.service) {
          set.status = 424
          return UNAVAILABLE
        }
        const contractId =
          body && typeof body === 'object' && 'contractId' in body ? body.contractId : null
        if (
          typeof contractId !== 'string' ||
          contractId.toLowerCase() !== params.contractId.toLowerCase()
        )
          throw new SchoolAccessInvalidError('O contrato do corpo é outro.')
        return deps.service.contract(body)
      },
      { params: ContractParams, body: Body },
    )
    .put(
      '/seats',
      async ({ headers, body, set }) => {
        if (!allowed(headers['x-consumer-id'])) {
          set.status = 403
          return FORBIDDEN_CONSUMER
        }
        if (!deps.service) {
          set.status = 424
          return UNAVAILABLE
        }
        return deps.service.seats(body)
      },
      { body: Body },
    )
    .put(
      '/staff',
      async ({ headers, body, set }) => {
        if (!allowed(headers['x-consumer-id'])) {
          set.status = 403
          return FORBIDDEN_CONSUMER
        }
        if (!deps.service) {
          set.status = 424
          return UNAVAILABLE
        }
        return deps.service.staff(body)
      },
      { body: Body },
    )
}
