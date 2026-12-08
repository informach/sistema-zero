import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IdentityUuidSchema, TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import {
  parseRegularSessionAuthTimeHeader,
  REGULAR_SESSION_AUTH_TIME_HEADER,
  REGULAR_SESSION_HEADER,
} from '@sistemazero/core/security'
import { Elysia, t } from 'elysia'
import { z } from 'zod'
import {
  CREATION_CUT_ADMIN_STEPS,
  type CreationCutAdminService,
} from '../../../application/creations/creation-cut-admin.service'
import { CreationHistoryUnavailableError } from '../../../domain/creations/creation-history'
import { assertInternalCaller, requireAdmin } from '../auth'

type Headers = Record<string, string | undefined>

export const CREATION_CUT_ADMIN_PREFIX = '/members/admin/creation-source-cut'
/** O teto do corpo da aplicação (o selo da prévia da ancoragem cresce com os sujeitos). */
export const CREATION_CUT_ADMIN_APPLY_BODY_BYTES = 4_194_304

/**
 * Lote V7b-admin: só a sessão própria e regular da administração (superadmin ou admin). Suporte,
 * Kids, aparelho e conta delegada nunca conduzem a virada. A identidade sai SÓ dos cabeçalhos que o
 * Gateway confere e repassa; um ator no corpo não existe no contrato (o corpo é estrito).
 */
export function creationCutAdminActor(headers: Headers) {
  if (
    [
      'x-auth-impersonator-id',
      'x-auth-impersonation-mode',
      'x-auth-kids-context',
      'x-auth-kids-session-id',
      'x-auth-desktop-device-id',
      'x-auth-account-id',
    ].some((key) => headers[key] !== undefined)
  )
    throw new ForbiddenError('Use uma sessão própria regular da administração.')
  const role = headers['x-auth-user-role']
  if (!role || !(TEAM_ADMIN_ROLES as readonly string[]).includes(role))
    throw new ForbiddenError('Só a administração conduz a virada das criações.')
  const user = IdentityUuidSchema.safeParse(headers['x-auth-user-id']),
    sid = IdentityUuidSchema.safeParse(headers[REGULAR_SESSION_HEADER])
  if (!user.success || !sid.success)
    throw new UnauthorizedError('Entre novamente com a sua conta da administração.')
  return { userId: user.data, sessionId: sid.data }
}

const StepParams = t.Object({ step: t.UnionEnum(CREATION_CUT_ADMIN_STEPS) })
const PreviewBody = z.strictObject({ operation: z.uuid() })
const ApplyBody = z.strictObject({
  token: z.string().min(16).max(CREATION_CUT_ADMIN_APPLY_BODY_BYTES),
  confirmation: z.string().min(1).max(40),
  acceptSkipsConfirmation: z.string().min(1).max(40).optional(),
  forceConfirmation: z.string().min(1).max(40).optional(),
})

/**
 * Virada das criações, lote V7b-admin: a página "Virada das criações" do Admin. Só pelo Gateway
 * (token interno), só a administração, e o serviço do corte confere a sessão viva no Auth em cada
 * passo. Ver \`CreationCutAdminService\`.
 */
export function creationSourceCutAdminRoutes(deps: {
  service: Pick<CreationCutAdminService, 'inventory' | 'status' | 'preview' | 'apply'>
  internalToken: string | undefined
  requireAdminEnabled: boolean
}) {
  return new Elysia({ prefix: CREATION_CUT_ADMIN_PREFIX })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .onBeforeHandle(({ headers }) => {
      if (!deps.internalToken?.trim()) throw new CreationHistoryUnavailableError()
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      requireAdmin(headers, deps.requireAdminEnabled)
    })
    .get('/inventory', ({ headers }) => deps.service.inventory(creationCutAdminActor(headers)))
    .get('/status', ({ headers }) => deps.service.status(creationCutAdminActor(headers)))
    .post(
      '/steps/:step/preview',
      ({ headers, params, body }) =>
        deps.service.preview(creationCutAdminActor(headers), params.step, body),
      { params: StepParams, body: PreviewBody },
    )
    .post(
      '/steps/:step/apply',
      ({ headers, params, body }) =>
        deps.service.apply(
          creationCutAdminActor(headers),
          params.step,
          body,
          parseRegularSessionAuthTimeHeader(headers[REGULAR_SESSION_AUTH_TIME_HEADER]),
        ),
      { params: StepParams, body: ApplyBody },
    )
}
