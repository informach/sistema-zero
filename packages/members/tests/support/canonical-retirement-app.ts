import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { CanonicalCreationRetirementService } from '../../src/application/admin/creation-cleanup/canonical-creation-retirement.service'
import { DrizzleCanonicalCreationRetirementRepository } from '../../src/infrastructure/persistence/drizzle/canonical-creation-retirement.repository'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { canonicalCreationRetirementRoutes } from '../../src/interfaces/http/routes/canonical-creation-retirement.routes'

/** Fronteira real com o mesmo serviço/repositório; sem adicionar Elysia ao aplicativo Next. */
export function createCanonicalRetirementTestApp(
  db: Database,
  clock: () => Date,
): {
  handle(request: Request): Promise<Response>
} {
  const app = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = result.status
      return result.body
    })
    .use(
      canonicalCreationRetirementRoutes({
        internalToken: 'test-retirement-private',
        service: new CanonicalCreationRetirementService(
          new DrizzleCanonicalCreationRetirementRepository(db, clock),
          clock,
        ),
      }),
    )
  return { handle: async (request) => app.handle(request) }
}
