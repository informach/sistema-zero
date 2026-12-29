import {
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  readJsonBodyWithLimit,
} from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { Logger } from '@sistemazero/core/logging'
import {
  FamilyAdmissionChangeCommandSchema,
  FamilyAdmissionViewSchema,
  FamilyProfileAllocationChoiceSchema,
  FamilyProfileAllocationPageSchema,
  FamilyProfileAllocationQuerySchema,
  FamilyProfileAllocationReceiptSchema,
  FamilyProfileAllocationReleaseSchema,
  FamilyProfilePreparationSchema,
  FamilyProfileSourcesQuerySchema,
  FamilyProfileSourcesSchema,
  PrepareFamilyProfileCommandSchema,
  ProfileCreationTermsSchema,
} from '@sistemazero/core/profile-admission'
import {
  FamilyProfileCreationDirectoryQuerySchema,
  FamilyProfileCreationDirectorySchema,
} from '@sistemazero/core/profile-admission/families'
import {
  FamilyProfileRequestAcknowledgementSchema,
  FamilyProfileRequestListQuerySchema,
  FamilyProfileRequestPageSchema,
  type FamilyProfileRequestReference,
  FamilyProfileRequestReferenceSchema,
  FamilyProfileRequestResolutionSchema,
} from '@sistemazero/core/profile-admission/requests'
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
type RequestContext = { params: Promise<{ kind: string; requestId: string }> }
type Gateway = (path: string, options: CallOpts) => Promise<GatewayResponse>
const FamilyPage = z.strictObject({
  families: z
    .array(
      z.strictObject({
        id: IdentityUuidSchema,
        version: z.number().int().min(1),
        state: z.enum(['active', 'recovery_pending', 'closed']),
        principalUserId: IdentityUuidSchema.nullable(),
        createdAt: z.string(),
        updatedAt: z.string(),
      }),
    )
    .max(100),
  nextCursor: IdentityUuidSchema.nullable(),
})
const KNOWN_CONFLICTS: Record<string, string> = {
  PROFILE_AGE_NOT_COVERED:
    'A regra de acesso ao Kids ainda não cobre essa idade. O perfil não foi criado. Procure a Ajuda da Família.',
  PROFILE_CAPACITY_FULL:
    'Todas as vagas dessa fonte estão em uso. Escolha outra fonte ou libere uma vaga antes de continuar.',
  PROFILE_SOURCE_UNAVAILABLE: 'Essa fonte de acesso mudou. Atualize a lista antes de continuar.',
  PROFILE_RESERVATION_CONFLICT:
    'Essa vaga já mudou ou o perfil já a utiliza. Confira a lista atual.',
  PROFILE_CREATION_CONFLICT: 'Esta criação mudou. Confira o estado atual antes de repetir.',
  FAMILY_STATE_CONFLICT: 'A família mudou. Reabra a página e confira antes de continuar.',
  GUARDIANSHIP_POLICY_CONFLICT:
    'O termo de responsabilidade mudou. Leia a versão atual antes de continuar.',
  AGE_ASSESSMENT_CONFLICT:
    'A regra de idade mudou. Reabra a página e leia a versão atual antes de continuar.',
}

/**
 * Criação de perfil por fonte na área dos pais (P1-02). Toda chamada vai com o JWT da sessão do
 * responsável; o BFF nunca encaminha identidade, família de outra pessoa ou decisão do navegador.
 */
