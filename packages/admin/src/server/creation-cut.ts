import 'server-only'
import { z } from 'zod'
import { isCreationCutStep } from '@/lib/creation-cut'
import { type GatewayResponse, gatewayFetch } from './gateway'

const BASE = '/members/admin/creation-source-cut'
/** Os passos longos têm 60 s no Members e 120 s no Gateway. */
const STEP_TIMEOUT_MS = 125_000
const invalid = (message: string) =>
  ({ status: 400, body: { error: { code: 'VALIDATION_ERROR', message } } }) as const
const NOT_FOUND = {
  status: 404,
  body: { error: { code: 'NOT_FOUND', message: 'Passo da virada não encontrado.' } },
} as const

const PreviewBody = z.strictObject({ operation: z.uuid() })
const ApplyBody = z.strictObject({
  token: z.string().min(16).max(4_194_304),
  confirmation: z.string().trim().min(1).max(40),
  acceptSkipsConfirmation: z.string().trim().min(1).max(40).optional(),
  forceConfirmation: z.string().trim().min(1).max(40).optional(),
})

/**
 * Virada das criações, lote V7b-admin: o BFF só repassa ao Gateway. O corpo é refeito por um
 * esquema estrito (campo a mais = 400) e a identidade da administradora vai pela sessão, nunca
 * pelo navegador; o Members confere a sessão viva no Auth em cada passo.
 */
export function getCreationCutInventory(): Promise<GatewayResponse<unknown>> {
  return gatewayFetch(`${BASE}/inventory`, { timeoutMs: 65_000 })
}

export function getCreationCutStatus(): Promise<GatewayResponse<unknown>> {
  return gatewayFetch(`${BASE}/status`, { timeoutMs: 35_000 })
}

export function previewCreationCutStep(
  step: string,
  body: unknown,
): Promise<GatewayResponse<unknown>> {
  if (!isCreationCutStep(step)) return Promise.resolve(NOT_FOUND)
  const parsed = PreviewBody.safeParse(body)
  if (!parsed.success) return Promise.resolve(invalid('Pedido de prévia inválido.'))
  return gatewayFetch(`${BASE}/steps/${step}/preview`, {
    method: 'POST',
    body: parsed.data,
    timeoutMs: STEP_TIMEOUT_MS,
  })
}

export function applyCreationCutStep(
  step: string,
  body: unknown,
): Promise<GatewayResponse<unknown>> {
  if (!isCreationCutStep(step)) return Promise.resolve(NOT_FOUND)
  const parsed = ApplyBody.safeParse(body)
  if (!parsed.success) return Promise.resolve(invalid('Pedido de aplicação inválido.'))
  return gatewayFetch(`${BASE}/steps/${step}/apply`, {
    method: 'POST',
    body: parsed.data,
    timeoutMs: STEP_TIMEOUT_MS,
  })
}
