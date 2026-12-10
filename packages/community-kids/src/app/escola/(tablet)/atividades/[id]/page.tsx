import { notFound } from 'next/navigation'
import { z } from 'zod'
import { SchoolActivityView } from '@/components/escola/school-activity-view'
import { schoolLessonSendsToWall } from '@/lib/school-wall-lesson'
import { readSchoolActivities, readSchoolPlayer } from '@/server/school-tablet'

export const dynamic = 'force-dynamic'

/**
 * Lote K (K3): a atividade da escola. A vista vem da lista do aluno (a instrução de agora); abrir
 * (guardar a versão vista) acontece na tela, depois que ela aparece. C2: na aula da Jornada, as
 * partes vêm da mesma leitura do player comum (o curso pelo id da atividade e a aula). Revisão do
 * C2: o aviso de que a aula não conclui no tablet vem só do `tabletCompletion` do Members (a régua
 * `schoolTabletCompletion` sobre a estrutura guardada, a mesma do cartão da professora); sem o
 * campo, o tablet não promete concluir. A aula trancada pela sequência tem o texto próprio.
 * Revisão final: "quem vê pelo mural" só quando a aula tem um jogo que vai ao mural.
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
              completionAvailable: lesson.tabletCompletion === true,
              sendsToWall: schoolLessonSendsToWall(lesson),
            }
          : null
      }
      lessonFailed={!lesson && read.state !== 'locked'}
      lessonLocked={read.state === 'locked'}
    />
  )
}
