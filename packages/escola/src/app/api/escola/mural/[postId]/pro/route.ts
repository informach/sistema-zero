import { r2GetObjectUgc } from '@sistemazero/member-shell/server/r2'
import { createWallRuntime } from '@/server/school-wall-play'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * D2, P2 Mural da turma: o jogo do Pro de um aluno, compilado pelo compilador do Pro (o mesmo da
 * aula) a partir dos bytes lidos e conferidos no servidor (`server/school-wall-play.ts`).
 */
const wall = createWallRuntime({ storage: { open: r2GetObjectUgc } })

export async function POST(request: Request, context: { params: Promise<{ postId: string }> }) {
  const { postId } = await context.params
  return wall.pro(request, postId)
}
