import { VersionSchema } from '@sistemazero/core/contracts'
import { GuardedProfilePageSchema } from '@sistemazero/core/family-identity'
import {
  AcceptGuardianInvitationSchema,
  GuardianInvitationAcceptedSchema,
  GuardianInvitationIssuedSchema,
  GuardianInvitationPreviewSchema,
  GuardianInvitationTokenSchema,
  GuardianManagementRequestSchema,
  GuardianManagementViewSchema,
  IssueGuardianInvitationSchema,
  UpdateGuardianPermissionsSchema,
  WithdrawGuardianInvitationSchema,
} from '@sistemazero/core/family-identity/guardian-management'
import {
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  readJsonBodyWithLimit,
} from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { Logger } from '@sistemazero/core/logging'
import { z } from 'zod'
import { isSameOriginRequest } from '../lib/csrf'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import type { SessionModule } from '../server/session'
import {
  parentRequestError as error,
  readParentDocumentSession,
  privateParentResponse as response,
} from './parent-document-session'

type Context = { params: Promise<{ id: string }> }
type Gateway = (path: string, options: CallOpts) => Promise<GatewayResponse>
const VersionReceipt = z.strictObject({ version: VersionSchema }),
  GuardReceipt = z.strictObject({ authorizationVersion: VersionSchema }),
  RevokeBody = z.strictObject({ expectedVersion: VersionSchema, requestId: IdentityUuidSchema }),
  PreviewBody = z.strictObject({ token: GuardianInvitationTokenSchema })

