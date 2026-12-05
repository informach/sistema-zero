import {
  aiCompleteRequestSchema,
  aiGenerationLookupRequestSchema,
  aiTranscribeRequestSchema,
} from '@sistemazero/ai-contracts'
import { ValidationError } from '@sistemazero/core/errors'
import { PayloadTooLargeError } from '@sistemazero/core/http'
import type { Logger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import type { ZodType } from 'zod'
import type { AdminService } from '../../application/admin.service'
import type { AiEngine } from '../../application/engine'
import { assertInternalCaller, requireAdmin, requireStaff, resolveConsumer } from './auth'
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

  const admin = new Elysia({ prefix: '/ai/admin' })
    .onBeforeHandle(({ headers }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    })
    .get('/spend', ({ headers }) => {
      requireStaff(headers, deps.requireStaff)
      return deps.admin.spendView()
    })
    .get('/settings', ({ headers }) => {
      requireStaff(headers, deps.requireStaff)
      return deps.admin.settingsView()
    })
    .put('/settings', ({ headers, body }) => {
      const userId = requireAdmin(headers, deps.requireStaff)
      return deps.admin.saveSettings((body as { settings?: unknown } | null)?.settings, userId)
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
