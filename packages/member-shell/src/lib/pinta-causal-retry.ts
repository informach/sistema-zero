import { PINTA_CAUSAL_SOURCE_MIGRATING, PintaCausalRequestError } from './pinta-causal-cloud'

const DELAYS = [1000, 3000, 10000] as const
const MAX_RETRY_AFTER_MS = 5 * 60_000

/** Retoma a mesma unidade durável; não cria uma nova reserva nem autentica um ACK desconhecido. */
export function pintaCausalRetryDelay(error: unknown, attempt: number): number | null {
  if (
    !(error instanceof PintaCausalRequestError) ||
    error.reason === PINTA_CAUSAL_SOURCE_MIGRATING ||
    (![429, 500, 502, 503, 504].includes(error.status) &&
      !(error.status === 409 && error.reason === 'operation-conflict' && error.itemId)) ||
    !Number.isSafeInteger(attempt) ||
    attempt < 1
  )
    return null
  const delay = DELAYS[attempt - 1]
  if (delay === undefined) return null
  const requested = error.retryAfterMs
  return Math.max(
    delay,
    requested !== undefined && Number.isFinite(requested)
      ? Math.min(MAX_RETRY_AFTER_MS, requested)
      : 0,
  )
}
