import { expect, test } from 'bun:test'
import { ValidationError } from '@sistemazero/core/errors'
import {
  ForbiddenError,
  PayloadTooLargeError,
  TooManyRequestsError,
  UnauthorizedError,
} from '@sistemazero/core/http'
import { PintaPaletteWriteError } from '../../src/domain/creations/pinta-palette-write'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { withPrivateLearningStorage } from '../../src/infrastructure/persistence/drizzle/private-learning-storage'

test('cerca privada conserva recusas tipadas, conflitos, validação e prazo', async () => {
  for (const error of [
    new PintaPaletteWriteError('ticket-invalid'),
    new ForbiddenError(),
    new UnauthorizedError(),
    new PayloadTooLargeError(),
    new TooManyRequestsError(1),
    new ValidationError('Inválido.'),
    new LearningConflictError(),
    new LearningIdentityUnavailableError(),
  ])
    expect(
      await withPrivateLearningStorage(async () => {
        throw error
      }).then(
        () => null,
        (e: unknown) => e,
      ),
    ).toBe(error)
})

test('falha inesperada não transporta texto, SQL, parâmetros nem causa, mesmo se imitar o nome de um erro permitido', async () => {
  const secret = 'Texto privado da prova',
    failure = Object.assign(new Error(secret), {
      name: 'ForbiddenError',
      query: secret,
      params: [secret],
      cause: new Error(secret),
    }),
    error = await withPrivateLearningStorage(async () => {
      throw failure
    }).then(
      () => null,
      (e: unknown) => e,
    )
  expect(error).toHaveProperty('code', 'LEARNING_STORAGE_UNAVAILABLE')
  for (const key of ['query', 'params', 'cause']) expect(error).not.toHaveProperty(key)
  expect(error instanceof Error ? `${error.message}\n${error.stack}` : String(error)).not.toContain(
    secret,
  )
})
