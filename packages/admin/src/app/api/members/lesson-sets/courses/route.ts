import { forwardUpstream } from '@/server/forward'
import { listLessonSetCourses } from '@/server/members'

/**
 * Os cursos que podem ter conjunto (gravados, para crianças, fora do arquivo), com as aulas em
 * ordem, o número de cada uma e o "fora do ar" (Famílias e Escolas, lote 18; equipe).
 */
export async function GET() {
  return forwardUpstream(await listLessonSetCourses())
}
