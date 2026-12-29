import 'server-only'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  CaptureLessonHistorySchema,
  ClassifyLessonHistoryBatchSchema,
} from '@sistemazero/core/learning-identity'
import type { z } from 'zod'
import { type GatewayResponse, gatewayFetch } from './gateway'

const BASE = '/members/admin/learning-history'
const NOT_FOUND = {
  status: 404,
  body: { error: { code: 'NOT_FOUND', message: 'Captura do histórico não encontrada.' } },
} as const
const invalid = (message: string) =>
  ({ status: 400, body: { error: { code: 'VALIDATION_ERROR', message } } }) as const

/**
 * Classification of legacy lesson facts (P1-02, A1+A2 step 1). The BFF only forwards to the
 * Gateway; commands are rebuilt by the Core schema (extra field = 400) and the operator's
 * identity comes from the session, never the browser. Members asks Auth again on every call.
 */
function command<T>(schema: z.ZodType<T>, body: unknown, message: string) {
  const parsed = schema.safeParse(body)
  return parsed.success
    ? { ok: true as const, value: parsed.data }
    : { ok: false as const, message }
}

export function getLearningHistoryCoverage(): Promise<GatewayResponse<unknown>> {
  return gatewayFetch(`${BASE}/coverage`)
}

export function captureLearningHistory(body: unknown): Promise<GatewayResponse<unknown>> {
  const parsed = command(CaptureLessonHistorySchema, body, 'Pedido de captura inválido.')
  if (!parsed.ok) return Promise.resolve(invalid(parsed.message))
  return gatewayFetch(`${BASE}/plans`, { method: 'POST', body: parsed.value })
}

function byPlan(planId: string, suffix: string): Promise<GatewayResponse<unknown>> {
  const id = IdentityUuidSchema.safeParse(planId)
  return id.success ? gatewayFetch(`${BASE}/plans/${id.data}${suffix}`) : Promise.resolve(NOT_FOUND)
}
export const getLearningHistoryPlan = (planId: string) => byPlan(planId, '')
export const previewLearningHistoryPlan = (planId: string) => byPlan(planId, '/preview')

export function classifyLearningHistory(body: unknown): Promise<GatewayResponse<unknown>> {
  const parsed = command(ClassifyLessonHistoryBatchSchema, body, 'Lote de decisões inválido.')
  if (!parsed.ok) return Promise.resolve(invalid(parsed.message))
  return gatewayFetch(`${BASE}/decisions`, {
    method: 'POST',
    body: parsed.value,
    timeoutMs: 120_000,
  })
}
