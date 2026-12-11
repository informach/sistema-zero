import {
  DecideGuardianReviewSchema,
  GuardianReviewInspectionSchema,
  GuardianReviewLookupPageSchema,
  GuardianReviewLookupQuerySchema,
  GuardianReviewPageQuerySchema,
  GuardianReviewPageSchema,
  GuardianReviewPreviewQuerySchema,
  GuardianReviewPreviewSchema,
  GuardianReviewReceiptSchema,
  PrepareGuardianReviewSchema,
} from '@sistemazero/core/family-identity/guardian-review'
import {
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  readJsonBodyWithLimit,
} from '@sistemazero/core/http'
import { IdentityUuidSchema, TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import type { Logger } from '@sistemazero/core/logging'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isSameOriginRequest } from '../lib/csrf'
import { GUARDIAN_REVIEW_DOCUMENT_HEADER } from '../lib/guardian-review-document'
import type { SessionUser } from '../lib/types'
import type { CallOpts, GatewayResponse } from './gateway'

type Context = { params: Promise<{ id: string }> }
type Dependencies = {
  session(request: Request): Promise<SessionUser | Response>
  gateway(path: string, options: CallOpts): Promise<GatewayResponse>
  logger: Logger
}
const messages: Record<string, string> = {
  UNAUTHORIZED: 'Entre novamente com sua conta da equipe.',
  FORBIDDEN: 'Sua conta não pode realizar esta revisão.',
  REGULAR_SESSION_REQUIRED: 'Entre novamente com sua própria conta da equipe.',
  SESSION_CHANGED: 'A sessão mudou. Reabra esta página antes de continuar.',
  PARENT_REAUTH_REQUIRED: 'Confirme sua identidade antes de continuar a revisão.',
  PROFILE_NOT_FOUND: 'Este caso ou perfil não está disponível para esta conta.',
  FAMILY_STATE_CONFLICT: 'O perfil precisa de regularização antes desta alteração.',
  GUARDIAN_VERSION_CONFLICT:
    'Os fatos ou o caso mudaram. Confira a inspeção atual antes de decidir.',
  TOO_MANY_REQUESTS: 'Aguarde um pouco antes de tentar novamente.',
  VALIDATION_ERROR: 'Confira a pessoa, o perfil e a operação selecionados.',
  PAYLOAD_TOO_LARGE: 'O pedido ultrapassa o limite permitido.',
  FAMILY_AUTHORITY_UNAVAILABLE: 'Não conseguimos conferir este caso agora. Tente novamente.',
}
const response = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { 'cache-control': 'private, no-store' } })
const error = (code: string, status: number) =>
  response({ error: { code, message: messages[code] } }, status)
const invalid = () => error('VALIDATION_ERROR', 400)
const unavailable = () => error('FAMILY_AUTHORITY_UNAVAILABLE', 503)
function strictSearch(request: Request, allowed: readonly string[]) {
  const search = new URL(request.url).searchParams
  for (const key of search.keys())
    if (!allowed.includes(key) || search.getAll(key).length !== 1) return null
  return search
}