export function createFamilyProfileCreationRoutes(deps: {
  session: Pick<SessionModule, 'getSession'>
  gateway: Gateway
  logger: Logger
}) {
  const unavailable = () =>
      error(
        'FAMILY_AUTHORITY_UNAVAILABLE',
        'Não conseguimos conferir a família agora. Tente novamente.',
        503,
      ),
    invalid = () => error('VALIDATION_ERROR', 'Confira as informações antes de continuar.', 400)
  function upstream(result: GatewayResponse) {
    const parsed = z
        .object({ error: z.object({ code: z.string(), message: z.string().optional() }) })
        .safeParse(result.body),
      code = parsed.success ? parsed.data.error.code : null
    if (result.status === 401)
      return error('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
    if (result.status === 403)
      return code === 'PARENT_REAUTH_REQUIRED'
        ? error(code, 'Entre novamente para confirmar esta criação.', 403)
        : error('FORBIDDEN', 'Esta ação não está disponível para sua conta nesta família.', 403)
    if (result.status === 400 || result.status === 422) return invalid()
    if (result.status === 409) {
      if (code && KNOWN_CONFLICTS[code]) return error(code, KNOWN_CONFLICTS[code], 409)
      if (code === 'SESSION_CHANGED') return error(code, 'A sessão mudou. Reabra esta página.', 409)
      return error('CONFLICT', 'As informações mudaram. Confira o estado atual.', 409)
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
    accepted: readonly number[] = [200],
  ) {
    const result = await deps.gateway(path, {
      ...options,
      signal: request.signal,
      timeoutMs: 20000,
    })
    request.signal.throwIfAborted()
    if (!accepted.includes(result.status)) return upstream(result)
    const parsed = schema.safeParse(result.body)
    return parsed.success ? response(parsed.data, result.status) : unavailable()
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
        deps.logger.error('family.profile_creation.unavailable', {
          error: cause instanceof Error ? cause.name : 'unknown',
        })
        return unavailable()
      }
    })()
  }
  const body = (request: Request) => readJsonBodyWithLimit(request, 8192, request.signal)
  const idOf = async (context: Context) => IdentityUuidSchema.safeParse((await context.params).id)
  const refOf = async (context: RequestContext) =>
    FamilyProfileRequestReferenceSchema.safeParse(await context.params)
  function requestWrite<T extends FamilyProfileRequestReference>(
    request: Request,
    context: RequestContext,
    action: 'close-if-uncommitted' | 'acknowledgement',
    schema: z.ZodType<T>,
  ) {
    return run(request, async () => {
      const ref = await refOf(context)
      if (!ref.success || !z.strictObject({}).safeParse(await body(request)).success)
        return invalid()
      return checked(
        request,
        `/auth/parents/profile-requests/${ref.data.kind}/${ref.data.requestId}/${action}`,
        { method: 'POST', body: {} },
        schema.refine(
          (result) => result.kind === ref.data.kind && result.requestId === ref.data.requestId,
        ),
      )
    })
  }
  return {
    creationFamilies: {
      GET: (request: Request) =>
        run(request, async () => {
          const query = FamilyProfileCreationDirectoryQuerySchema.safeParse(
            Object.fromEntries(new URL(request.url).searchParams),
          )
          if (!query.success) return invalid()
          const { cursor, limit } = query.data
          return checked(
            request,
            '/auth/parents/profile-creation-families',
            { method: 'GET', query: { limit, ...(cursor ? { cursor } : {}) } },
            FamilyProfileCreationDirectorySchema.refine(
              (result) =>
                result.page.limit === limit &&
                (!cursor || result.families.every((item) => item.familyId > cursor)),
            ),
          )
        }),
    },
    requests: {
      GET: (request: Request) =>
        run(request, async () => {
          const query = FamilyProfileRequestListQuerySchema.safeParse(
            Object.fromEntries(new URL(request.url).searchParams),
          )
          if (!query.success) return invalid()
          const { kind, cursor, limit } = query.data
          return checked(
            request,
            '/auth/parents/profile-requests',
            {
              method: 'GET',
              query: {
                kind,
                limit,
                ...(cursor ? { cursor } : {}),
              },
            },
            FamilyProfileRequestPageSchema.refine(
              (result) =>
                result.kind === kind &&
                result.page.limit === limit &&
                (!cursor || result.requests.every((item) => item.requestId > cursor)),
            ),
          )
        }),
    },
    profileRequest: {
      GET: (request: Request, context: RequestContext) =>
        run(request, async () => {
          const ref = await refOf(context)
          if (!ref.success) return invalid()
          return checked(
            request,
            `/auth/parents/profile-requests/${ref.data.kind}/${ref.data.requestId}`,
            { method: 'GET' },
            FamilyProfileRequestResolutionSchema.refine(
              (result) => result.kind === ref.data.kind && result.requestId === ref.data.requestId,
            ),
          )
        }),
    },
    closeProfileRequest: {
      POST: (request: Request, context: RequestContext) =>
        requestWrite(
          request,
          context,
          'close-if-uncommitted',
          FamilyProfileRequestResolutionSchema,
        ),
    },
    acknowledgeProfileRequest: {
      POST: (request: Request, context: RequestContext) =>
        requestWrite(
          request,
          context,
          'acknowledgement',
          FamilyProfileRequestAcknowledgementSchema,
        ),
    },
    families: {
      GET: (request: Request) =>
        run(request, () =>
          checked(request, '/auth/families', { method: 'GET', query: { limit: 25 } }, FamilyPage),
        ),
    },
    terms: {
      GET: (request: Request) =>
        run(request, () =>
          checked(
            request,
            '/auth/parents/profile-creation-terms',
            { method: 'GET' },
            ProfileCreationTermsSchema,
          ),
        ),
    },
    allocations: {
      GET: (request: Request, context: Context) =>
        run(request, async () => {
          const id = await idOf(context)
          const query = FamilyProfileAllocationQuerySchema.safeParse(
            Object.fromEntries(new URL(request.url).searchParams),
          )
          if (!id.success || !query.success) return invalid()
          return checked(
            request,
            `/members/parents/families/${id.data}/profile-allocations`,
            {
              method: 'GET',
              query: {
                profileId: query.data.profileId,
                limit: query.data.limit,
                ...(query.data.cursor ? { cursor: query.data.cursor } : {}),
              },
            },
            FamilyProfileAllocationPageSchema.refine(
              (page) => page.familyId === id.data && page.profileId === query.data.profileId,
            ),
          )
        }),
      POST: (request: Request, context: Context) =>
        run(request, async () => {
          const id = await idOf(context)
          const command = FamilyProfileAllocationChoiceSchema.safeParse(await body(request))
          if (!id.success || !command.success) return invalid()
          return checked(
            request,
            `/members/parents/families/${id.data}/profile-allocations`,
            {
              method: 'POST',
              body: command.data,
            },
            FamilyProfileAllocationReceiptSchema.refine(
              (receipt) =>
                receipt.operationId === command.data.operationId &&
                receipt.allocationId === command.data.operationId &&
                receipt.state === 'active',
            ),
          )
        }),
    },
    releaseAllocation: {
      POST: (request: Request, context: Context) =>
        run(request, async () => {
          const id = await idOf(context)
          const command = FamilyProfileAllocationReleaseSchema.safeParse(await body(request))
          if (!id.success || !command.success) return invalid()
          return checked(
            request,
            `/members/parents/families/${id.data}/profile-allocations/release`,
            {
              method: 'POST',
              body: command.data,
            },
            FamilyProfileAllocationReceiptSchema.refine(
              (receipt) =>
                receipt.operationId === command.data.operationId &&
                receipt.allocationId === command.data.allocationId &&
                receipt.state === 'ended',
            ),
          )
        }),
    },
    sources: {
      GET: (request: Request, context: Context) =>
        run(request, async () => {
          const id = await idOf(context)
          if (!id.success) return invalid()
          const query = FamilyProfileSourcesQuerySchema.safeParse(
            Object.fromEntries(new URL(request.url).searchParams),
          )
          if (!query.success) return invalid()
          return checked(
            request,
            `/members/parents/families/${id.data}/profile-sources`,
            {
              method: 'GET',
              query: {
                limit: query.data.limit,
                ...(query.data.cursor ? { cursor: query.data.cursor } : {}),
              },
            },
            FamilyProfileSourcesSchema.refine((result) => result.familyId === id.data),
          )
        }),
    },
    create: {
      POST: (request: Request, context: Context) =>
        run(request, async () => {
          const id = await idOf(context)
          if (!id.success) return invalid()
          const parsed = PrepareFamilyProfileCommandSchema.unwrap()
            .omit({ familyId: true })
            .safeParse(await body(request))
          if (!parsed.success) return invalid()
          return checked(
            request,
            `/auth/families/${id.data}/profiles`,
            { method: 'POST', body: parsed.data },
            FamilyProfilePreparationSchema.refine(
              (result) => result.familyId === id.data && result.requestId === parsed.data.requestId,
            ),
            [202],
          )
        }),
    },
    admission: {
      GET: (request: Request, context: Context) =>
        run(request, async () => {
          const id = await idOf(context)
          if (!id.success) return invalid()
          return checked(
            request,
            `/auth/profiles/${id.data}/admission`,
            { method: 'GET' },
            FamilyAdmissionViewSchema.refine((result) => result.profileId === id.data),
          )
        }),
    },
    change: {
      POST: (request: Request, context: Context) =>
        run(request, async () => {
          const id = await idOf(context)
          if (!id.success) return invalid()
          const raw = await body(request)
          const parsed = FamilyAdmissionChangeCommandSchema.safeParse(
            raw && typeof raw === 'object' ? { ...raw, profileId: id.data } : raw,
          )
          if (!parsed.success) return invalid()
          const { profileId: _profileId, ...command } = parsed.data
          return checked(
            request,
            `/auth/profiles/${id.data}/admission/changes`,
            { method: 'POST', body: command },
            FamilyAdmissionViewSchema.refine((result) => result.profileId === id.data),
            [202],
          )
        }),
    },
  }
}
