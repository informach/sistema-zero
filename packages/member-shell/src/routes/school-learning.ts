import 'server-only'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import type { SchoolTabletModule } from '../server/school-tablet'
import { type LearningBodyEndpoint, learningSchemas } from './learning'

const NO_STORE = { 'cache-control': 'private, no-store' }
const ERROR_CODE = /^[A-Z][A-Z0-9_]{0,63}$/
const UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}'
const SLUG = '[a-z0-9](?:[a-z0-9-]{0,198}[a-z0-9])?'
const StudioContextBody = z.object({
  confirm: z
    .object({ baselineId: z.string().regex(/^[a-f0-9]{64}$/), environment: z.unknown() })
    .optional(),
})

type Upstream = 'GET' | 'POST' | 'PUT'
interface Route {
  /** O método que o player usa no BFF. */
  method: 'GET' | 'POST'
  pattern: RegExp
  /** O método na borda (as escritas de progresso e navegação são PUT no Members). */
  upstream: Upstream
  body?: LearningBodyEndpoint | 'studio-context' | 'none'
  timeoutMs?: number
  /** As leituras do Pinta: um documento entregue precisaria de assinatura por perfil; recusa. */
  pintaRead?: boolean
}

/**
 * C2 (Sistema Zero Escola): o que o player comum do tablet alcança, caminho por caminho, o mesmo
 * conjunto que a borda abre à sessão do crachá (`kidsMayAccess`). O caminho de dentro (depois de
 * `/api/escola/membros/`) é o do Members sem o `/members/`.
 */
const ROUTES: readonly Route[] = [
  { method: 'GET', pattern: new RegExp(`^courses/${SLUG}/lessons/${UUID}$`), upstream: 'GET' },
  {
    method: 'POST',
    pattern: new RegExp(`^lessons/${UUID}/complete$`),
    upstream: 'POST',
    body: 'none',
  },
  {
    method: 'POST',
    pattern: new RegExp(`^lessons/${UUID}/navigation$`),
    upstream: 'PUT',
    body: 'navigation',
  },
  {
    method: 'POST',
    pattern: new RegExp(`^lessons/${UUID}/blocks/${UUID}/learning-progress$`),
    upstream: 'PUT',
    body: 'learning-progress',
  },
  {
    method: 'POST',
    pattern: new RegExp(`^lessons/${UUID}/blocks/${UUID}/learning-attempts$`),
    upstream: 'POST',
    body: 'learning-attempts',
  },
  {
    method: 'POST',
    pattern: new RegExp(`^lessons/${UUID}/blocks/${UUID}/quiz-attempts$`),
    upstream: 'POST',
    body: 'quiz-attempts',
  },
  {
    method: 'POST',
    pattern: new RegExp(`^lessons/${UUID}/sections/${UUID}/project-check$`),
    upstream: 'POST',
    body: 'project-check',
    // Os objetivos que rodam o jogo esperam o executor (a borda dá 160 s).
    timeoutMs: 165_000,
  },
  {
    method: 'POST',
    pattern: new RegExp(`^lessons/${UUID}/blocks/${UUID}/studio-context$`),
    upstream: 'POST',
    body: 'studio-context',
  },
  {
    method: 'GET',
    pattern: new RegExp(`^lessons/${UUID}/blocks/${UUID}/(studio|molda)-submission$`),
    upstream: 'GET',
  },
  {
    method: 'POST',
    pattern: new RegExp(`^lessons/${UUID}/blocks/${UUID}/studio-submission$`),
    upstream: 'POST',
    body: 'studio-submission',
  },
  {
    method: 'POST',
    pattern: new RegExp(`^lessons/${UUID}/blocks/${UUID}/molda-submission$`),
    upstream: 'POST',
    body: 'molda-submission',
  },
  {
    method: 'GET',
    pattern: new RegExp(`^lessons/${UUID}/blocks/${UUID}/studio-carryover$`),
    upstream: 'GET',
  },
  {
    method: 'GET',
    pattern: new RegExp(
      `^lessons/${UUID}/blocks/${UUID}/(pinta-submission|pinta-carryover|pinta-model|art-slots)$`,
    ),
    upstream: 'GET',
    pintaRead: true,
  },
]
const SMALL = 64_000
const LARGE = 2 * 1024 * 1024
const SHA256 = /^[a-f0-9]{64}$/
const DETAIL_HASHES_MAX = 64

/**
 * Revisão do C2: os detalhes da recusa que o cliente comum lê (`ApiError.details`): a revisão da
 * conta (`currentRevision`), a versão do editor que a conta pede (`requiredVersion`) e as partes
 * que faltam (`hashes`). Só essas chaves, cada uma na sua forma, e a lista com teto; o resto do
 * corpo do Members nunca sai daqui.
 */
function playerDetails(raw: unknown): Record<string, unknown> | null {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return null
  const input = raw as Record<string, unknown>,
    out: Record<string, unknown> = {}
  const count = (value: unknown, min: number) =>
    typeof value === 'number' && Number.isSafeInteger(value) && value >= min
  if (count(input.currentRevision, 0)) out.currentRevision = input.currentRevision
  if (count(input.requiredVersion, 1)) out.requiredVersion = input.requiredVersion
  if (Array.isArray(input.hashes) && input.hashes.length <= DETAIL_HASHES_MAX) {
    const hashes = input.hashes.filter(
      (hash): hash is string => typeof hash === 'string' && SHA256.test(hash),
    )
    if (hashes.length) out.hashes = hashes
  }
  return Object.keys(out).length ? out : null
}

