import 'server-only'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { createLogger } from '@sistemazero/core/logging'
import { FamilyScholarshipsResponseSchema } from '@sistemazero/core/scholarships'
import { NextResponse } from 'next/server'
import { readParentSession } from '../lib/parent-session'
import type { SessionUser } from '../lib/types'

const logger = createLogger({ level: 'error' })
type Gateway = (
  path: string,
  options: { method: 'GET'; signal: AbortSignal; timeoutMs: number },
) => Promise<{ status: number; body: unknown }>
type Session = { getSession(): Promise<SessionUser | null> }

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'cache-control': 'private, no-store' } })
}
const failure = (code: string, message: string, status: number) =>
  reply({ error: { code, message } }, status)

/**
 * Bolsas da família na área dos responsáveis (P1-09). Vai com o JWT da sessão própria do
 * responsável; o Members exige a gestão familiar atual (D2). A resposta é remontada pelo contrato
 * do Core: nada de justificativa, motivo ou dado de outra família chega à tela.
 */
export function createFamilyScholarshipsRoute(deps: { session: Session; gateway: Gateway }) {
  return {
    GET: async (request: Request, context: { params: Promise<{ id: string }> }) => {
      try {
        const user = await deps.session.getSession()
        if (!user) return failure('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
        const verdict = readParentSession(user)
        if (!verdict.ok)
          return verdict.reason === 'unauthorized'
            ? failure('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
            : failure('PARENT_SESSION_REQUIRED', 'Use a própria sessão do responsável.', 403)
        const id = IdentityUuidSchema.safeParse((await context.params).id)
        if (!id.success) return failure('VALIDATION_ERROR', 'Família inválida.', 400)
        const result = await deps.gateway(`/members/parents/families/${id.data}/scholarships`, {
          method: 'GET',
          signal: request.signal,
          timeoutMs: 20000,
        })
        if (result.status === 401)
          return failure('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
        if (result.status === 403 || result.status === 404)
          return failure(
            'FORBIDDEN',
            'As bolsas desta família não estão disponíveis para sua conta.',
            403,
          )
        if (result.status !== 200)
          return failure('SCHOLARSHIPS_UNAVAILABLE', 'Não conseguimos ver as bolsas agora.', 503)
        const parsed = FamilyScholarshipsResponseSchema.safeParse(result.body)
        return parsed.success
          ? reply(parsed.data)
          : failure('SCHOLARSHIPS_UNAVAILABLE', 'Não conseguimos ver as bolsas agora.', 503)
      } catch (cause) {
        request.signal.throwIfAborted()
        logger.error('family.scholarships.unavailable', {
          error: cause instanceof Error ? cause.name : 'unknown',
        })
        return failure('SCHOLARSHIPS_UNAVAILABLE', 'Não conseguimos ver as bolsas agora.', 503)
      }
    },
  }
}
