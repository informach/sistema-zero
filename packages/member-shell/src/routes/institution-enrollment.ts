import {
  EnrollmentChildAuthorizationPreviewSchema,
  INSTITUTION_GRADES,
  institutionCodeStateMessage,
  normalizeInstitutionCode,
} from '@sistemazero/core/institutions'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isSameOriginRequest } from '../lib/csrf'
import {
  isInstitutionCodePublicView,
  isInstitutionEnrollmentConfirmView,
  isInstitutionEnrollmentView,
  isUuid,
  upstreamError,
} from '../lib/institution-enrollment'
import type { AuthClient } from '../server/clients'
import type { GatewayModule, GatewayResponse } from '../server/gateway'
import type { AuthTokens, SessionModule } from '../server/session'
import { createCommerceAccount } from './commerce'
import { replaceSessionLogin } from './session-login'

/**
 * O BFF da inscrição pelo código de uma instituição (29/11/2026, Famílias e Escolas, lote 14;
 * contrato em `docs/familias-e-escolas/contratos/lote-14-codigo.md`, seções 2 e 9.3). Só a área
 * dos pais do Kids: no app adulto tudo responde 404.
 *
 * - `institutionCodeSignup` (`POST /api/codigo/conta`, PÚBLICA): cria a conta de quem chegou pelo
 *   código e ainda não tem uma, e já entra como responsável do Kids. O registro sozinho não serve
 *   (o token dele não tem o contexto Kids), então vem o login com `platform: 'kids'`.
 * - `institutionEnrollments` (GET lista, POST criar), `institutionEnrollment` (GET),
 *   `institutionEnrollmentChild`, `institutionEnrollmentEnd`: repasse ao serviço com o JWT do
 *   responsável (o serviço confere o dono e as regras).
 * - `institutionEnrollmentExistingPlan`: o "inscrever sem pagar" (caso c), repassado ao funil por
 *   HMAC, que confere o plano da família no servidor.
 * - `institutionEnrollmentCourtesy` (lote 16, `POST /api/codigo/inscricoes/:id/cortesia`): o aceite
 *   do plano de cortesia, repassado ao serviço com o JWT do responsável (o serviço acha a indicação
 *   pelo e-mail da sessão, que a borda injeta). Contrato em
 *   `docs/familias-e-escolas/contratos/lote-16-cortesia.md`, seções 3.4 e 6.8.
 * - `institutionEnrollmentMural` (lote 17, `POST /api/codigo/inscricoes/:id/mural`): a família
 *   autoriza (ou tira a autorização de) a criança no mural da clínica, `{consent: boolean}`. Quem
 *   confere a inscrição (da conta, da clínica, confirmada) é o serviço. Contrato em
 *   `docs/familias-e-escolas/contratos/lote-17-mural.md`, seções 10.3 e 12.1.
 * Os erros dos serviços passam com o código e a frase do servidor; o que não for conhecido vira
 * `SERVICE_UNAVAILABLE`. Os atalhos do app embrulham as rotas da inscrição com
 * `requireParentGateAccountOnly`; a mesma régua roda aqui (defesa em profundidade).
 */
export interface InstitutionEnrollmentRouteDeps {
  session: Pick<SessionModule, 'getSession' | 'audience' | 'getRefreshToken' | 'setSessionCookies'>
  gateway: Pick<
    GatewayModule,
    'gatewayFetch' | 'gatewayFetchHmac' | 'loginRequest' | 'logoutRequest'
  >
  auth: Pick<AuthClient, 'getMe'>
  /** POST público ao gateway, sem Bearer (a consulta do código e o cadastro). */
  publicPost: <T>(path: string, body: unknown) => Promise<GatewayResponse<T>>
  audience: 'kids' | 'adult'
}

type IdContext = { params: Promise<{ id: string }> }

const NO_STORE = { 'cache-control': 'private, no-store' }
const TOO_MANY = 'Muitas tentativas. Aguarde um minuto e tente de novo.'
const TRY_AGAIN = 'Não foi possível concluir agora. Tente de novo em instantes.'
/** O aceite da cortesia que não liberou agora (`UPSTREAM_ERROR`): o ciclo do serviço termina. */
const COURTESY_TRY_AGAIN = 'Não foi possível liberar a cortesia agora. Tente de novo em instantes.'

