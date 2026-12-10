import { forwardUpstream } from '@/server/forward'
import { getLearnerScorecard } from '@/server/members'

export const dynamic = 'force-dynamic'

/** Trilhas por faixa (U4): a ficha da criança, aba "Trilhas e conquistas" (`:userId` = o perfil). */
export async function GET(_req: Request, { params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params
  const response = forwardUpstream(await getLearnerScorecard(userId))
  response.headers.set('cache-control', 'private, no-store')
  return response
}
