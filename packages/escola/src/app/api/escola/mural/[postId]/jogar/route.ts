import { r2GetObjectUgc } from '@sistemazero/member-shell/server/r2'
import { createWallPlay } from '@/server/school-wall-play'

export const dynamic = 'force-dynamic'

/**
 * C4, P2 Mural da turma: "Jogar" o envio de um aluno antes de decidir (ou o jogo no mural). O
 * projeto sai dos bytes lidos e conferidos no servidor (`server/school-wall-play.ts`).
 */
const play = createWallPlay({ storage: { open: r2GetObjectUgc } })

export async function POST(request: Request, context: { params: Promise<{ postId: string }> }) {
  const { postId } = await context.params
  return play(request, postId)
}
