import { notFound, redirect } from 'next/navigation'
import { nextLessonOf } from '@/lib/course-outline'
import { entradaCurso } from '@/lib/entrada-curso'
import { cursoHref } from '@/lib/familia-routes'
import { readCurso } from '@/server/aprender-curso'

export const dynamic = 'force-dynamic'

export default async function Comecar({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (
    (process.env.RAILWAY_ENVIRONMENT_NAME !== 'staging' &&
      process.env.RAILWAY_ENVIRONMENT_NAME !== 'production') ||
    !entradaCurso(slug)
  )
    notFound()
  const read = await readCurso(slug)
  if (read.kind !== 'curso') redirect(cursoHref(slug))
  const next = nextLessonOf(read.data.course)
  redirect(cursoHref(slug, next && !next.lesson.locked ? next.lesson.id : null))
}