function fail(status: number, code: string, message?: string) {
  return NextResponse.json(
    { error: message ? { code, message } : { code } },
    { status, headers: NO_STORE },
  )
}

/** Os erros que as telas sabem explicar: passam com o código e a frase do serviço. */
const KNOWN_ERRORS = new Set([
  'INSTITUTION_CODE_NOT_FOUND',
  'INSTITUTION_CODE_UNAVAILABLE',
  'ENROLLMENT_INVALID',
  'AUTHORIZATION_CHANGED',
  'ENROLLMENT_NOT_FOUND',
  'CHILD_ALREADY_ENROLLED',
  'ENROLLMENT_UNAVAILABLE',
  'VALIDATION_ERROR',
  'FORBIDDEN',
  // Do funil, no "inscrever sem pagar".
  'FAMILY_PLAN_REQUIRED',
  'NOT_FOUND',
  'CATALOG_UNAVAILABLE',
  'INSTITUTIONS_UNAVAILABLE',
  // O aceite do plano de cortesia (lote 16, seção 6.10 do contrato).
  'COURTESY_NOT_FOUND',
  'COURTESY_TAKEN',
  // Também a recusa definitiva da liberação no members (409, frase própria do serviço).
  'COURTESY_UNAVAILABLE',
  // A indicação cancelada (ou vencida) no meio do aceite: tentar de novo não adianta.
  'COURTESY_STATE',
  'COURTESY_INVALID',
  // A autorização do mural numa inscrição que ainda não pode (lote 17, seção 10.3).
  'MURAL_CONSENT_NOT_ALLOWED',
])

/** A resposta de erro de um serviço, como a tela a recebe. */
function relayError(response: GatewayResponse<unknown>, tryAgain = TRY_AGAIN): NextResponse {
  if (response.status === 401) return fail(401, 'UNAUTHENTICATED')
  if (response.status === 429) return fail(429, 'TOO_MANY_ATTEMPTS', TOO_MANY)
  const { code, message } = upstreamError(response.body)
  if (code && KNOWN_ERRORS.has(code) && response.status >= 400)
    return fail(response.status, code, message)
  // 502 do auth (`UPSTREAM_ERROR`), rede, rota ausente neste ambiente: tentar de novo.
  return fail(response.status === 502 ? 502 : 503, 'SERVICE_UNAVAILABLE', tryAgain)
}

/** O corpo JSON até `maxBytes` (vazio = `{}`); grande demais ou quebrado = `undefined`. */
async function readBody(req: Request, maxBytes: number): Promise<unknown> {
  if (Number(req.headers.get('content-length') || 0) > maxBytes) return undefined
  const raw = await req.text().catch(() => '')
  if (raw.length > maxBytes) return undefined
  if (raw.trim() === '') return {}
  try {
    return JSON.parse(raw) as unknown
  } catch {
    return undefined
  }
}

function sameOrigin(req: Request): boolean {
  return isSameOriginRequest({
    secFetchSite: req.headers.get('sec-fetch-site'),
    origin: req.headers.get('origin'),
    host: req.headers.get('x-forwarded-host') ?? req.headers.get('host'),
  })
}

const SignupBody = z.object({
  code: z.string().min(1).max(64),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(30).optional(),
  // O mínimo do cadastro do convite (lote 11); a política de senha de verdade é do auth.
  password: z.string().min(10).max(200),
})

const CreateBody = z.object({
  code: z.string().min(1).max(64),
  child: z.union([
    z.strictObject({ profileId: z.uuid() }),
    z.strictObject({ name: z.string().max(200), birthDate: z.string().max(10) }),
  ]),
  grade: z.enum(INSTITUTION_GRADES).optional(),
  professionalRef: z.string().min(1).max(64).nullable().optional(),
  authorizationVersion: z.string().min(1).max(64),
  responsible: z.boolean(),
})

const ChildBody = z.union([
  z.strictObject({ profileId: z.uuid(), preview: z.literal(true) }),
  z.strictObject({
    profileId: z.uuid(),
    authorizationVersion: z.string().min(1).max(64),
    authorizationContext: z.string().regex(/^[0-9a-f]{64}$/),
    responsible: z.literal(true),
  }),
])

const MuralBody = z.strictObject({ consent: z.boolean() })

/** O celular só com os números (DDD incluído); vazio fica de fora. `null` = fora do formato. */
function phoneDigits(raw: string | undefined): string | undefined | null {
  if (raw === undefined || raw.trim() === '') return undefined
  const digits = raw.replace(/\D/g, '')
  return digits.length >= 10 && digits.length <= 13 ? digits : null
}

