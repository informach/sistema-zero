import { notFound } from 'next/navigation'
import { z } from 'zod'
import { SchoolActivityView } from '@/components/escola/school-activity-view'
import { schoolLessonRead } from '@/lib/school-lesson'
import { readSchoolActivities, readSchoolLesson } from '@/server/school-tablet'

export const dynamic = 'force-dynamic'

/**
 * Lote K (K3): a atividade da escola. A vista vem da lista do aluno (a instrução de agora); abrir
 * (guardar a versão vista) acontece na tela, depois que ela aparece. Na aula da Jornada, as partes
 * e se ela conclui no tablet vêm do Members pela vaga da escola.
 */
export default async function SchoolActivityPage({ params }: { params: Promise<{ id: string }> }) {
  const id = z
    .string()
    .uuid()
    .safeParse((await params).id)
  if (!id.success) notFound()
  const activities = await readSchoolActivities()
  const activity = activities?.find((item) => item.id === id.data.toLowerCase())
  if (!activity) notFound()
  if (activity.content.kind !== 'jornada_aula')
    return <SchoolActivityView activity={activity} lesson={null} />
  const response = await readSchoolLesson(activity.content.id)
  const lesson = response.status === 200 ? schoolLessonRead(response.body) : null
  return (
    <SchoolActivityView
      activity={activity}
      lesson={
        lesson
          ? {
              parts: lesson.parts.map((part) => ({ id: part.id, title: part.title })),
              completed: lesson.completed,
              completionAvailable: lesson.completionAvailable,
            }
          : null
      }
      lessonFailed={!lesson}
    />
  )
}
