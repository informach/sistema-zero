import {
  FAMILY_DEPENDENCY_FACTS_PATH,
  type FamilyDependencyFacts,
} from '@sistemazero/core/family-continuity'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import { requireInternalFactSource } from '../internal-auth'

/** Preparada para o consumidor financeiro Members; não é uma rota de navegador. */
export function familyDependencyFactsRoutes(deps: {
  reader: { read(input: unknown): Promise<FamilyDependencyFacts> }
  internalToken: string | undefined
}) {
  return new Elysia().post(FAMILY_DEPENDENCY_FACTS_PATH, ({ body, headers, set }) => {
    requireInternalFactSource(headers, deps.internalToken)
    if (headers['x-consumer-id'] !== 'members')
      throw new UnauthorizedError('Origem interna inválida.')
    set.headers['cache-control'] = 'private, no-store'
    return deps.reader.read(body)
  })
}
