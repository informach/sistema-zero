import {
  FamilyRenewalInspectionSchema,
  FamilyRenewalRetryReceiptSchema,
  FamilyRenewalReviewPageSchema,
  FamilyRenewalReviewQuerySchema,
  InspectFamilyRenewalSchema,
  RetryFamilyRenewalSchema,
} from '@sistemazero/core/commerce/family-renewal-review'
import {
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  readJsonBodyWithLimit,
} from '@sistemazero/core/http'
import { IdentityUuidSchema, TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import { z } from 'zod'
import { isSameOriginRequest } from '../lib/csrf'
import { GUARDIAN_REVIEW_DOCUMENT_HEADER } from '../lib/guardian-review-document'
import type { SessionUser } from '../lib/types'
import type { CallOpts, GatewayResponse } from './gateway'

type Dependencies = {
  session(request: Request): Promise<SessionUser | Response>
  gateway(path: string, options: CallOpts): Promise<GatewayResponse>
}
const response = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'cache-control': 'private, no-store' } })
const fail = (code: string, message: string, status: number) =>
  response({ error: { code, message } }, status)
const unavailable = () =>
  fail(
    'FAMILY_ACCOUNT_AUTHORITY_UNAVAILABLE',
    'Não foi possível conferir a renovação agora. Tente novamente.',
    503,
  )
const invalid = () => fail('INVALID_INPUT', 'Conferência inválida.', 400)
const refusal = z.object({ error: z.object({ code: z.string() }) })
const errors: Record<string, { status: number; message: string }> = {
  UNAUTHENTICATED: { status: 401, message: 'Entre novamente com sua conta da equipe.' },
  FAMILY_OPERATIONS_FORBIDDEN: {
    status: 403,
    message: 'Sua conta atual não pode realizar esta conferência.',
  },
  PARENT_REAUTH_REQUIRED: {
    status: 403,
    message: 'Confirme sua identidade e tente a ação novamente.',
  },
  FAMILY_ORDER_NOT_FOUND: { status: 404, message: 'Este pedido não está disponível.' },
  FAMILY_ORDER_CONFLICT: {
    status: 409,
    message: 'O pedido mudou. Confira novamente antes de retomar.',
  },
  RATE_LIMIT_EXCEEDED: { status: 429, message: 'Aguarde um pouco antes de tentar novamente.' },
}

/** BFF puro para sessão/documento, DTO estrito e resposta correlacionada; não escolhe nem cancela contratos. */
export function createFamilyRenewalReviewAdminHandlers(deps: Dependencies) {
  async function run<T>(
    request: Request,
    action: 'renewal-reviews' | 'renewal-inspect' | 'renewal-retry',
    work: (raw: unknown) => { command: unknown; schema: z.ZodType<T>; matches(value: T): boolean },
  ): Promise<Response> {
    try {
      request.signal.throwIfAborted()
      const current = await deps.session(request)
      if (current instanceof Response) {
        current.headers.set('cache-control', 'private, no-store')
        return current
      }
      const roles = action === 'renewal-retry' ? TEAM_ADMIN_ROLES : TEAM_ROLES
      if (current.status !== 'active' || !roles.some((role) => role === current.role))
        return fail('FORBIDDEN', 'Sem permissão para esta operação.', 403)
      if (
        !IdentityUuidSchema.safeParse(current.id).success ||
        !IdentityUuidSchema.safeParse(current.regularSessionId).success
      )
        return fail('UNAUTHENTICATED', 'Use sua sessão regular atual.', 401)
      if (request.headers.get(GUARDIAN_REVIEW_DOCUMENT_HEADER) !== current.regularSessionId)
        return fail('SESSION_CHANGED', 'A sessão mudou. Reabra esta página.', 409)
      if (
        !isSameOriginRequest({
          secFetchSite: request.headers.get('sec-fetch-site'),
          origin: request.headers.get('origin'),
          host:
            request.headers.get('x-forwarded-host') ??
            request.headers.get('host') ??
            new URL(request.url).host,
        })
      )
        return fail('FORBIDDEN', 'Origem não permitida.', 403)
      if (
        request.headers.has('content-encoding') ||
        !/^application\/json(?:;|$)/i.test(request.headers.get('content-type') ?? '')
      )
        return invalid()
      const prepared = work(await readJsonBodyWithLimit(request, 2048, request.signal))
      const result = await deps.gateway(`/funnel/internal/family-renewal-reviews/${action}`, {
        method: 'POST',
        body: prepared.command,
        signal: request.signal,
        timeoutMs: 7000,
      })
      request.signal.throwIfAborted()
      if (result.status !== 200) {
        const parsed = refusal.safeParse(result.body),
          error = parsed.success ? errors[parsed.data.error.code] : undefined
        return parsed.success && error?.status === result.status
          ? fail(parsed.data.error.code, error.message, error.status)
          : unavailable()
      }
      const parsed = prepared.schema.safeParse(result.body)
      return parsed.success && prepared.matches(parsed.data) ? response(parsed.data) : unavailable()
    } catch (cause) {
      request.signal.throwIfAborted()
      if (cause instanceof RequestBodyTooLargeError)
        return fail('PAYLOAD_TOO_LARGE', 'Pedido grande demais.', 413)
      if (cause instanceof InvalidJsonBodyError || cause instanceof z.ZodError) return invalid()
      return unavailable()
    }
  }
  return {
    list: (request: Request) =>
      run<z.output<typeof FamilyRenewalReviewPageSchema>>(request, 'renewal-reviews', (raw) => {
        const command = FamilyRenewalReviewQuerySchema.parse(raw)
        return {
          command,
          schema: FamilyRenewalReviewPageSchema,
          matches: (value) => value.items.length <= command.limit,
        }
      }),
    inspect: (request: Request) =>
      run<z.output<typeof FamilyRenewalInspectionSchema>>(request, 'renewal-inspect', (raw) => {
        const command = InspectFamilyRenewalSchema.parse(raw)
        return {
          command,
          schema: FamilyRenewalInspectionSchema,
          matches: (value) =>
            value.inspectionId === command.requestId &&
            value.snapshot.operationId === command.operationId,
        }
      }),
    retry: (request: Request) =>
      run<z.output<typeof FamilyRenewalRetryReceiptSchema>>(request, 'renewal-retry', (raw) => {
        const command = RetryFamilyRenewalSchema.parse(raw)
        return {
          command,
          schema: FamilyRenewalRetryReceiptSchema,
          matches: (value) =>
            value.operationId === command.operationId &&
            value.inspectionId === command.inspectionId &&
            value.requestId === command.requestId,
        }
      }),
  }
}
