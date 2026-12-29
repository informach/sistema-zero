import { notFound } from 'next/navigation'
import { ErrorCard, PageHead } from '@/components/escola-ui'
import { ResultadoView } from '@/components/screens/resultado-screen'
import { requireEscolaSection } from '@/server/escola'
import { readActivity, readResults } from '@/server/school-reads'
import { isUuid } from '@/server/space-bff'
import { readTeachingClass } from '@/server/teaching-classes'
import { readLessonCards } from '@/server/teaching-reads'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Resultado da atividade' }

/**
 * P7 Resultado da atividade (A3). O professor só abre as atividades das turmas dele (a de outra
 * turma é como não existir: 404 do serviço); a gestão e a coordenação, as da escola. A volta para a
 * turma só aparece quando a página da turma abre para quem lê (a turma de um ano encerrado não).
 */
export default async function ResultadoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ filtro?: string | string[] }>
}) {
  const access = await requireEscolaSection('atividades')
  if (!access) return null
  const [{ id: raw }, query] = await Promise.all([params, searchParams])
  if (!isUuid(raw)) notFound()
  const institutionId = access.link.institutionId
  const activity = await readActivity(institutionId, raw.toLowerCase())
  if (!activity.ok) {
    if (activity.status === 404) notFound()
    return (
      <>
        <PageHead crumb={{ href: '/atividades', label: 'Atividades' }} title="Resultado" />
        <ErrorCard title="A atividade não carregou agora." />
      </>
    )
  }
  const view = activity.data.activity
  const [results, cards, klass] = await Promise.all([
    view.status === 'rascunho' ? null : readResults(institutionId, view.id),
    view.content.kind === 'jornada_aula' ? readLessonCards([view.content.id]) : null,
    readTeachingClass(access.link, view.classId),
  ])
  return (
    <ResultadoView
      data={{
        activity: view,
        results: results?.ok ? results.data : null,
        lesson: cards?.ok ? (cards.data.lessons[0] ?? null) : null,
        filter: query.filtro === 'olhar' ? 'olhar' : 'todos',
        classReachable: klass.ok,
      }}
    />
  )
}
