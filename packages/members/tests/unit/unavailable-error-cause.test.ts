/**
 * Lote V7a2 (observabilidade): a falha inesperada que a persistência troca por "indisponível" leva a
 * original em `cause`, só no processo. A resposta HTTP segue com o código e a mensagem de sempre,
 * sem a causa, e o tratador não registra o erro de domínio.
 */
import { describe, expect, test } from 'bun:test'
import { createLogger } from '@sistemazero/core/logging'
import { CreationHistoryUnavailableError } from '../../src/domain/creations/creation-history'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { LearningStorageUnavailableError } from '../../src/domain/learning/learning-storage.errors'
import { withPrivateLearningStorage } from '../../src/infrastructure/persistence/drizzle/private-learning-storage'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'

/** O erro do Postgres embrulhado como o Drizzle faz, com o SQL e um parâmetro privado. */
function sqlFailure(code: string) {
  const driver = Object.assign(new Error('invalid input value for enum creation_tool: "pensa-x"'), {
    code,
  })
  return Object.assign(new Error('Failed query: insert ... params: segredo-da-crianca'), {
    cause: driver,
  })
}
const failure = (work: () => Promise<unknown>) =>
  work().then(
    () => null,
    (error: unknown) => error,
  )

describe('a causa das falhas trocadas por indisponível', () => {
  test('a gravação privada guarda a original em cause (a de sempre e a passageira)', async () => {
    const original = sqlFailure('22P02')
    const masked = await failure(() => withPrivateLearningStorage(() => Promise.reject(original)))
    expect(masked).toBeInstanceOf(LearningStorageUnavailableError)
    expect((masked as Error).cause).toBe(original)
    expect((masked as LearningStorageUnavailableError).message).toBe(
      'Não foi possível guardar esta atividade agora. Tente novamente.',
    )
    const deadlock = sqlFailure('40P01')
    const transient = await failure(() =>
      withPrivateLearningStorage(() => Promise.reject(deadlock)),
    )
    expect(transient).toBeInstanceOf(LearningIdentityUnavailableError)
    expect((transient as Error).cause).toBe(deadlock)
    // Sem causa, nada muda.
    expect(new LearningStorageUnavailableError().cause).toBeUndefined()
    expect(new CreationHistoryUnavailableError().cause).toBeUndefined()
  })

  test('a resposta HTTP leva só o código e a mensagem, nunca a causa', () => {
    const logger = createLogger({ level: 'error' })
    for (const [error, bare] of [
      [
        new LearningStorageUnavailableError(sqlFailure('22P02')),
        new LearningStorageUnavailableError(),
      ],
      [
        new CreationHistoryUnavailableError(
          new LearningStorageUnavailableError(sqlFailure('22P02')),
        ),
        new CreationHistoryUnavailableError(),
      ],
    ] as const) {
      expect(error.cause).toBeDefined()
      const response = buildErrorResponse({ code: 'UNKNOWN', error, logger })
      const text = JSON.stringify(response.body)
      // O mesmo status e o mesmo corpo do erro sem causa.
      const plain = buildErrorResponse({ code: 'UNKNOWN', error: bare, logger })
      expect(response.status).toBe(plain.status)
      expect(text).toBe(JSON.stringify(plain.body))
      expect(text).toContain(error.code)
      expect(text).not.toContain('segredo-da-crianca')
      expect(text).not.toContain('creation_tool')
      expect(text).not.toContain('cause')
    }
  })
})