/** Sessão própria estrita da equipe + SID do documento; o Auth repete papel, janela e conflito. */
export function createGuardianReviewAdminHandlers(deps: Dependencies) {
  async function run(request: Request, work: () => Promise<Response>) {
    try {
      request.signal.throwIfAborted()
      const current = await deps.session(request)
      if (current instanceof Response) {
        current.headers.set('cache-control', 'private, no-store')
        return current
      }
      if (current.status !== 'active' || !TEAM_ADMIN_ROLES.some((role) => role === current.role))
        return error('FORBIDDEN', 403)
      if (
        !IdentityUuidSchema.safeParse(current.id).success ||
        !IdentityUuidSchema.safeParse(current.regularSessionId).success
      )
        return error('REGULAR_SESSION_REQUIRED', 403)
      if (request.headers.get(GUARDIAN_REVIEW_DOCUMENT_HEADER) !== current.regularSessionId)
        return error('SESSION_CHANGED', 409)
      if (
        request.method !== 'GET' &&
        !isSameOriginRequest({
          secFetchSite: request.headers.get('sec-fetch-site'),
          origin: request.headers.get('origin'),
          host:
            request.headers.get('x-forwarded-host') ??
            request.headers.get('host') ??
            new URL(request.url).host,
        })
      )
        return error('FORBIDDEN', 403)
      request.signal.throwIfAborted()
      return await work()
    } catch (cause) {
      request.signal.throwIfAborted()
      if (cause instanceof RequestBodyTooLargeError) return error('PAYLOAD_TOO_LARGE', 413)
      if (cause instanceof InvalidJsonBodyError) return invalid()
      deps.logger.error('admin.guardian_review.unavailable', {
        error: cause instanceof Error ? cause.name : 'unknown',
      })
      return unavailable()
    }
  }
  function upstream(result: GatewayResponse) {
    const envelope = z.object({ error: z.object({ code: z.string() }) }).safeParse(result.body)
    const code = envelope.success ? envelope.data.error.code : null
    const statuses: Record<string, number> = {
      UNAUTHORIZED: 401,
      FORBIDDEN: 403,
      PARENT_REAUTH_REQUIRED: 403,
      PROFILE_NOT_FOUND: 404,
      FAMILY_STATE_CONFLICT: 409,
      GUARDIAN_VERSION_CONFLICT: 409,
      TOO_MANY_REQUESTS: 429,
      FAMILY_AUTHORITY_UNAVAILABLE: 503,
    }
    return code && statuses[code] === result.status ? error(code, result.status) : unavailable()
  }
  async function checked<T>(
    request: Request,
    path: string,
    options: CallOpts,
    schema: z.ZodType<T>,
    status = 200,
  ) {
    const result = await deps.gateway(path, {
      ...options,
      signal: request.signal,
      timeoutMs: 15000,
    })
    request.signal.throwIfAborted()
    if (result.status !== status) return upstream(result)
    const parsed = schema.safeParse(result.body)
    return parsed.success ? response(parsed.data, status) : unavailable()
  }
  return {
    lookup: (request: Request) =>
      run(request, async () => {
        const search = strictSearch(request, ['kind', 'q', 'after', 'limit'])
        if (!search) return invalid()
        const rawLimit = search.get('limit')
        if (rawLimit !== null && !/^\d+$/.test(rawLimit)) return invalid()
        const query = GuardianReviewLookupQuerySchema.safeParse({
          kind: search.get('kind'),
          q: search.get('q'),
          after: search.get('after'),
          limit: rawLimit === null ? undefined : Number(rawLimit),
        })
        if (!query.success) return invalid()
        return checked(
          request,
          '/auth/admin/guardian-review-lookup',
          { query: query.data },
          GuardianReviewLookupPageSchema.refine(
            (page) =>
              page.kind === query.data.kind &&
              page.q === query.data.q &&
              page.items.length <= query.data.limit &&
              (page.nextCursor === null ||
                (page.items.length === query.data.limit &&
                  page.nextCursor === page.items.at(-1)?.id)),
          ),
        )
      }),
    preview: (request: Request) =>
      run(request, async () => {
        const search = strictSearch(request, ['profileId', 'targetUserId'])
        if (!search) return invalid()
        const query = GuardianReviewPreviewQuerySchema.safeParse({
          profileId: search.get('profileId'),
          targetUserId: search.get('targetUserId'),
        })
        if (!query.success) return invalid()
        return checked(
          request,
          '/auth/admin/guardian-review-preview',
          { query: query.data },
          GuardianReviewPreviewSchema.refine(
            (view) =>
              view.profileId === query.data.profileId &&
              view.targetUserId === query.data.targetUserId,
          ),
        )
      }),
    list: (request: Request) =>
      run(request, async () => {
        const search = strictSearch(request, ['after', 'limit'])
        if (!search) return invalid()
        const rawLimit = search.get('limit')
        if (rawLimit !== null && !/^\d+$/.test(rawLimit)) return invalid()
        const query = GuardianReviewPageQuerySchema.safeParse({
          after: search.get('after'),
          limit: rawLimit === null ? undefined : Number(rawLimit),
        })
        if (!query.success) return invalid()
        return checked(
          request,
          '/auth/admin/guardian-review-cases',
          { query: query.data },
          GuardianReviewPageSchema.refine(
            (page) =>
              page.cases.length <= query.data.limit &&
              page.cases.every((view) => !view.canAccept) &&
              (page.nextCursor === null ||
                (page.cases.length === query.data.limit &&
                  page.cases.at(-1)?.receipt.caseId === page.nextCursor)),
          ),
        )
      }),
    prepare: (request: Request) =>
      run(request, async () => {
        const command = PrepareGuardianReviewSchema.safeParse(
          await readJsonBodyWithLimit(request, 8192, request.signal),
        )
        if (!command.success) return invalid()
        return checked(
          request,
          '/auth/admin/guardian-review-cases',
          { method: 'POST', body: command.data },
          GuardianReviewReceiptSchema.refine(
            (receipt) =>
              receipt.caseId === command.data.requestId &&
              receipt.profileId === command.data.profileId &&
              receipt.targetUserId === command.data.targetUserId &&
              receipt.reason === command.data.reason &&
              receipt.operation === command.data.operation &&
              receipt.permissions.length === command.data.permissions.length &&
              receipt.permissions.every((permission) =>
                command.data.permissions.includes(permission),
              ),
          ),
          201,
        )
      }),
    inspect: (request: Request, context: Context) =>
      run(request, async () => {
        const id = IdentityUuidSchema.safeParse((await context.params).id)
        if (!id.success) return invalid()
        return checked(
          request,
          `/auth/admin/guardian-review-cases/${id.data}`,
          {},
          GuardianReviewInspectionSchema.refine(
            (inspection) => inspection.receipt.caseId === id.data,
          ),
        )
      }),
    decide: (request: Request, context: Context) =>
      run(request, async () => {
        const id = IdentityUuidSchema.safeParse((await context.params).id)
        const command = DecideGuardianReviewSchema.omit({ caseId: true }).safeParse(
          await readJsonBodyWithLimit(request, 8192, request.signal),
        )
        if (!id.success || !command.success) return invalid()
        return checked(
          request,
          `/auth/admin/guardian-review-cases/${id.data}/decision`,
          { method: 'POST', body: command.data },
          GuardianReviewReceiptSchema.refine(
            (receipt) =>
              receipt.caseId === id.data &&
              (command.data.decision === 'decline'
                ? receipt.state === 'declined'
                : receipt.state === 'approved' ||
                  (receipt.state === 'awaiting_acceptance' &&
                    receipt.operation === 'recognize_guardianship')),
          ),
        )
      }),
  }
}
