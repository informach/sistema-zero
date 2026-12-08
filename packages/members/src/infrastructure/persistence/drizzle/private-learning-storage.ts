import { DomainError } from '@sistemazero/core/errors'
import {
  ForbiddenError,
  PayloadTooLargeError,
  TooManyRequestsError,
  UnauthorizedError,
} from '@sistemazero/core/http'
import { PintaCausalError } from '../../../domain/creations/pinta-causal-graph'
import { PintaPaletteWriteError } from '../../../domain/creations/pinta-palette-write'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import { LearningStorageUnavailableError } from '../../../domain/learning/learning-storage.errors'
import { transientSqlFailure } from './transient-sql-failure'

/** A transação deve encerrar/retroceder antes de a falha privada chegar ao transporte ou logger. */
export async function withPrivateLearningStorage<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation()
  } catch (error) {
    if (
      error instanceof DomainError ||
      error instanceof ForbiddenError ||
      error instanceof UnauthorizedError ||
      error instanceof PayloadTooLargeError ||
      error instanceof TooManyRequestsError ||
      error instanceof PintaCausalError ||
      error instanceof PintaPaletteWriteError
    )
      throw error
    // A original segue em `cause` (só no processo, para o diagnóstico; a resposta leva o código).
    if (transientSqlFailure(error)) throw new LearningIdentityUnavailableError(error)
    throw new LearningStorageUnavailableError(error)
  }
}
