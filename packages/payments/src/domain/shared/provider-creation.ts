import { ValidationError } from './errors'

/** Permission to send, not a receipt of payment. A started operation never expires. */
export interface ProviderCreation {
  version: 1
  mode: 'SYNC' | 'ASYNC'
  /** Unknown only for a legacy asynchronous row that has never been claimed. */
  requestHash: string | null
  state: 'PREPARED' | 'EXECUTING' | 'UNKNOWN' | 'CONFIRMED'
  executionId: string | null
  startedAt: string | null
}

const keys = new Set(['version', 'mode', 'requestHash', 'state', 'executionId', 'startedAt'])
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const hash = /^[!-~]{1,256}$/

function invalid(): never {
  throw new ValidationError('Registro de criação no provedor inválido')
}

export function readProviderCreation(value: unknown): ProviderCreation | null {
  if (value === null || value === undefined) return null
  if (typeof value !== 'object' || Array.isArray(value)) return invalid()
  const input = value as Record<string, unknown>
  if (Object.keys(input).length !== keys.size || Object.keys(input).some((key) => !keys.has(key)))
    return invalid()
  if (input.version !== 1 || (input.mode !== 'SYNC' && input.mode !== 'ASYNC')) return invalid()
  if (
    !(input.requestHash === null && input.mode === 'ASYNC') &&
    !(typeof input.requestHash === 'string' && hash.test(input.requestHash))
  )
    return invalid()
  if (
    input.state !== 'PREPARED' &&
    input.state !== 'EXECUTING' &&
    input.state !== 'UNKNOWN' &&
    input.state !== 'CONFIRMED'
  )
    return invalid()
  if (input.state === 'PREPARED') {
    if (input.executionId !== null || input.startedAt !== null) return invalid()
  } else {
    if (typeof input.executionId !== 'string' || !uuid.test(input.executionId)) return invalid()
    if (
      typeof input.startedAt !== 'string' ||
      !/^(?!0000)\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(input.startedAt)
    )
      return invalid()
    const time = new Date(input.startedAt)
    if (!Number.isFinite(time.getTime()) || time.toISOString() !== input.startedAt) return invalid()
  }
  return {
    version: 1,
    mode: input.mode,
    requestHash: input.requestHash,
    state: input.state,
    executionId: input.executionId,
    startedAt: input.startedAt,
  }
}

export function prepareProviderCreation(
  mode: 'SYNC' | 'ASYNC',
  requestHash: string,
): ProviderCreation {
  if (typeof requestHash !== 'string' || !hash.test(requestHash)) return invalid()
  return required({
    version: 1,
    mode,
    requestHash,
    state: 'PREPARED',
    executionId: null,
    startedAt: null,
  })
}

export function startProviderCreation(
  value: ProviderCreation,
  executionId: string,
  now: Date,
): ProviderCreation {
  const original = required(value)
  if (original.state !== 'PREPARED' || !Number.isFinite(now.getTime())) return invalid()
  return required({ ...original, state: 'EXECUTING', executionId, startedAt: now.toISOString() })
}

export function observeUnknownProviderCreation(value: ProviderCreation): ProviderCreation {
  const original = required(value)
  if (original.state !== 'EXECUTING' && original.state !== 'UNKNOWN') return invalid()
  return { ...original, state: 'UNKNOWN' }
}

export function confirmProviderCreation(value: ProviderCreation): ProviderCreation {
  const original = required(value)
  if (original.state === 'PREPARED') return invalid()
  return { ...original, state: 'CONFIRMED' }
}

function required(value: unknown): ProviderCreation {
  return readProviderCreation(value) ?? invalid()
}