export function createInstitutionEnrollmentRoutes(deps: InstitutionEnrollmentRouteDeps) {
  const account = createCommerceAccount(deps)

  /** A sessão do responsável do Kids, sem perfil e sem suporte. */
  async function family(): Promise<NextResponse | null> {
    if (deps.audience !== 'kids') return fail(404, 'NOT_FOUND')
    const user = await deps.session.getSession()
    if (!user) return fail(401, 'UNAUTHENTICATED')
    if (user.kids?.kind !== 'parent' || user.activeProfile)
      return fail(403, 'PARENT_SESSION_REQUIRED')
    if (user.act)
      return fail(
        403,
        'IMPERSONATION_FORBIDDEN',
        'Esta ação exige a própria conta do responsável, sem sessão de suporte.',
      )
    return null
  }

  async function idOf(ctx: IdContext): Promise<string | null> {
    const { id } = await ctx.params
    return isUuid(id) ? id : null
  }

  /** A resposta `{enrollment}` do serviço, conferida; fora do formato, "tente de novo". */
  function enrollmentResponse(
    response: GatewayResponse<{ enrollment?: unknown }>,
    tryAgain = TRY_AGAIN,
  ): NextResponse {
    if (response.status !== 200 && response.status !== 201) return relayError(response, tryAgain)
    const enrollment = response.body?.enrollment
    if (!isInstitutionEnrollmentView(enrollment)) return fail(502, 'SERVICE_UNAVAILABLE', tryAgain)
    return NextResponse.json({ enrollment }, { status: response.status, headers: NO_STORE })
  }

  const institutionCodeSignup = {
    POST: async (req: Request) => {
      if (deps.audience !== 'kids') return fail(404, 'NOT_FOUND')
      if (!sameOrigin(req)) return fail(403, 'FORBIDDEN', 'Origem não permitida.')
      const parsed = SignupBody.safeParse(await readBody(req, 4096))
      if (!parsed.success) return fail(400, 'INVALID_INPUT')
      const { firstName, lastName, password } = parsed.data
      const email = parsed.data.email.toLowerCase()
      const code = normalizeInstitutionCode(parsed.data.code)
      if (!code) return fail(404, 'INSTITUTION_CODE_NOT_FOUND')
      const next = `/pais/codigo/${encodeURIComponent(code)}`
      if (await deps.session.getSession())
        return NextResponse.json(
          { error: { code: 'ALREADY_SIGNED_IN' }, next },
          { status: 409, headers: NO_STORE },
        )
      const phone = phoneDigits(parsed.data.phone)
      if (phone === null) return fail(400, 'VALIDATION_ERROR', 'Confira o seu celular, com o DDD.')

      // O código precisa estar recebendo inscrições: a conta nasce para esta inscrição.
      const lookup = await deps.publicPost<{ code?: unknown }>('/institutions/codes/lookup', {
        code,
      })
      if (lookup.status === 429) return fail(429, 'TOO_MANY_ATTEMPTS', TOO_MANY)
      if (lookup.status === 404 && upstreamError(lookup.body).code === 'INSTITUTION_CODE_NOT_FOUND')
        return fail(404, 'INSTITUTION_CODE_NOT_FOUND')
      const view = lookup.body?.code
      if (lookup.status !== 200) return fail(503, 'SERVICE_UNAVAILABLE')
      // `kind` desconhecido (o bilhete do lote 28 numa versão antiga desta tela): "não encontramos".
      if (!isInstitutionCodePublicView(view)) return fail(404, 'INSTITUTION_CODE_NOT_FOUND')
      if (view.state !== 'disponivel')
        return fail(
          409,
          'INSTITUTION_CODE_UNAVAILABLE',
          institutionCodeStateMessage(view.state, view.institutionName),
        )

      const registered = await deps.publicPost<{ tokens?: AuthTokens }>('/auth/register', {
        email,
        password,
        firstName,
        lastName,
        ...(phone ? { phone } : {}),
        source: 'codigo-instituicao',
      })
      if (registered.status === 409) return fail(409, 'EMAIL_ALREADY_IN_USE')
      if (registered.status === 429) return fail(429, 'TOO_MANY_ATTEMPTS', TOO_MANY)
      if (registered.status === 400)
        // A política de senha (e o resto da validação) é do auth: a frase dele vai à tela.
        return fail(400, 'VALIDATION_ERROR', upstreamError(registered.body).message)
      if (registered.status !== 200 && registered.status !== 201)
        return fail(503, 'SERVICE_UNAVAILABLE')
      // A sessão do registro é da plataforma principal: sai antes de abrir a do Kids.
      const registerRefresh = registered.body?.tokens?.refreshToken
      if (registerRefresh) await deps.gateway.logoutRequest(registerRefresh).catch(() => false)

      const login = await deps.gateway.loginRequest(email, password)
      if (login.status !== 200 || !login.body?.tokens || !login.body.user)
        return fail(
          login.status === 429 ? 429 : 503,
          'ACCOUNT_CREATED',
          'Sua conta foi criada, mas não conseguimos entrar agora. Entre com ela para continuar.',
        )
      const failed = await replaceSessionLogin(deps.session, deps.gateway, login.body.tokens)
      if (failed) return failed
      return NextResponse.json({ next }, { status: 201, headers: NO_STORE })
    },
  }

  const institutionEnrollments = {
    GET: async () => {
      const denied = await family()
      if (denied) return denied
      const response = await deps.gateway.gatewayFetch<{ enrollments?: unknown }>(
        '/institutions/enrollments',
      )
      if (response.status !== 200) return relayError(response)
      const list = response.body?.enrollments
      if (!Array.isArray(list) || !list.every(isInstitutionEnrollmentView))
        return fail(502, 'SERVICE_UNAVAILABLE', TRY_AGAIN)
      return NextResponse.json({ enrollments: list }, { headers: NO_STORE })
    },
    POST: async (req: Request) => {
      const denied = await family()
      if (denied) return denied
      if (!sameOrigin(req)) return fail(403, 'FORBIDDEN', 'Origem não permitida.')
      const parsed = CreateBody.safeParse(await readBody(req, 8192))
      if (!parsed.success) return fail(400, 'INVALID_INPUT')
      const input = parsed.data
      if (!input.responsible)
        return fail(400, 'ENROLLMENT_INVALID', 'Confirme que você é responsável pela criança.')
      const code = normalizeInstitutionCode(input.code)
      if (!code) return fail(404, 'INSTITUTION_CODE_NOT_FOUND')
      const response = await deps.gateway.gatewayFetch<{ enrollment?: unknown }>(
        '/institutions/enrollments',
        {
          method: 'POST',
          body: {
            code,
            child: input.child,
            ...(input.grade ? { grade: input.grade } : {}),
            ...(input.professionalRef !== undefined
              ? { professionalRef: input.professionalRef }
              : {}),
            authorizationVersion: input.authorizationVersion,
            responsible: true,
          },
        },
      )
      return enrollmentResponse(response)
    },
  }

  const institutionEnrollment = {
    GET: async (_req: Request, ctx: IdContext) => {
      const denied = await family()
      if (denied) return denied
      const id = await idOf(ctx)
      if (!id) return fail(404, 'ENROLLMENT_NOT_FOUND')
      return enrollmentResponse(
        await deps.gateway.gatewayFetch<{ enrollment?: unknown }>(
          `/institutions/enrollments/${encodeURIComponent(id)}`,
        ),
      )
    },
  }

  const institutionEnrollmentChild = {
    POST: async (req: Request, ctx: IdContext) => {
      const denied = await family()
      if (denied) return denied
      if (!sameOrigin(req)) return fail(403, 'FORBIDDEN', 'Origem não permitida.')
      const id = await idOf(ctx)
      if (!id) return fail(404, 'ENROLLMENT_NOT_FOUND')
      const parsed = ChildBody.safeParse(await readBody(req, 4096))
      if (!parsed.success) return fail(400, 'INVALID_INPUT')
      const response = await deps.gateway.gatewayFetch<{ enrollment?: unknown; preview?: unknown }>(
        `/institutions/enrollments/${encodeURIComponent(id)}/child`,
        { method: 'POST', body: parsed.data },
      )
      if ('preview' in parsed.data) {
        if (response.status !== 200) return relayError(response)
        const preview = EnrollmentChildAuthorizationPreviewSchema.safeParse(response.body?.preview)
        if (!preview.success || preview.data.profileId !== parsed.data.profileId)
          return fail(502, 'SERVICE_UNAVAILABLE', TRY_AGAIN)
        return NextResponse.json({ preview: preview.data }, { headers: NO_STORE })
      }
      return enrollmentResponse(response)
    },
  }

  const institutionEnrollmentEnd = {
    POST: async (req: Request, ctx: IdContext) => {
      const denied = await family()
      if (denied) return denied
      if (!sameOrigin(req)) return fail(403, 'FORBIDDEN', 'Origem não permitida.')
      const id = await idOf(ctx)
      if (!id) return fail(404, 'ENROLLMENT_NOT_FOUND')
      return enrollmentResponse(
        await deps.gateway.gatewayFetch<{ enrollment?: unknown }>(
          `/institutions/enrollments/${encodeURIComponent(id)}/end`,
          { method: 'POST', body: {} },
        ),
      )
    },
  }

  const institutionEnrollmentExistingPlan = {
    POST: async (req: Request, ctx: IdContext) => {
      const denied = await family()
      if (denied) return denied
      if (!sameOrigin(req)) return fail(403, 'FORBIDDEN', 'Origem não permitida.')
      const id = await idOf(ctx)
      if (!id) return fail(404, 'ENROLLMENT_NOT_FOUND')
      const actor = await account()
      if (actor instanceof NextResponse) return actor
      if (!actor) return fail(403, 'PARENT_SESSION_REQUIRED')
      // O funil confere o plano da família no servidor e confirma no `institutions`.
      const response = await deps.gateway.gatewayFetchHmac<unknown>(
        '/funnel/internal/commerce/enroll-existing-plan',
        {
          method: 'POST',
          body: { account: actor, origin: { kind: 'institution-enrollment', enrollmentId: id } },
        },
      )
      if (response.status !== 200) return relayError(response)
      if (!isInstitutionEnrollmentConfirmView(response.body))
        return fail(502, 'SERVICE_UNAVAILABLE', TRY_AGAIN)
      return NextResponse.json(response.body, { headers: NO_STORE })
    },
  }

  /**
   * O aceite do plano de cortesia (lote 16, seção 3.4): a inscrição já gravada (criança nova ou
   * esperando o pagamento) ou a criança já inscrita usa a indicação da instituição. Quem confere a
   * indicação (pelo e-mail da sessão), a instituição e a inscrição é o serviço; nada do navegador
   * vai no corpo.
   */
  const institutionEnrollmentCourtesy = {
    POST: async (req: Request, ctx: IdContext) => {
      const denied = await family()
      if (denied) return denied
      if (!sameOrigin(req)) return fail(403, 'FORBIDDEN', 'Origem não permitida.')
      const id = await idOf(ctx)
      if (!id) return fail(404, 'ENROLLMENT_NOT_FOUND')
      return enrollmentResponse(
        await deps.gateway.gatewayFetch<{ enrollment?: unknown }>(
          `/institutions/enrollments/${encodeURIComponent(id)}/courtesy`,
          { method: 'POST', body: {} },
        ),
        COURTESY_TRY_AGAIN,
      )
    },
  }

  /**
   * A autorização da família no mural da clínica (lote 17, seção 13.4). Mesma régua das outras
   * escritas: só o responsável, sem perfil e sem suporte, mesma origem, id em uuid.
   */
  const institutionEnrollmentMural = {
    POST: async (req: Request, ctx: IdContext) => {
      const denied = await family()
      if (denied) return denied
      if (!sameOrigin(req)) return fail(403, 'FORBIDDEN', 'Origem não permitida.')
      const id = await idOf(ctx)
      if (!id) return fail(404, 'ENROLLMENT_NOT_FOUND')
      const parsed = MuralBody.safeParse(await readBody(req, 4096))
      if (!parsed.success) return fail(400, 'INVALID_INPUT')
      return enrollmentResponse(
        await deps.gateway.gatewayFetch<{ enrollment?: unknown }>(
          `/institutions/enrollments/${encodeURIComponent(id)}/mural`,
          { method: 'POST', body: { consent: parsed.data.consent } },
        ),
      )
    },
  }

  return {
    institutionCodeSignup,
    institutionEnrollments,
    institutionEnrollment,
    institutionEnrollmentChild,
    institutionEnrollmentEnd,
    institutionEnrollmentExistingPlan,
    institutionEnrollmentCourtesy,
    institutionEnrollmentMural,
  }
}