/** Every command is sent through the current JWT; browser identity fields are never forwarded. */
export function createGuardianManagementRoutes(deps: {
  session: Pick<SessionModule, 'getSession'>
  gateway: Gateway
  logger: Logger
}) {
  const unavailable = () =>
      error(
        'FAMILY_AUTHORITY_UNAVAILABLE',
        'Não conseguimos conferir os responsáveis agora. Tente novamente.',
        503,
      ),
    invalid = () => error('VALIDATION_ERROR', 'Confira as informações antes de continuar.', 400)
  function upstream(result: GatewayResponse) {
    const parsed = z.object({ error: z.object({ code: z.string() }) }).safeParse(result.body),
      code = parsed.success ? parsed.data.error.code : null
    if (result.status === 401)
      return error('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
    if (result.status === 403)
      return code === 'PARENT_REAUTH_REQUIRED'
        ? error(code, 'Entre novamente para confirmar esta alteração.', 403)
        : error('FORBIDDEN', 'Esta ação ou convite não está disponível para sua conta.', 403)
    if (result.status === 404 && code === 'PROFILE_NOT_FOUND')
      return error('PROFILE_NOT_FOUND', 'Não encontramos este acesso.', 404)
    if (result.status === 409) {
      if (code === 'SESSION_CHANGED') return error(code, 'A sessão mudou. Reabra esta página.', 409)
      if (code === 'FAMILY_STATE_CONFLICT')
        return error(
          code,
          'O vínculo principal precisa de regularização antes desta alteração.',
          409,
        )
      if (code === 'GUARDIAN_VERSION_CONFLICT')
        return error(
          code,
          'As informações mudaram. Confira o estado atual antes de continuar.',
          409,
        )
    }
    if (result.status === 429)
      return error('TOO_MANY_REQUESTS', 'Aguarde um pouco antes de tentar novamente.', 429)
    return unavailable()
  }
  async function checked<T>(
    request: Request,
    path: string,
    options: CallOpts,
    schema: z.ZodType<T>,
  ) {
    const result = await deps.gateway(path, {
      ...options,
      signal: request.signal,
      timeoutMs: 15000,
    })
    request.signal.throwIfAborted()
    if (result.status !== 200) return upstream(result)
    const parsed = schema.safeParse(result.body)
    return parsed.success ? response(parsed.data) : unavailable()
  }
  function run(request: Request, work: () => Promise<Response>) {
    return (async () => {
      try {
        const parent = await readParentDocumentSession(deps.session, request)
        if (parent instanceof Response) return parent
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
          return error('FORBIDDEN', 'Abra a área dos responsáveis para continuar.', 403)
        request.signal.throwIfAborted()
        return await work()
      } catch (cause) {
        request.signal.throwIfAborted()
        if (cause instanceof RequestBodyTooLargeError)
          return error('PAYLOAD_TOO_LARGE', 'O pedido ultrapassa o limite permitido.', 413)
        if (cause instanceof InvalidJsonBodyError) return invalid()
        deps.logger.error('family.guardians.unavailable', {
          error: cause instanceof Error ? cause.name : 'unknown',
        })
        return unavailable()
      }
    })()
  }
  const body = (request: Request) => readJsonBodyWithLimit(request, 8192, request.signal)
  return {
    management: {
      GET: (request: Request, context: Context) =>
        run(request, async () => {
          const url = new URL(request.url)
          if (
            [...url.searchParams.keys()].some(
              (key) => !['limit', 'guardiansAfter', 'invitationsAfter'].includes(key),
            )
          )
            return invalid()
          const parsed = GuardianManagementRequestSchema.safeParse({
            profileId: (await context.params).id,
            limit: url.searchParams.has('limit')
              ? Number(url.searchParams.get('limit'))
              : undefined,
            guardiansAfter: url.searchParams.get('guardiansAfter'),
            invitationsAfter: url.searchParams.get('invitationsAfter'),
          })
          if (!parsed.success) return invalid()
          const input = parsed.data
          const result = await deps.gateway(
            `/auth/profiles/${input.profileId}/guardian-management`,
            {
              signal: request.signal,
              timeoutMs: 15000,
              headers: { 'x-family-view-version': '2' },
              query: {
                limit: input.limit,
                guardiansAfter: input.guardiansAfter,
                invitationsAfter: input.invitationsAfter,
              },
            },
          )
          request.signal.throwIfAborted()
          if (result.status !== 200) return upstream(result)
          const view = GuardianManagementViewSchema.safeParse(result.body)
          return view.success && view.data.profileId === input.profileId
            ? response(view.data)
            : unavailable()
        }),
    },
    issue: {
      POST: (request: Request) =>
        run(request, async () => {
          const parsed = IssueGuardianInvitationSchema.safeParse(await body(request))
          return parsed.success
            ? checked(
                request,
                '/auth/profile-guardian-invitations',
                { method: 'POST', body: parsed.data },
                GuardianInvitationIssuedSchema,
              )
            : invalid()
        }),
    },
    withdraw: {
      POST: (request: Request, context: Context) =>
        run(request, async () => {
          const input = WithdrawGuardianInvitationSchema.omit({ invitationId: true }).safeParse(
              await body(request),
            ),
            id = IdentityUuidSchema.safeParse((await context.params).id)
          return input.success && id.success
            ? checked(
                request,
                `/auth/profile-guardian-invitations/${id.data}/withdraw`,
                { method: 'POST', body: input.data },
                VersionReceipt,
              )
            : invalid()
        }),
    },
    preview: {
      POST: (request: Request) =>
        run(request, async () => {
          const parsed = PreviewBody.safeParse(await body(request))
          return parsed.success
            ? checked(
                request,
                '/auth/profile-guardian-invitations/preview',
                { method: 'POST', body: parsed.data },
                GuardianInvitationPreviewSchema,
              )
            : invalid()
        }),
    },
    accept: {
      POST: (request: Request) =>
        run(request, async () => {
          const parsed = AcceptGuardianInvitationSchema.safeParse(await body(request))
          return parsed.success
            ? checked(
                request,
                '/auth/profile-guardian-invitations/accept',
                { method: 'POST', body: parsed.data },
                // Mesa da família, lote 3: o link de várias crianças devolve também `profiles`.
                GuardianInvitationAcceptedSchema,
              )
            : invalid()
        }),
    },
    revoke: {
      // F11 (Realizador, 12/12/2026): mudar o que quem acompanha pode fazer, sem encerrar.
      PATCH: (
        request: Request,
        context: { params: Promise<{ id: string; guardianUserId: string }> },
      ) =>
        run(request, async () => {
          const params = z
              .strictObject({ id: IdentityUuidSchema, guardianUserId: IdentityUuidSchema })
              .safeParse(await context.params),
            input = UpdateGuardianPermissionsSchema.safeParse(await body(request))
          return params.success && input.success
            ? checked(
                request,
                `/auth/profiles/${params.data.id}/guardians/${params.data.guardianUserId}`,
                { method: 'PATCH', body: input.data },
                GuardReceipt,
              )
            : invalid()
        }),
      DELETE: (
        request: Request,
        context: { params: Promise<{ id: string; guardianUserId: string }> },
      ) =>
        run(request, async () => {
          const params = z
              .strictObject({ id: IdentityUuidSchema, guardianUserId: IdentityUuidSchema })
              .safeParse(await context.params),
            input = RevokeBody.safeParse(await body(request))
          return params.success && input.success
            ? checked(
                request,
                `/auth/profiles/${params.data.id}/guardians/${params.data.guardianUserId}`,
                { method: 'DELETE', body: input.data },
                GuardReceipt,
              )
            : invalid()
        }),
    },
    profiles: {
      GET: (request: Request) =>
        run(request, async () => {
          const url = new URL(request.url)
          if ([...url.searchParams.keys()].some((key) => !['limit', 'after'].includes(key)))
            return invalid()
          const page = z
            .strictObject({
              limit: z.number().int().min(1).max(100),
              after: IdentityUuidSchema.nullable(),
            })
            .safeParse({
              limit: url.searchParams.has('limit') ? Number(url.searchParams.get('limit')) : 25,
              after: url.searchParams.get('after'),
            })
          return page.success
            ? checked(
                request,
                '/auth/parents/guarded-profiles',
                { query: page.data },
                GuardedProfilePageSchema,
              )
            : invalid()
        }),
    },
  }
}
