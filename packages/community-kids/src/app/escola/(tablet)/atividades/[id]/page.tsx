import { schoolTabletCompletion } from '@sistemazero/core/institutions'
import { notFound } from 'next/navigation'
import { z } from 'zod'
import { SchoolActivityView } from '@/components/escola/school-activity-view'
import { readSchoolActivities, readSchoolPlayer } from '@/server/school-tablet'

export const dynamic = 'force-dynamic'

/**
 * Lote K (K3): a atividade da escola. A vista vem da lista do aluno (a instrução de agora); abrir
 * (guardar a versão vista) acontece na tela, depois que ela aparece. C2: na aula da Jornada, as
 * partes vêm da mesma leitura do player comum (o curso pelo id da atividade e a aula), e o aviso de
 * que a aula não conclui no tablet segue a régua do core (`schoolTabletCompletion`).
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
  const read = await readSchoolPlayer(activity.content.parentId, activity.content.id)
  const lesson = read.state === 'ready' ? read.lesson : null
  return (
    <SchoolActivityView
      activity={activity}
      lesson={
        lesson
          ? {
              parts: (lesson.sections?.length
                ? lesson.sections
                : [{ id: lesson.id, title: lesson.title }]
              ).map((part) => ({ id: part.id, title: part.title })),
              completed: lesson.completed,
              completionAvailable: schoolTabletCompletion(lesson.blocks, lesson.sections ?? []),
            }
          : null
      }
      lessonFailed={!lesson}
    />
  )
}
