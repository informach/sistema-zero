import { r2GetObjectUgc } from '@sistemazero/member-shell/server/r2'
import { createWallRuntime } from '@/server/school-wall-play'

export const dynamic = 'force-dynamic'

/**
 * D2, P2 Mural da turma: o ambiente Python do jogo de um aluno, para a equipe com a própria sessão.
 * O envio é confirmado de novo e os bytes conferidos no servidor (`server/school-wall-play.ts`).
 */
const runtime = createWallRuntime({ storage: { open: r2GetObjectUgc } })

export async function POST(request: Request, context: { params: Promise<{ postId: string }> }) {
  const { postId } = await context.params
  return runtime.environment(request, postId)
}
