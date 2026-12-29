import { parentSessionOf } from '@sistemazero/member-shell/lib/parent-session'
import { NextResponse } from 'next/server'
import { getSession } from '@/server/session'

/**
 * A família de sessão do responsável AGORA neste navegador (o `sid` regular), para a área da família
 * perceber que outra aba saiu ou entrou com outra conta. Não é credencial: só o id que o documento
 * já carrega no `meta[name="sz-session"]`.
 */
export async function GET() {
  const parent = parentSessionOf(await getSession())
  return NextResponse.json(
    { sessionId: parent?.sessionId ?? null },
    { headers: { 'cache-control': 'private, no-store' } },
  )
}
