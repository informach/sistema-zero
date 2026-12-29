import { listMyTeachingCourses } from '@/server/editorial'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'

/** "Meus cursos" (Lote 16): os cursos em que a pessoa é autora ou revisora. */
export async function GET() {
  const result = forwardUpstream(await listMyTeachingCourses())
  result.headers.set('cache-control', 'private, no-store')
  return result
}
