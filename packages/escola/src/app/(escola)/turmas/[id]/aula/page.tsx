import { notFound } from 'next/navigation'
import { ErrorCard, PageHead } from '@/components/escola-ui'
import { EmSalaView } from '@/components/screens/em-sala-screen'
import { formatWeekdayDay } from '@/lib/escola-format'
import { requireEscolaSection } from '@/server/escola'
import { readActivities, readClassSession, readResults } from '@/server/school-reads'
import { isUuid } from '@/server/space-bff'
import { readTeachingClass } from '@/server/teaching-classes'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Em sala' }

/**
 * P6 Em sala (A3): a aula em sala da turma (E4). A janela do Zappy existe só onde a regra da turma é
 * "quando o professor liga" (do 6º ao 9º e no médio que escolheu assim); o serviço confere.
 */
export default async function EmSalaPage({ params }: { params: Promise<{ id: string }> }) {
  const access = await requireEscolaSection('turmas')
  if (!access) return null
  const { id: raw } = await params
  if (!isUuid(raw)) notFound()
  const classId = raw.toLowerCase()
  const institutionId = access.link.institutionId
  const klass = await readTeachingClass(access.link, classId)
  if (!klass.ok) {
    if (klass.status === 404) notFound()
    return (
      <>
        <PageHead crumb={{ href: '/turmas', label: 'Turmas' }} title="Em sala" />
        <ErrorCard title="A turma não carregou agora." />
      </>
    )
  }
  const [session, opens] = await Promise.all([
    readClassSession(institutionId, classId),
    readActivities(institutionId, 'abertas', classId),
  ])
  const activities = opens.ok ? opens.data.items : []
  const open = session.ok ? session.data.session : undefined
  // A atividade da aula: a marcada ao começar (se ainda estiver aberta); a aula sem atividade
  // marcada mostra a aberta mais nova da turma.
  const activity = !open
    ? null
    : open.assignmentId
      ? (activities.find((a) => a.id === open.assignmentId) ?? null)
      : (activities[0] ?? null)
  const results = activity ? await readResults(institutionId, activity.id) : null
  return (
    <EmSalaView
      data={{
        klass: klass.data,
        today: formatWeekdayDay(new Date()),
        session: open,
        activities,
        activity,
        results: results?.ok ? results.data : null,
      }}
    />
  )
}
