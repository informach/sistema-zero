import {
  aiCompleteRequestSchema,
  aiGenerationLookupRequestSchema,
  aiSettingsUpdateRequestSchema,
  aiTranscribeRequestSchema,
} from '@sistemazero/ai-contracts'
import { ValidationError } from '@sistemazero/core/errors'
import { ForbiddenError, PayloadTooLargeError, UnauthorizedError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { Logger } from '@sistemazero/core/logging'
import {
  KIDS_IDENTITY_HEADERS,
  REGULAR_SESSION_HEADER,
  SESSION_EXPIRATION_HEADER,
} from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import type { ZodType } from 'zod'
import type { AdminService } from '../../application/admin.service'
import type { AiEngine } from '../../application/engine'
import {
  type AiAdminAuthoritySource,
  AiAdminAuthorityUnavailableError,
  type AiAdminOperation,
} from '../../domain/current-admin-authority'
import { assertInternalCaller, resolveConsumer } from './auth'
import { buildErrorResponse } from './error-handler'

export type ReadinessProbe = () => Promise<{ ready: boolean; checks: Record<string, string> }>

export interface HttpDeps {
  logger: Logger
  internalToken: string
  requireStaff: boolean
  maxBodyBytes: number
  readiness: ReadinessProbe
  engine: AiEngine
  admin: AdminService
  adminAuthority?: AiAdminAuthoritySource
}

const OVERSIZE = new WeakSet<Request>()

function parse<T>(schema: ZodType<T>, body: unknown): T {
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    throw new ValidationError(
      `Pedido inválido${issue ? ` (${issue.path.join('.')}: ${issue.message})` : ''}`,
    )
  }
  return parsed.data
}

/**
 * Rotas do serviço de IA. Todas exigem o token interno do gateway; as `/ai/internal/*` exigem
 * ainda um consumidor HMAC conhecido, e as `/ai/admin/*` o papel de equipe (escrita só admin).
 */
export function createServer(deps: HttpDeps) {
  const app = new Elysia({ serve: { maxRequestBodySize: deps.maxBodyBytes } })
    .onRequest(({ request, set }) => {
      if (['/ai/admin/settings', '/ai/admin/spend'].includes(new URL(request.url).pathname))
        set.headers['cache-control'] = 'private, no-store'
    })
    .onParse({ as: 'global' }, async ({ request, contentType }) => {
      const declared = Number(request.headers.get('content-length') ?? '0')
      if (Number.isFinite(declared) && declared > deps.maxBodyBytes) {
        OVERSIZE.add(request)
        return undefined
      }
      if (contentType?.includes('application/json')) {
        const text = await request.text()
        if (Buffer.byteLength(text, 'utf8') > deps.maxBodyBytes) {
          OVERSIZE.add(request)
          return {}
        }
        try {
          return text.length > 0 ? JSON.parse(text) : {}
        } catch {
          throw new ValidationError('Corpo da requisição inválido')
        }
      }
      return undefined
    })
    .onTransform({ as: 'global' }, ({ request }) => {
      if (OVERSIZE.has(request))
        throw new PayloadTooLargeError('Corpo da requisição excede o limite')
    })
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const { status, body } = buildErrorResponse({ code, error, logger: deps.logger })
      set.status = status
      return body
    })

  const internal = new Elysia({ prefix: '/ai/internal' })
    .onBeforeHandle(({ headers }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      resolveConsumer(headers)
    })
    .post('/complete', ({ body, headers, request }) =>
      deps.engine.complete(
        parse(aiCompleteRequestSchema, body),
        resolveConsumer(headers),
        request.signal,
      ),
    )
    .post('/transcribe', ({ body, headers, request }) =>
      deps.engine.transcribe(
        parse(aiTranscribeRequestSchema, body),
        resolveConsumer(headers),
        request.signal,
      ),
    )
    .post('/generations/lookup', ({ body }) =>
      deps.engine.lookupGeneration(parse(aiGenerationLookupRequestSchema, body)),
    )
    .get('/status', () => deps.engine.status())

  const authorize = async (
    headers: Record<string, string | undefined>,
    operation: AiAdminOperation,
    command: unknown,
  ) => {
    if (
      headers['x-auth-impersonator-id'] ||
      headers['x-auth-impersonation-mode'] ||
      headers['x-auth-account-id'] ||
      headers['x-auth-profile-id'] ||
      headers['x-auth-desktop-device-id'] ||
      headers[KIDS_IDENTITY_HEADERS.context]
    )
      throw new ForbiddenError('Use a própria sessão regular da equipe.')
    const user = IdentityUuidSchema.safeParse(headers['x-auth-user-id']),
      sid = IdentityUuidSchema.safeParse(headers[REGULAR_SESSION_HEADER]),
      expiry = headers[SESSION_EXPIRATION_HEADER]
    if (!user.success || !sid.success || !expiry)
      throw new UnauthorizedError('Sessão regular necessária.')
    if (!deps.adminAuthority) throw new AiAdminAuthorityUnavailableError()
    try {
      return await deps.adminAuthority.capture(
        { userId: user.data, sessionId: sid.data, sessionExpiresAt: expiry },
        operation,
        command,
      )
    } catch (error) {
      if (error instanceof ForbiddenError) throw error
      throw new AiAdminAuthorityUnavailableError()
    }
  }
  const admin = new Elysia({ prefix: '/ai/admin' })
    .onBeforeHandle(({ headers }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    })
    .get('/spend', async ({ headers }) => {
      return deps.admin.spendView(await authorize(headers, 'spend_read', {}))
    })
    .get('/settings', async ({ headers }) => {
      return deps.admin.settingsView(await authorize(headers, 'settings_read', {}))
    })
    .put('/settings', async ({ headers, body }) => {
      const parsed = parse(aiSettingsUpdateRequestSchema, body)
      const authority = await authorize(headers, 'settings_write', parsed)
      return deps.admin.saveSettings(
        parsed.settings,
        authority.actorId,
        parsed.expectedVersion,
        authority,
      )
    })

  return app
    .get('/health', () => ({ status: 'ok' }))
    .get('/readyz', async ({ set }) => {
      const result = await deps.readiness()
      if (!result.ready) set.status = 503
      return { status: result.ready ? 'ok' : 'unavailable', checks: result.checks }
    })
    .use(internal)
    .use(admin)
}
