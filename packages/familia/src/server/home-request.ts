import 'server-only'
import { readParentSession } from '@sistemazero/member-shell/lib/parent-session'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { headers } from 'next/headers'

/**
 * O pedido que as rotas BFF da criança esperam, montado no render da página: os cabeçalhos do
 * documento (cookies, `x-forwarded-*`) mais `x-sz-session` com a sessão do responsável (sem ela,
 * as rotas recusam e cada leitura da criança vira `falhou`).
 */
export async function homeRequest(session: SessionUser | null): Promise<Request> {
  const incoming = await headers()
  const forwarded = new Headers(incoming)
  forwarded.delete('x-sz-session')
  const parent = session ? readParentSession(session) : null
  if (parent?.ok) forwarded.set('x-sz-session', parent.parent.sessionId)
  const host = incoming.get('x-forwarded-host') ?? incoming.get('host') ?? 'localhost'
  const proto = incoming.get('x-forwarded-proto')?.split(',')[0]?.trim() || 'http'
  return new Request(new URL('/', `${proto}://${host}`), { headers: forwarded })
}
