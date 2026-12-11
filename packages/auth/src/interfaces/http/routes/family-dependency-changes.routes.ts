import {
  FAMILY_DEPENDENCY_CHANGES_CLAIM_PATH,
  FAMILY_DEPENDENCY_CHANGES_ACK_PATH,
  type FamilyDependencyChangesClaimResponse,
  type FamilyDependencyChangesAckResponse,
} from '@sistemazero/core/family-continuity'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import { requireInternalFactSource } from '../internal-auth'

export function familyDependencyChangesRoutes(deps: {
  changes: {
    claim(input: unknown): Promise<FamilyDependencyChangesClaimResponse>
    ack(input: unknown): Promise<FamilyDependencyChangesAckResponse>
  }
  internalToken: string | undefined
}) {
  const authorize = (headers: Record<string, string | undefined>) => {
    requireInternalFactSource(headers, deps.internalToken)
    if (headers['x-consumer-id'] !== 'members')
      throw new UnauthorizedError('Origem interna inválida.')
  }
  return new Elysia()
    .post(FAMILY_DEPENDENCY_CHANGES_CLAIM_PATH, ({ body, headers, set }) => {
      authorize(headers)
      set.headers['cache-control'] = 'private, no-store'
      return deps.changes.claim(body)
    })
    .post(FAMILY_DEPENDENCY_CHANGES_ACK_PATH, ({ body, headers, set }) => {
      authorize(headers)
      set.headers['cache-control'] = 'private, no-store'
      return deps.changes.ack(body)
    })
}
