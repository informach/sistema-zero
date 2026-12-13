import { expect, mock, test } from 'bun:test'
import { createLogger, type Logger } from '@sistemazero/core/logging'
import {
  HubActorIdentityDeniedError,
  HubActorIdentityUnavailableError,
} from '../../src/domain/identity/hub-actor-identity'
import { HubGeneralStorageUnavailableError } from '../../src/domain/identity/hub-general-context'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'

test('falhas de disponibilidade registram somente status e código público', () => {
  const warn = mock<Logger['warn']>(() => {})
  const logger = { ...createLogger(), warn }
  for (const error of [
    new HubActorIdentityUnavailableError(),
    new HubGeneralStorageUnavailableError(),
  ]) {
    // A telemetria não copia mensagem, stack, causa nem propriedades privadas.
    Object.assign(error, { privateContext: 'token-and-personal-data' })
    error.message = 'private request contents'
    const response = buildErrorResponse({ code: 'UNKNOWN', error, logger })
    expect(response.status).toBe(503)
    expect(response.headers?.['x-sz-planned-pause']).toBeUndefined()
    expect(warn.mock.calls.at(-1)).toEqual([
      'domain.unavailable',
      { code: error.code, status: 503 },
    ])
  }
  expect(warn).toHaveBeenCalledTimes(2)
})

test('recusas de autorização esperadas não viram incidentes de disponibilidade', () => {
  const warn = mock<Logger['warn']>(() => {})
  const response = buildErrorResponse({
    code: 'UNKNOWN',
    error: new HubActorIdentityDeniedError(),
    logger: { ...createLogger(), warn },
  })
  expect(response.status).toBe(403)
  expect(warn).not.toHaveBeenCalled()
})
