import { notFound } from 'next/navigation'
import { z } from 'zod'
import { SchoolLessonView } from '@/components/escola/school-lesson-view'
import { schoolLessonRead } from '@/lib/school-lesson'
import { readSchoolActivities, readSchoolLesson } from '@/server/school-tablet'

export const dynamic = 'force-dynamic'

const CARD = 'flex flex-col gap-3 rounded-3xl border border-border bg-card p-6 shadow-sm'

/**
 * Lote K (K3): a aula da Jornada no tablet, pela vaga da escola da sessão do crachá. A atividade do
 * endereço (`?atividade=`) só vale se o aluno a recebeu (aí entram os "Travei nesta parte").
 */
export default async function SchoolLessonPage({
  params,
  searchParams,
}: {
  params: Promise<{ lessonId: string }>
  searchParams: Promise<{ atividade?: string }>
}) {
  const [{ lessonId }, { atividade }] = await Promise.all([params, searchParams])
  const lesson = z.string().uuid().safeParse(lessonId)
  if (!lesson.success) notFound()
  const [response, activities] = await Promise.all([
    readSchoolLesson(lesson.data.toLowerCase()),
    readSchoolActivities(),
  ])
  const activity = (activities ?? []).find(
    (item) => item.id === atividade?.toLowerCase() && item.content.id === lesson.data.toLowerCase(),
  )
  if (response.status === 404) notFound()
  const read = response.status === 200 ? schoolLessonRead(response.body) : null
  if (!read)
    return (
      <section className={CARD}>
        <h1 className="sz-display text-3xl">
          {response.status === 403
            ? 'Esta aula ainda não abriu para você'
            : 'A aula não abriu agora'}
        </h1>
        <p className="text-muted-foreground">
          {response.status === 403
            ? 'Ela ainda não está liberada na sua escola. Chame a professora.'
            : 'Tente de novo daqui a pouco ou chame a professora.'}
        </p>
      </section>
    )
  return (
    <SchoolLessonView
      lessonId={read.id}
      activityId={activity?.id ?? null}
      courseSlug={read.courseSlug}
      title={read.title}
      parts={read.parts}
      positionSeconds={read.positionSeconds}
      completed={read.completed}
      completionAvailable={read.completionAvailable}
    />
  )
}