function error(status: number, code: string, message?: string) {
  return NextResponse.json(
    { error: { code, ...(message ? { message } : {}) } },
    { status, headers: NO_STORE },
  )
}
/** Um documento do Pinta entregue (só a família entrega hoje): nunca vai cru nem assinado aqui. */
function hasPintaDelivery(value: unknown, depth = 0): boolean {
  if (depth > 6 || value === null || typeof value !== 'object') return false
  if (Array.isArray(value)) return value.some((item) => hasPintaDelivery(item, depth + 1))
  if ((value as { kind?: unknown }).kind === 'pinta-lesson-delivery') return true
  return Object.values(value).some((item) => hasPintaDelivery(item, depth + 1))
}
/**
 * A resposta da borda para a página. O sucesso vai como veio (a mesma vista do player da família);
 * a recusa vai só com o código, a frase do Members, os detalhes que o player lê
 * (`playerDetails`) e o prazo do quiz. Um 401 é a sessão do crachá que acabou; um 403 que não é a
 * recusa da fonte ou da vaga é defeito de configuração (502).
 */
function respond(response: GatewayResponse<unknown>, route: Route) {
  const headers = {
    ...NO_STORE,
    ...(response.retryAfter ? { 'retry-after': response.retryAfter } : {}),
  }
  if (response.status >= 200 && response.status < 300) {
    if (response.body == null) return error(502, 'UPSTREAM_ERROR')
    if (route.pintaRead && hasPintaDelivery(response.body)) return error(502, 'UPSTREAM_ERROR')
    return NextResponse.json(response.body, { status: response.status, headers })
  }
  if (response.status === 401) return error(401, 'SCHOOL_SESSION_REQUIRED')
  if (response.status < 400 || response.status > 599) return error(502, 'UPSTREAM_ERROR')
  const envelope = response.body as {
    error?: { code?: unknown; message?: unknown; details?: unknown }
    retryAvailableAt?: unknown
  } | null
  const raw = envelope?.error?.code,
    code = typeof raw === 'string' && ERROR_CODE.test(raw) ? raw : 'UPSTREAM_ERROR'
  if (response.status === 403 && code !== 'ACCESS_DENIED' && code !== 'SCHOOL_SEAT_REQUIRED')
    return error(502, 'UPSTREAM_ERROR')
  const message = envelope?.error?.message,
    details = playerDetails(envelope?.error?.details)
  return NextResponse.json(
    {
      error: {
        code,
        ...(typeof message === 'string' && message.length <= 500 ? { message } : {}),
        ...(details ? { details } : {}),
      },
      ...(typeof envelope?.retryAvailableAt === 'string' &&
      !Number.isNaN(Date.parse(envelope.retryAvailableAt))
        ? { retryAvailableAt: envelope.retryAvailableAt }
        : {}),
    },
    { status: response.status, headers },
  )
}

/**
 * C2 (Sistema Zero Escola): o BFF do player comum da aula no tablet (`/api/escola/membros/*`). O
 * player chama os mesmos caminhos da família com outro prefixo (`apiBase`), e este módulo leva cada
 * um à borda com o Bearer da sessão do crachá. Nada da sessão do Kids é lido ou escrito aqui.
 *
 * - Só a lista acima, cada caminho com o seu método e o corpo conferido pelo mesmo esquema do
 *   player da família. O resto é 404, sem sair daqui.
 * - Toda chamada, inclusive a leitura, pede a sessão do crachá de agora e a prova da página
 *   (`x-sz-session` do documento ou `x-sz-viewer` do player, iguais à sessão): a página esquecida
 *   do colega anterior não lê nem grava nada.
 */
export function createSchoolLearningRoutes({
  tablet,
}: {
  tablet: Pick<SchoolTabletModule, 'readSession' | 'gatewayFetch'>
}) {
  async function handle(req: Request, ctx: { params: Promise<{ path?: string[] }> }) {
    const session = await tablet.readSession()
    if (!session) return error(401, 'SCHOOL_SESSION_REQUIRED')
    const proofs = [req.headers.get('x-sz-session'), req.headers.get('x-sz-viewer')].filter(
      (value): value is string => value !== null && value !== '',
    )
    if (!proofs.length || proofs.some((proof) => proof !== session.sessionId))
      return error(409, 'SESSION_CHANGED')
    const segments = (await ctx.params).path ?? []
    if (!segments.length || segments.some((segment) => !segment || segment.includes('/')))
      return error(404, 'NOT_FOUND')
    const path = segments.join('/')
    const route = ROUTES.find((item) => item.method === req.method && item.pattern.test(path))
    if (!route) return error(404, 'NOT_FOUND')
    const opts: CallOpts = { method: route.upstream, signal: req.signal }
    if (route.timeoutMs) opts.timeoutMs = route.timeoutMs
    if (route.body && route.body !== 'none') {
      const raw = await req.text().catch(() => null)
      if (raw === null) return error(400, 'VALIDATION_ERROR')
      const limit =
        route.body === 'project-check' || route.body.endsWith('-submission') ? LARGE : SMALL
      if (new TextEncoder().encode(raw).length > limit) return error(413, 'PAYLOAD_TOO_LARGE')
      let input: unknown
      try {
        input = raw.trim() === '' && route.body === 'studio-context' ? {} : JSON.parse(raw)
      } catch {
        return error(400, 'VALIDATION_ERROR')
      }
      const parsed =
        route.body === 'studio-context'
          ? StudioContextBody.safeParse(input)
          : learningSchemas[route.body].safeParse(input)
      if (!parsed.success) return error(400, 'VALIDATION_ERROR')
      opts.body = parsed.data
    }
    return respond(await tablet.gatewayFetch(`/members/${path}`, opts), route)
  }
  return { schoolLearning: { GET: handle, POST: handle } }
}
