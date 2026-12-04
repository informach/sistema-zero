import { z } from 'zod'
import { json, jsonError } from '../../lib/http'
import { safeEqual } from '../../lib/safe-equal'
import type { FamilyOrderService } from '../checkout-components'
import {
  FamilyOrderConflictError,
  FamilyOrderNotFoundError,
  FamilyOrderValidationError,
  OrderDependencyUnavailableError,
} from './ports'
import type { RecurringRiders } from './recurring-riders'

const StatusBody = z.strictObject({ accountId: z.uuid(), orderId: z.uuid() })

/**
 * POST /api/internal/family-orders/:action (P1-05), só com o token interno do funil. A conta vem
 * do BFF autenticado; a tela da família é da P1-18 e a venda ativada, da P1-21.
 * Ações: `create`, `status`, `select-profiles`, `attention`, `course-credit-options` (cursos
 * avulsos dos adultos e quanto cada um abate da base mostrada) e as do titular do curso:
 * `course-credit-authorizations`, `course-credit-authorize` e `course-credit-authorization-revoke`,
 * e as crianças extras na mensalidade: `recurring-riders` (`{accountId, familyId}`) e
 * `recurring-rider-leave` (`{accountId, familyId, orderId, componentId}`), só para quem cuida da
 * cobrança da família.
 */
export async function handleFamilyOrderAction(
  request: Request,
  action: string,
  deps: Readonly<{
    internalToken: string
    orders: Pick<
      FamilyOrderService,
      | 'create'
      | 'status'
      | 'selectProfiles'
      | 'attention'
      | 'courseCreditOptions'
      | 'courseCreditAuthorizations'
      | 'authorizeCourseCredit'
      | 'revokeCourseCreditAuthorization'
    >
    riders: Pick<RecurringRiders, 'list' | 'leave'>
  }>,
): Promise<Response> {
  const token = request.headers.get('x-internal-token')
  if (!token || !safeEqual(token, deps.internalToken))
    return jsonError('Não autorizado.', 401, 'UNAUTHORIZED')
  let body: unknown = {}
  try {
    const raw = await request.text()
    body = raw ? JSON.parse(raw) : {}
  } catch {
    return jsonError('JSON inválido.', 400, 'BAD_REQUEST')
  }
  try {
    const result =
      action === 'create'
        ? await deps.orders.create(body as Parameters<FamilyOrderService['create']>[0])
        : action === 'status'
          ? await deps.orders.status(
              StatusBody.parse(body).accountId,
              StatusBody.parse(body).orderId,
            )
          : action === 'select-profiles'
            ? await deps.orders.selectProfiles(
                body as Parameters<FamilyOrderService['selectProfiles']>[0],
              )
            : action === 'attention'
              ? await deps.orders.attention(body)
              : action === 'course-credit-options'
                ? await deps.orders.courseCreditOptions(body)
                : action === 'course-credit-authorizations'
                  ? await deps.orders.courseCreditAuthorizations(body)
                  : action === 'course-credit-authorize'
                    ? await deps.orders.authorizeCourseCredit(body)
                    : action === 'course-credit-authorization-revoke'
                      ? await deps.orders.revokeCourseCreditAuthorization(body)
                      : action === 'recurring-riders'
                        ? await deps.riders.list(body)
                        : action === 'recurring-rider-leave'
                          ? await deps.riders.leave(body)
                          : null
    if (result === null) return jsonError('Ação desconhecida.', 404, 'NOT_FOUND')
    return json(result, 200, { 'cache-control': 'private, no-store' })
  } catch (error) {
    if (error instanceof z.ZodError || error instanceof FamilyOrderValidationError)
      return jsonError(
        error instanceof z.ZodError ? 'Pedido inválido.' : error.message,
        422,
        'FAMILY_ORDER_INVALID',
      )
    if (error instanceof FamilyOrderConflictError)
      return jsonError(error.message, 409, 'FAMILY_ORDER_CONFLICT')
    if (error instanceof FamilyOrderNotFoundError)
      return jsonError(error.message, 404, 'FAMILY_ORDER_NOT_FOUND')
    if (error instanceof OrderDependencyUnavailableError)
      return json(
        {
          error: {
            code: 'FAMILY_ORDER_DEPENDENCY',
            message: error.message,
            dependency: error.dependency,
            retryable: true,
          },
        },
        503,
        { 'retry-after': '30' },
      )
    throw error
  }
}
