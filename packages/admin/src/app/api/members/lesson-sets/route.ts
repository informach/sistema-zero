import { forwardUpstream } from '@/server/forward'
import { createLessonSet, listLessonSets } from '@/server/members'

/**
 * Conjuntos de aulas (Famílias e Escolas, lote 18): a lista com os filtros `courseId` e `status`
 * (equipe) e a criação (Admin; a borda e o members conferem o papel). O conjunto nasce rascunho.
 */
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams
  return forwardUpstream(
    await listLessonSets({ courseId: params.get('courseId'), status: params.get('status') }),
  )
}

export async function POST(req: Request) {
  const json = await req.json().catch(() => null)
  return forwardUpstream(await createLessonSet(json))
}
