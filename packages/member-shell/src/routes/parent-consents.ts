import {
  ConsentDecisionSchema,
  ConsentSelectionSchema,
  consentContextKey,
  ParentConsentChangesSchema,
  ParentConsentOverviewSchema,
  ParentConsentReviewSchema,
  ParentSupportViewsSchema,
  RecordConsentCommandSchema,
} from '@sistemazero/core/consents'
import { RequestBodyTooLargeError, readJsonBodyWithLimit } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import { isSameOriginRequest } from '../lib/csrf'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import type { SessionModule } from '../server/session'
import { readParentDocumentSession } from './parent-document-session'
import { createParentReportRoute } from './parent-report-source'

type ConsentGateway = (
  path: string,
  options: {
    method?: 'GET' | 'POST'
    body?: unknown
    query?: Record<string, string | undefined>
    signal: AbortSignal
  },
) => Promise<GatewayResponse>
type RouteContext = { params: Promise<{ id: string }> }
function response(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'cache-control': 'private, no-store' } })
}
function error(code: string, message: string, status: number) {
  return response({ error: { code, message } }, status)
}
function unavailable() {
  return error('SERVICE_UNAVAILABLE', 'Não conseguimos confirmar as autorizações agora.', 503)
}
function invalid() {
  return error('VALIDATION_ERROR', 'Revise a autorização selecionada antes de continuar.', 400)
}
function upstreamError(result: GatewayResponse) {
  const body = result.body
  const code =
    body &&
    typeof body === 'object' &&
    'error' in body &&
    body.error &&
    typeof body.error === 'object' &&
    'code' in body.error
      ? body.error.code
      : null
  if (result.status === 401)
    return error('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
  if (result.status === 403)
    return code === 'PARENT_REAUTH_REQUIRED'
      ? error('PARENT_REAUTH_REQUIRED', 'Entre novamente para confirmar esta decisão.', 403)
      : error('FORBIDDEN', 'Esta decisão não está disponível para sua conta.', 403)
  if (result.status === 404 && code === 'PROFILE_NOT_FOUND')
    return error(
      'PROFILE_NOT_FOUND',
      'Estas autorizações não estão disponíveis para sua conta.',
      404,
    )
  if (result.status === 409) {
    if (code === 'SESSION_CHANGED')
      return error('SESSION_CHANGED', 'A sessão mudou. Abra esta página novamente.', 409)
    const messages = {
      CONSENT_VERSION_CONFLICT: 'Esta decisão mudou. Confira o estado atual antes de continuar.',
      CONSENT_POLICY_UNAVAILABLE: 'O texto mudou ou foi retirado. Confira o estado atual.',
      CONSENT_WITHDRAW_REQUIRED: 'Retire sua negativa anterior antes de registrar um novo aceite.',
      CONSENT_IDEMPOTENCY_CONFLICT:
        'Esta tentativa já foi usada para outra decisão. Confira o que foi registrado.',
    }
    for (const [key, message] of Object.entries(messages))
      if (key === code) return error(key, message, 409)
  }
  return unavailable()
}

/** No financial-owner lookup: Auth verifies the current guardian and purpose-specific authority. */
export function createParentConsentRoutes(
  session: Pick<SessionModule, 'getSession'>,
  gateway: ConsentGateway,
) {
  const actor = (request: Request) => readParentDocumentSession(session, request)
  return {
    GET: async (request: Request, context: RouteContext) => {
      const parent = await actor(request)
      if (parent instanceof Response) return parent
      const profileId = IdentityUuidSchema.safeParse((await context.params).id)
      if (!profileId.success) return invalid()
      const params = new URL(request.url).searchParams
      if ([...params.keys()].some((key) => !['purpose', 'contextKind', 'contextId'].includes(key)))
        return invalid()
      const kind = params.get('contextKind'),
        contextId = params.get('contextId')
      if ((kind === 'platform') !== (contextId === null)) return invalid()
      const selection = ConsentSelectionSchema.safeParse({
        profileId: profileId.data,
        purpose: params.get('purpose'),
        context:
          kind === 'platform'
            ? { kind }
            : kind === 'workshop_session'
              ? { kind, sessionId: contextId }
              : { kind, institutionId: contextId },
      })
      if (!selection.success) return invalid()
      const result = await gateway(`/auth/profiles/${profileId.data}/consents/review`, {
        signal: request.signal,
        query: {
          purpose: selection.data.purpose,
          contextKind: kind ?? undefined,
          contextId: contextId ?? undefined,
        },
      })
      request.signal.throwIfAborted()
      if (result.status !== 200) return upstreamError(result)
      const parsed = ParentConsentReviewSchema.safeParse(result.body)
      if (
        !parsed.success ||
        parsed.data.selection.profileId !== profileId.data ||
        parsed.data.selection.purpose !== selection.data.purpose ||
        consentContextKey(parsed.data.selection.context) !==
          consentContextKey(selection.data.context)
      )
        return unavailable()
      return response(parsed.data)
    },
    POST: async (request: Request, context: RouteContext) => {
      const parent = await actor(request)
      if (parent instanceof Response) return parent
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
        return error('FORBIDDEN', 'Abra a área dos responsáveis para continuar.', 403)
      const profileId = IdentityUuidSchema.safeParse((await context.params).id)
      if (!profileId.success) return invalid()
      let body: unknown
      try {
        body = await readJsonBodyWithLimit(request, 8 * 1024, request.signal)
      } catch (cause) {
        request.signal.throwIfAborted()
        return cause instanceof RequestBodyTooLargeError
          ? error('PAYLOAD_TOO_LARGE', 'O pedido ultrapassa o tamanho permitido.', 413)
          : invalid()
      }
      const command = RecordConsentCommandSchema.safeParse(body)
      if (!command.success || command.data.profileId !== profileId.data) return invalid()
      const { profileId: _profileId, ...input } = command.data
      const result = await gateway(`/auth/profiles/${profileId.data}/consents`, {
        method: 'POST',
        signal: request.signal,
        body: input,
      })
      request.signal.throwIfAborted()
      if (result.status !== 201) return upstreamError(result)
      const parsed = ConsentDecisionSchema.safeParse(result.body)
      if (
        !parsed.success ||
        parsed.data.profileId !== profileId.data ||
        parsed.data.userId !== parent.userId ||
        parsed.data.purpose !== input.purpose ||
        consentContextKey(parsed.data.context) !== consentContextKey(input.context) ||
        parsed.data.policyId !== input.policyId ||
        parsed.data.decision !== input.decision ||
        parsed.data.sequence !== input.expectedSequence + 1 ||
        parsed.data.replacesDecisionId !== input.replacesDecisionId
      )
        return unavailable()
      return response(parsed.data, 201)
    },
  }
}

/**
 * As autorizações da criança que mudaram depois que esta pessoa permitiu (o "Precisa de você" do
 * Família, redesenho do Realizador, 12/12/2026). Mesmo transporte das outras leituras da área.
 */
export function createParentConsentChangesRoute(
  session: Pick<SessionModule, 'getSession'>,
  gateway: (path: string, options: CallOpts) => Promise<GatewayResponse>,
) {
  return createParentReportRoute(session, gateway, (params: { id: string }) => {
    const profile = IdentityUuidSchema.safeParse(params.id)
    if (!profile.success) return null
    return {
      path: `/auth/profiles/${profile.data}/consents/changes`,
      parse(body: unknown) {
        const parsed = ParentConsentChangesSchema.safeParse(body)
        return parsed.success && parsed.data.profileId === profile.data ? parsed.data : null
      },
    }
  })
}

/**
 * Tudo o que a criança pode fazer (aba Autorizações da página da criança no Família, Mesa da
 * família, lote 3, 16/12/2026): plataforma, oficinas e escola numa leitura só. Mesma sessão do
 * documento das irmãs (`x-sz-session`, sem consulta de dono financeiro) e as mesmas frases das
 * autorizações; o Auth confere a guarda e o `manage_consents`. A resposta tem de ser da criança
 * pedida e estrita.
 */
export function createParentConsentOverviewRoute(
  session: Pick<SessionModule, 'getSession'>,
  gateway: (path: string, options: CallOpts) => Promise<GatewayResponse>,
) {
  return {
    GET: async (request: Request, context: RouteContext) => {
      const parent = await readParentDocumentSession(session, request)
      if (parent instanceof Response) return parent
      const profileId = IdentityUuidSchema.safeParse((await context.params).id)
      if (!profileId.success || [...new URL(request.url).searchParams.keys()].length)
        return invalid()
      let result: GatewayResponse
      try {
        result = await gateway(`/auth/profiles/${profileId.data}/consents/overview`, {
          signal: request.signal,
          timeoutMs: 10_000,
        })
      } catch {
        request.signal.throwIfAborted()
        return unavailable()
      }
      request.signal.throwIfAborted()
      if (result.status !== 200) return upstreamError(result)
      const parsed = ParentConsentOverviewSchema.safeParse(result.body)
      if (!parsed.success || parsed.data.profileId !== profileId.data) return unavailable()
      return response(parsed.data)
    },
  }
}

/**
 * As últimas entradas da equipe na área da criança (Mesa da família, lote 6, 16/12/2026): a Ajuda
 * do Família mostra a última visita ao lado da autorização. Mesma sessão do documento e as mesmas
 * recusas da leitura agregada; o Auth confere a guarda e o `manage_consents`. A resposta tem de ser
 * da criança pedida e estrita (nunca e-mail nem id da equipe).
 */
export function createParentSupportViewsRoute(
  session: Pick<SessionModule, 'getSession'>,
  gateway: (path: string, options: CallOpts) => Promise<GatewayResponse>,
) {
  return {
    GET: async (request: Request, context: RouteContext) => {
      const parent = await readParentDocumentSession(session, request)
      if (parent instanceof Response) return parent
      const profileId = IdentityUuidSchema.safeParse((await context.params).id)
      if (!profileId.success || [...new URL(request.url).searchParams.keys()].length)
        return invalid()
      let result: GatewayResponse
      try {
        result = await gateway(`/auth/parents/profiles/${profileId.data}/support-views`, {
          signal: request.signal,
          timeoutMs: 10_000,
        })
      } catch {
        request.signal.throwIfAborted()
        return unavailable()
      }
      request.signal.throwIfAborted()
      if (result.status !== 200) return upstreamError(result)
      const parsed = ParentSupportViewsSchema.safeParse(result.body)
      if (!parsed.success || parsed.data.profileId !== profileId.data) return unavailable()
      return response(parsed.data)
    },
  }
}
