import { z } from 'zod'
import { json, jsonError } from '../../lib/http'
import {
  FamilyExtraRefusedError,
  FamilyOrderConflictError,
  FamilyOrderInventoryUnavailableError,
  FamilyOrderNotFoundError,
  FamilyOrderValidationError,
  OrderDependencyUnavailableError,
} from './ports'

/**
 * A resposta HTTP de um erro do pedido familiar, igual em todas as portas (interna, da equipe e
 * da conta). `null` = erro desconhecido: quem chama relança.
 */
export function familyOrderErrorResponse(error: unknown): Response | null {
  if (error instanceof z.ZodError || error instanceof FamilyOrderValidationError)
    return jsonError(
      error instanceof z.ZodError ? 'Pedido inválido.' : error.message,
      422,
      'FAMILY_ORDER_INVALID',
    )
  if (error instanceof FamilyExtraRefusedError) return jsonError(error.message, 409, error.reason)
  if (error instanceof FamilyOrderConflictError)
    return jsonError(error.message, 409, 'FAMILY_ORDER_CONFLICT')
  if (error instanceof FamilyOrderNotFoundError)
    return jsonError(error.message, 404, 'FAMILY_ORDER_NOT_FOUND')
  if (error instanceof FamilyOrderInventoryUnavailableError)
    return jsonError(error.message, 503, 'FAMILY_ORDER_INVENTORY_UNAVAILABLE')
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
  return null
}
