import 'server-only'
import { lessonStudioProjectId } from '@sistemazero/core/studio/lesson-project-id'
import {
  StudioLessonRuntimeDecisionSchema,
  StudioLessonRuntimeRequestSchema,
} from '@sistemazero/core/studio/runtime-authorization'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import { createSchoolGalleryDelivery } from '../server/school-gallery-delivery'
import { createSchoolPintaDelivery } from '../server/school-pinta-delivery'
import type { SchoolTabletModule } from '../server/school-tablet'
import type { SchoolTabletClaims } from '../server/session'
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
  body?: LearningBodyEndpoint | 'studio-context' | 'studio-runtime' | 'none'
  timeoutMs?: number
  /**
   * As leituras do Pinta. C2b: a cópia entregue pelo crachá volta como o desenho que ela guarda
   * (`own`, `chain`, `art`), conferida e lida aqui; o modelo da professora nunca traz entrega.
   */
  pintaRead?: 'own' | 'chain' | 'art' | 'model'
  /** C2b: a decisão do ambiente Python, conferida contra o crachá e entregue sem o perfil. */
  runtime?: true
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
    pattern: new RegExp(`^lessons/${UUID}/blocks/${UUID}/(studio|molda|pensa)-submission$`),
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
    pattern: new RegExp(`^lessons/${UUID}/blocks/${UUID}/pensa-submission$`),
    upstream: 'POST',
    body: 'pensa-submission',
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
    pattern: new RegExp(`^lessons/${UUID}/blocks/${UUID}/pinta-submission$`),
    upstream: 'GET',
    pintaRead: 'own',
  },
  {
    method: 'GET',
    pattern: new RegExp(`^lessons/${UUID}/blocks/${UUID}/pinta-carryover$`),
    upstream: 'GET',
    pintaRead: 'chain',
  },
  {
    method: 'GET',
    pattern: new RegExp(`^lessons/${UUID}/blocks/${UUID}/art-slots$`),
    upstream: 'GET',
    pintaRead: 'art',
  },
  {
    method: 'GET',
    pattern: new RegExp(`^lessons/${UUID}/blocks/${UUID}/pinta-model$`),
    upstream: 'GET',
    pintaRead: 'model',
  },
  // C2b: o Python do bloco do Estúdio. A decisão do ambiente (presa ao perfil e à sessão no
  // Members) e o aquecimento dos objetivos.
  {
    method: 'POST',
    pattern: new RegExp(`^lessons/${UUID}/blocks/${UUID}/studio-runtime$`),
    upstream: 'POST',
    body: 'studio-runtime',
    runtime: true,
  },
  {
    method: 'POST',
    pattern: new RegExp(`^lessons/${UUID}/sections/${UUID}/project-check/warm$`),
    upstream: 'POST',
    body: 'project-check-warm',
  },
]
/**
 * C2b: a entrega do desenho do Pinta (transporte privado). D3: a galeria da aula, também pelo
 * transporte privado, escolhendo entre os trabalhos desta aula (nunca as criações livres).
 */
const PINTA_DELIVERY = new RegExp(`^lessons/(${UUID})/blocks/(${UUID})/pinta-document-delivery$`)
const GALLERY_DELIVERY = new RegExp(`^lessons/(${UUID})/blocks/(${UUID})/gallery-delivery$`)
const RUNTIME_PATH = new RegExp(`^lessons/(${UUID})/blocks/(${UUID})/studio-runtime$`)
const SMALL = 64_000
const LARGE = 2 * 1024 * 1024
/**
 * Os códigos de 403 que a página do tablet lê: a fonte do crachá negada, a vaga e (C2b) o que segue
 * fechado ao crachá. Outro 403 é defeito de configuração da borda (502).
 */
const SCHOOL_403: ReadonlySet<string> = new Set([
  'ACCESS_DENIED',
  'SCHOOL_SEAT_REQUIRED',
  'SCHOOL_PUBLICATION_CLOSED',
  'SCHOOL_GALLERY_DELIVERY_CLOSED',
])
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
    // A cópia entregue já foi trocada pelo desenho (`handle`); sobrou referência, recusa.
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
  if (response.status === 403 && !SCHOOL_403.has(code)) return error(502, 'UPSTREAM_ERROR')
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
 * C2b: a decisão do ambiente Python que o Members deu ao crachá vai à página sem o perfil nem a
 * escola. Aqui ela é conferida inteira contra a sessão de agora (o perfil, a escola e a sessão do
 * ator, a aula, o bloco e o projeto guardado pela sessão, como o editor do tablet o guarda) e só
 * então troca o ator pela vista do tablet (`school_tablet_session_v1`, só a sessão da página).
 * Qualquer diferença é 502: a página nunca recebe uma decisão que não é a dela.
 */
