import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import type { HostingPolicyService } from '../../src/application/studio/hosting-policy.service'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { studioHostingRoutes } from '../../src/interfaces/http/routes/studio-hosting.routes'

/** The owner's real private route and error policy, on a disposable loopback listener. */
export async function createStudioHostingNode(options: {
  hostingPolicy?: HostingPolicyService
  internalToken?: string
}) {
  const logger = createLogger({ level: 'error' })
  const app = new Elysia({ prefix: '/members/internal' })
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const result = buildErrorResponse({ code, error, logger })
      set.status = result.status
      return result.body
    })
    .use(studioHostingRoutes(options))
  app.listen({ port: 0, hostname: '127.0.0.1' })
  if (!app.server) throw new Error('O nó Members não iniciou.')
  return {
    url: `http://127.0.0.1:${app.server.port}`,
    dispose: async () => {
      // This helper owns the listener. Retire pooled keep-alive connections as well.
      if (app.server) await app.stop(true)
    },
  }
}
