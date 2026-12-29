/** Package-owned HTTP composition for the cross-package probe; exposes only Request→Response. */
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { nativeFreeCreationsRoutes } from '../../src/interfaces/http/routes/native-free-creations.routes'

export function createNativeFreeCreationsProbeHttp(
  deps: Parameters<typeof nativeFreeCreationsRoutes>[0],
) {
  const app = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const mapped = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = mapped.status
      return mapped.body
    })
    .use(nativeFreeCreationsRoutes(deps))
  return { handle: (request: Request) => app.handle(request) }
}
