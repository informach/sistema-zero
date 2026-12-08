import type { AssignContent } from '@/components/screens/atribuir-form'
import { type AtribuirData, AtribuirView } from '@/components/screens/atribuir-screen'
import { libraryMeta } from '@/lib/teaching'
import { requireEscolaSection } from '@/server/escola'
import { readClassStudents } from '@/server/school-reads'
import { isUuid } from '@/server/space-bff'
import { readTeachingClasses } from '@/server/teaching-classes'
import { readLessonCards, readLibrary } from '@/server/teaching-reads'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Atribuir atividade' }

const one = (value: string | string[] | undefined) =>
  typeof value === 'string' && isUuid(value) ? value.toLowerCase() : null

/** O conteúdo pedido no endereço: a aula de um curso (`?aula=`) ou a atividade (`?atividade=`). */
async function readContent(
  lessonId: string | null,
  activityId: string | null,
): Promise<AssignContent | 'sem-conteudo' | 'erro'> {
  if (lessonId) {
    const cards = await readLessonCards([lessonId])
    if (!cards.ok) return 'erro'
    const card = cards.data.lessons[0]
    if (!card) return 'sem-conteudo'
    return {
      kind: 'jornada_aula',
      id: card.lessonId,
      label: `Curso · ${card.courseTitle} · aula ${card.number}`,
      title: card.title,
      meta: card.minutes ? `cerca de ${card.minutes} min` : card.courseTitle,
      tabletCompletion: card.tabletCompletion,
      familyProfileTabletCompletion: card.familyProfileTabletCompletion,
      tablet: null,
    }
  }
  const library = await readLibrary()
  if (!library.ok) return 'erro'
  const activity = library.data.activities.find((a) => a.activityId === activityId)
  if (!activity) return 'sem-conteudo'
  return {
    kind: 'biblioteca_atividade',
    id: activity.activityId,
    label: `Biblioteca Escolar · ${activity.title}`,
    title: activity.title,
    meta: libraryMeta(activity),
    tabletCompletion: null,
    tablet: activity.devices.includes('tablet'),
  }
}

/**
 * P5 Atribuir atividade (A3). As turmas são as de quem atribui; a atividade da biblioteca só vai
 * para as turmas que o contrato cobre (o serviço das escolas confere de novo e recusa as outras).
 * A turma escolhida fica no endereço (`?turma=`), e a lista de alunos dela vem do servidor.
 */
export default async function AtribuirPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const access = await requireEscolaSection('atividades')
  if (!access) return null
  const query = await searchParams
  const lessonId = one(query.aula)
  const activityId = lessonId ? null : one(query.atividade)
  let data: AtribuirData
  if (!lessonId && !activityId) data = { state: 'escolher' }
  else {
    const [content, classes] = await Promise.all([
      readContent(lessonId, activityId),
      readTeachingClasses(access.link),
    ])
    if (content === 'erro' || !classes.ok) data = { state: 'erro' }
    else if (content === 'sem-conteudo') data = { state: 'sem-conteudo' }
    else {
      const library = content.kind === 'biblioteca_atividade'
      const eligible = classes.data.filter((klass) => !library || klass.libraryCovered)
      const asked = one(query.turma)
      const klass = eligible.find((c) => c.id === asked) ?? eligible[0]
      if (!klass) data = { state: 'sem-turma', library }
      else {
        const students = await readClassStudents(access.link.institutionId, klass.id)
        const someStudents = query.para === 'alunos'
        const param = `${lessonId ? `aula=${lessonId}` : `atividade=${activityId}`}${someStudents ? '&para=alunos' : ''}`
        data = {
          state: 'pronto',
          content,
          classes: eligible.map((c) => ({ id: c.id, name: c.name, students: c.students })),
          classId: klass.id,
          students: students.ok ? students.data.students : null,
          baseHref: `/atividades/atribuir?${param}`,
          initialAudience: someStudents ? 'alunos' : 'turma',
        }
      }
    }
  }
  return <AtribuirView data={data} />
}
