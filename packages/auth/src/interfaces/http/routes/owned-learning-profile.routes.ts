import { UnauthorizedError } from '@sistemazero/core/http'
import {
  OWNED_LEARNING_PROFILE_PATH,
  OwnedLearningProfileRequestSchema,
} from '@sistemazero/core/learning-identity'
import { Elysia } from 'elysia'
import type { OwnedLearningProfileReader } from '../../../domain/ports/owned-learning-profile.port'
import { requireInternalFactSource } from '../internal-auth'

export function ownedLearningProfileRoutes(deps: {
  reader: OwnedLearningProfileReader
  internalToken: string | undefined
}) {
  return new Elysia().post(
    OWNED_LEARNING_PROFILE_PATH,
    ({ body, headers, set }) => {
      requireInternalFactSource(headers, deps.internalToken)
      if (!['members', 'hub'].includes(headers['x-consumer-id'] ?? ''))
        throw new UnauthorizedError('Origem interna inválida.')
      set.headers['cache-control'] = 'private, no-store'
      return deps.reader.read(body)
    },
    { body: OwnedLearningProfileRequestSchema.unwrap() },
  )
}
