/**
 * Lote V7a2: o impasse (40P01) é uma falha de "tente de novo", como a espera de trava (55P03) e o
 * prazo do comando (57014). Em todos, o Postgres desfaz a transação inteira, e quem chama só
 * converte depois de a transação rejeitar.
 */
import { describe, expect, test } from 'bun:test'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { LearningStorageUnavailableError } from '../../src/domain/learning/learning-storage.errors'
import { withPrivateLearningStorage } from '../../src/infrastructure/persistence/drizzle/private-learning-storage'
import {
  sqlFailureMatches,
  transientSqlFailure,
} from '../../src/infrastructure/persistence/drizzle/transient-sql-failure'

/** O erro do driver embrulhado como o Drizzle faz (uma ou mais camadas de `cause`). */
function driverError(code: string, layers = 1) {
  let error: Error & { code?: string; cause?: unknown } = Object.assign(new Error('driver'), {
    code,
  })
  for (let layer = 0; layer < layers; layer++)
    error = Object.assign(new Error('Failed query'), { cause: error })
  return error
}

describe('as falhas passageiras do SQL', () => {
  test('a espera de trava, o prazo do comando e o impasse, em qualquer camada', () => {
    for (const code of ['55P03', '57014', '40P01'])
      for (const layers of [0, 1, 3])
        expect(transientSqlFailure(driverError(code, layers))).toBe(true)
  })

  test('o resto não é passageiro: violação, serialização, erro de sintaxe e erro sem código', () => {
    for (const code of ['23505', '23514', '40001', '42804', 'PZ004'])
      expect(transientSqlFailure(driverError(code))).toBe(false)
    expect(transientSqlFailure(new Error('deadlock detected'))).toBe(false)
    expect(transientSqlFailure(null)).toBe(false)
    // Um ciclo de `cause` não trava a busca.
    const loop: Error & { cause?: unknown } = new Error('loop')
    loop.cause = loop
    expect(sqlFailureMatches(loop, ['40P01'])).toBe(false)
  })

  test('o impasse numa gravação privada vira "sessão indisponível" (tente de novo), não o erro de guardar', async () => {
    const failure = (cause: unknown) =>
      withPrivateLearningStorage(() => Promise.reject(cause)).then(
        () => null,
        (error: unknown) => error,
      )
    expect(await failure(driverError('40P01', 2))).toBeInstanceOf(LearningIdentityUnavailableError)
    expect(await failure(driverError('23505', 2))).toBeInstanceOf(LearningStorageUnavailableError)
  })
})
