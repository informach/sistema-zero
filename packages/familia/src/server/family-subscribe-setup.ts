import { FamilyAccountSchema } from '@sistemazero/core/family-identity'
import {
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  readJsonBodyWithLimit,
} from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { isSameOriginRequest } from '@sistemazero/member-shell/lib/csrf'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import type { CallOpts, GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { FamilySubscribeSetupRequestSchema } from '../lib/family-subscribe-setup'

const PRIVATE = { 'cache-control': 'private, no-store' }
const Directory = z.strictObject({
  families: z.array(FamilyAccountSchema).max(100),
  nextCursor: IdentityUuidSchema.nullable(),
})
const InitialReceipt = z.strictObject({
  requestId: IdentityUuidSchema,
  outcome: z.enum(['created', 'existing']),
  family: FamilyAccountSchema,
})
type Deps = {
  getSession(): Promise<SessionUser | null>
  gateway(path: string, options?: CallOpts): Promise<GatewayResponse>
}
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: PRIVATE })
const refuse = (code: string, status: number, message: string) =>
  reply({ error: { code, message } }, status)
const unavailable = () =>
  refuse(
    'FAMILY_SETUP_UNAVAILABLE',
    503,
    'Não conseguimos conferir a família agora. Tente novamente.',
  )

/** Somente a sessão regular própria. O Auth requalifica o SID real em CADA operação. */
async function actor(request: Request, deps: Deps) {
  request.signal.throwIfAborted()
  const session = await deps.getSession()
  request.signal.throwIfAborted()
  if (!session) return refuse('UNAUTHENTICATED', 401, 'Entre novamente na sua conta.')
  if (session.act || session.activeProfile || session.kids || !session.regularSessionId)
    return refuse('OWN_ACCOUNT_REQUIRED', 403, 'Use a sessão regular da própria conta.')
  if (request.headers.get('x-sz-viewer') !== session.id)
    return refuse('SESSION_CHANGED', 409, 'Você trocou de conta. Recarregue esta página.')
  return session
}
function upstream(status: number) {
  if (status === 401) return refuse('UNAUTHENTICATED', 401, 'Entre novamente na sua conta.')
  if (status === 403)
    return refuse('OWN_ACCOUNT_REQUIRED', 403, 'Use a sessão regular da própria conta.')
  if (status === 409)
    return refuse(
      'FAMILY_SETUP_CONFLICT',
      409,
      'Confira seu vínculo em Minha família antes de continuar.',
    )
  if (status === 429)
    return refuse('RATE_LIMITED', 429, 'Espere um pouco antes de tentar novamente.')
  return unavailable()
}
export function createFamilySubscribeSetupRoutes(deps: Deps) {
  const run = (request: Request, work: (session: SessionUser) => Promise<Response>) =>
    (async () => {
      try {
        const session = await actor(request, deps)
        if (session instanceof Response) return session
        return await work(session)
      } catch {
        request.signal.throwIfAborted()
        return unavailable()
      }
    })()
  return {
    GET: (request: Request) =>
      run(request, async (session) => {
        const result = await deps.gateway('/auth/families', {
          method: 'GET',
          query: { limit: 100 },
          signal: request.signal,
          timeoutMs: 10000,
        })
        request.signal.throwIfAborted()
        if (result.status !== 200) return upstream(result.status)
        const parsed = Directory.safeParse(result.body)
        if (!parsed.success) return unavailable()
        const { families, nextCursor } = parsed.data
        if (
          (!families.length && nextCursor !== null) ||
          new Set(families.map((family) => family.id)).size !== families.length ||
          families.some((family) => family.state === 'closed')
        )
          return unavailable()
        if (!families.length) return reply({ state: 'absent' })
        if (
          nextCursor !== null ||
          families.length !== 1 ||
          families[0]?.state !== 'active' ||
          families[0].principalUserId !== session.id
        )
          return reply({ state: 'attention' })
        // Apenas presença. O propósito checkout_scope ainda decide a família/permissão atuais.
        return reply({ state: 'present' })
      }),
    POST: (request: Request) =>
      run(request, async (session) => {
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
          return refuse('FORBIDDEN', 403, 'Abra esta página para preparar sua família.')
        let body: unknown
        try {
          body = await readJsonBodyWithLimit(request, 2048, request.signal)
        } catch (error) {
          if (error instanceof InvalidJsonBodyError || error instanceof RequestBodyTooLargeError)
            return refuse('INVALID_INPUT', 400, 'Confira o pedido.')
          throw error
        }
        const parsed = FamilySubscribeSetupRequestSchema.safeParse(body)
        if (!parsed.success) return refuse('INVALID_INPUT', 400, 'Confira o pedido.')
        const result = await deps.gateway('/auth/families/initial', {
          method: 'POST',
          body: parsed.data,
          signal: request.signal,
          timeoutMs: 10000,
        })
        request.signal.throwIfAborted()
        if (result.status !== 200 && result.status !== 201) return upstream(result.status)
        const receipt = InitialReceipt.safeParse(result.body)
        if (
          !receipt.success ||
          receipt.data.requestId !== parsed.data.requestId ||
          receipt.data.family.state !== 'active' ||
          receipt.data.family.principalUserId !== session.id ||
          (receipt.data.outcome === 'created' &&
            (result.status !== 201 || receipt.data.family.id !== parsed.data.requestId)) ||
          (receipt.data.outcome === 'existing' && result.status !== 200)
        )
          return unavailable()
        return reply({ state: 'present', requestId: parsed.data.requestId })
      }),
  }
}