function schoolRuntimeDecision(
  raw: unknown,
  session: SchoolTabletClaims,
  lessonId: string,
  blockId: string,
): unknown | null {
  const parsed = StudioLessonRuntimeDecisionSchema.safeParse(raw)
  if (!parsed.success) return null
  const decision = parsed.data,
    actor = decision.actor
  if (
    actor.accountId !== null ||
    !('school' in actor) ||
    actor.school.purpose !== 'school_learning_scope_v1' ||
    actor.userId !== session.profileId ||
    actor.school.profileId !== session.profileId ||
    actor.school.institutionId !== session.institutionId ||
    actor.school.sessionId !== session.sessionId ||
    decision.context.lessonId !== lessonId ||
    decision.context.blockId !== blockId ||
    decision.projectId !== lessonStudioProjectId(blockId, session.sessionId)
  )
    return null
  const view = StudioLessonRuntimeDecisionSchema.safeParse({
    ...decision,
    actor: {
      userId: session.sessionId,
      accountId: null,
      school: { purpose: 'school_tablet_session_v1', sessionId: session.sessionId },
    },
  })
  return view.success ? view.data : null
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
  gateway,
  delivery: injected,
  gallery: injectedGallery,
}: {
  tablet: Pick<SchoolTabletModule, 'readSession' | 'gatewayFetch'>
  /** C2b: o transporte privado da entrega do Pinta (HMAC do member-shell). D3: e o da galeria. */
  gateway?: { gatewayFetchHmac: (path: string, opts: CallOpts) => Promise<GatewayResponse> }
  delivery?: ReturnType<typeof createSchoolPintaDelivery>
  /** D3: a galeria da aula com os trabalhos desta aula (transporte privado). */
  gallery?: Pick<ReturnType<typeof createSchoolGalleryDelivery>, 'deliver'>
}) {
  const delivery = injected ?? (gateway ? createSchoolPintaDelivery({ gateway }) : null)
  const gallery = injectedGallery ?? (gateway ? createSchoolGalleryDelivery({ gateway }) : null)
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
    // D3: a galeria da aula escolhe entre os trabalhos DESTA aula (os rascunhos do C1 dos editores
    // da ferramenta dela), pelo transporte privado. Nunca as criações livres, que o crachá não tem.
    const galleryPath = req.method === 'POST' ? GALLERY_DELIVERY.exec(path) : null
    if (galleryPath?.[1] && galleryPath[2]) {
      if (!gallery) return error(503, 'GALLERY_DELIVERY_FAILED')
      return gallery.deliver(
        req,
        session,
        galleryPath[1].toLowerCase(),
        galleryPath[2].toLowerCase(),
      )
    }
    const pinta = req.method === 'POST' ? PINTA_DELIVERY.exec(path) : null
    if (pinta?.[1] && pinta[2]) {
      if (!delivery) return error(503, 'PINTA_DELIVERY_FAILED')
      return delivery.deliver(req, session, pinta[1].toLowerCase(), pinta[2].toLowerCase())
    }
    const route = ROUTES.find((item) => item.method === req.method && item.pattern.test(path))
    if (!route) return error(404, 'NOT_FOUND')
    const opts: CallOpts = { method: route.upstream, signal: req.signal }
    if (route.timeoutMs) opts.timeoutMs = route.timeoutMs
    if (route.body && route.body !== 'none') {
      const raw = await req.text().catch(() => null)
      if (raw === null) return error(400, 'VALIDATION_ERROR')
      const limit =
        route.body === 'project-check' ||
        route.body === 'studio-runtime' ||
        route.body.endsWith('-submission')
          ? LARGE
          : SMALL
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
          : route.body === 'studio-runtime'
            ? StudioLessonRuntimeRequestSchema.safeParse(input)
            : learningSchemas[route.body].safeParse(input)
      if (!parsed.success) return error(400, 'VALIDATION_ERROR')
      opts.body = parsed.data
    }
    const response = await tablet.gatewayFetch(`/members/${path}`, opts)
    if (response.status >= 200 && response.status < 300 && response.body != null) {
      if (route.runtime) {
        const ids = RUNTIME_PATH.exec(path)
        const view =
          ids?.[1] && ids[2]
            ? schoolRuntimeDecision(
                response.body,
                session,
                ids[1].toLowerCase(),
                ids[2].toLowerCase(),
              )
            : null
        if (!view) return error(502, 'UPSTREAM_ERROR')
        return respond({ ...response, body: view }, route)
      }
      // O modelo da professora vai com o endereço assinado (o player só abre assim).
      if (route.pintaRead === 'model' && delivery && !hasPintaDelivery(response.body)) {
        try {
          const signal = AbortSignal.any([req.signal, AbortSignal.timeout(20_000)])
          return respond({ ...response, body: await delivery.model(response.body, signal) }, route)
        } catch {
          return error(502, 'UPSTREAM_ERROR')
        }
      }
      if (
        route.pintaRead &&
        route.pintaRead !== 'model' &&
        hasPintaDelivery(response.body) &&
        delivery
      ) {
        const blockId = segments[3]?.toLowerCase() ?? ''
        try {
          const signal = AbortSignal.any([req.signal, AbortSignal.timeout(50_000)])
          const body = await delivery.inline(
            route.pintaRead,
            response.body,
            session,
            blockId,
            signal,
          )
          return respond({ ...response, body }, route)
        } catch {
          return error(502, 'UPSTREAM_ERROR')
        }
      }
    }
    return respond(response, route)
  }
  return { schoolLearning: { GET: handle, POST: handle } }
}
