import {
  ProfileMergeCandidateSchema,
  ProfileMergeConsentCommandSchema,
  ProfileMergeViewSchema,
  StartProfileMergeCommandSchema,
} from '@sistemazero/core/profile-merge'
import {
  documentMatchesParentSession,
  parentSessionOf,
} from '@sistemazero/member-shell/lib/parent-session'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import type { CallOpts, GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import { NextResponse } from 'next/server'
import { z } from 'zod'

/**
 * Lote M do Sistema Zero Escola: a junção do perfil da escola no perfil da família, no Família. O
 * responsável vê os pares que pode juntar (a página do filho), começa (a prévia vem pronta), lê o
 * andamento e confirma, item por item. Quem confere tudo é o Auth (a sessão própria do responsável,
 * a guarda de agora em cada perfil, o login de até 15 minutos no consentimento); aqui o BFF só deixa
 * passar a própria conta do responsável, com o documento da mesma sessão, e os corpos na régua do
 * contrato do core. Da resposta do Auth só passam o status, o código, a frase e a junção validada.
 *
 * A coorte do bilhete começa pelo próprio resgate (`server/school-ticket.ts`), que devolve a junção.
 * Sem `'server-only'` de propósito: a fábrica é testada com dependências falsas.
 */
export type ProfileMergeDeps = {
  getSession: () => Promise<SessionUser | null>
  gatewayFetch: <T = unknown>(
    path: string,
    opts?: Pick<CallOpts, 'method' | 'body'>,
  ) => Promise<GatewayResponse<T>>
}

const NO_STORE = { 'cache-control': 'private, no-store' }
const Id = z.string().uuid()

/** As recusas do Auth que a tela sabe explicar (o resto vira "não deu agora"). */
const PASSING_CODES = new Set([
  'PROFILE_MERGE_NOT_ALLOWED',
  'PROFILE_MERGE_CONFLICT',
  'PROFILE_MERGE_NOT_FOUND',
  'PROFILE_MERGE_CONSENT_MISMATCH',
  'SCHOOL_ACCESS_UNAVAILABLE',
  'PARENT_REAUTH_REQUIRED',
  'FORBIDDEN',
  'TOO_MANY_REQUESTS',
])

function refuse(code: string, status: number, message?: string, retryAfter?: string) {
  return NextResponse.json(
    { error: message ? { code, message } : { code } },
    { status, headers: retryAfter ? { ...NO_STORE, 'retry-after': retryAfter } : NO_STORE },
  )
}

function upstreamRefusal(result: GatewayResponse<unknown>) {
  const error = (result.body as { error?: { code?: unknown; message?: unknown } } | null)?.error
  const code = typeof error?.code === 'string' && PASSING_CODES.has(error.code) ? error.code : null
  const message = code && typeof error?.message === 'string' ? error.message.slice(0, 300) : null
  if (result.status === 429)
    return refuse('TOO_MANY_REQUESTS', 429, undefined, result.retryAfter ?? undefined)
  if (result.status === 401)
    return code ? refuse(code, 401, message ?? undefined) : refuse('UNAUTHENTICATED', 401)
  // A junção desligada no Auth (as rotas não existem): a tela não oferece nada.
  if (result.status === 404 && !code) return refuse('PROFILE_MERGE_UNAVAILABLE', 404)
  if (code && result.status >= 400 && result.status < 500)
    return refuse(code, result.status, message ?? undefined)
  return refuse('SERVICE_UNAVAILABLE', 503)
}

/** A junção da resposta do Auth, validada pelo contrato; fora da forma, `null`. */
export function readProfileMerge(body: unknown) {
  const merge = (body as { merge?: unknown } | null)?.merge
  const parsed = ProfileMergeViewSchema.safeParse(merge)
  return parsed.success ? parsed.data : null
}

export function createProfileMergeRoutes(deps: ProfileMergeDeps) {
  /** A própria conta do responsável, com o documento da mesma sessão (escrita e leitura). */
  async function gate(req: Request) {
    const session = await deps.getSession()
    if (!session) return refuse('UNAUTHENTICATED', 401)
    if (session.act)
      return refuse(
        'IMPERSONATION_FORBIDDEN',
        403,
        'Juntar os perfis é feito na própria conta do responsável, sem sessão de suporte.',
      )
    const parent = parentSessionOf(session)
    if (!parent) return refuse('PARENT_SESSION_REQUIRED', 403)
    if (!documentMatchesParentSession(req, parent)) return refuse('SESSION_CHANGED', 409)
    return null
  }

  async function mergeResponse(result: GatewayResponse<unknown>) {
    if (result.status !== 200) return upstreamRefusal(result)
    const merge = readProfileMerge(result.body)
    if (!merge) return refuse('SERVICE_UNAVAILABLE', 502)
    return NextResponse.json({ merge }, { headers: NO_STORE })
  }

  type Context = { params: Promise<Record<string, string>> }

  return {
    candidates: {
      GET: async (req: Request, context: Context) => {
        const refused = await gate(req)
        if (refused) return refused
        const id = Id.safeParse((await context.params).id)
        if (!id.success) return refuse('INVALID_INPUT', 400)
        const result = await deps.gatewayFetch<{ candidates?: unknown }>(
          `/auth/parents/profiles/${encodeURIComponent(id.data.toLowerCase())}/merge-candidates`,
        )
        // A junção desligada: nenhum par para oferecer (a página fica como antes).
        if (result.status === 404)
          return NextResponse.json({ candidates: [] }, { headers: NO_STORE })
        if (result.status !== 200) return upstreamRefusal(result)
        const parsed = z
          .array(ProfileMergeCandidateSchema)
          .max(20)
          .safeParse(result.body?.candidates)
        if (!parsed.success) return refuse('SERVICE_UNAVAILABLE', 502)
        return NextResponse.json({ candidates: parsed.data }, { headers: NO_STORE })
      },
    },
    start: {
      POST: async (req: Request) => {
        const refused = await gate(req)
        if (refused) return refused
        const body = StartProfileMergeCommandSchema.safeParse(await req.json().catch(() => null))
        if (!body.success) return refuse('INVALID_INPUT', 400)
        return mergeResponse(
          await deps.gatewayFetch('/auth/parents/profile-merges', {
            method: 'POST',
            body: body.data,
          }),
        )
      },
    },
    read: {
      GET: async (req: Request, context: Context) => {
        const refused = await gate(req)
        if (refused) return refused
        const runId = Id.safeParse((await context.params).runId)
        if (!runId.success) return refuse('INVALID_INPUT', 400)
        return mergeResponse(
          await deps.gatewayFetch(
            `/auth/parents/profile-merges/${encodeURIComponent(runId.data.toLowerCase())}`,
          ),
        )
      },
    },
    consent: {
      POST: async (req: Request, context: Context) => {
        const refused = await gate(req)
        if (refused) return refused
        const runId = Id.safeParse((await context.params).runId)
        const body = ProfileMergeConsentCommandSchema.safeParse(await req.json().catch(() => null))
        if (!runId.success || !body.success) return refuse('INVALID_INPUT', 400)
        return mergeResponse(
          await deps.gatewayFetch(
            `/auth/parents/profile-merges/${encodeURIComponent(runId.data.toLowerCase())}/consent`,
            { method: 'POST', body: body.data },
          ),
        )
      },
    },
  }
}
