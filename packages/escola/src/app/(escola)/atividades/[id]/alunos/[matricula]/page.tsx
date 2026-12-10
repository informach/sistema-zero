import { notFound } from 'next/navigation'
import { ErrorCard, PageHead } from '@/components/escola-ui'
import { TrabalhoView } from '@/components/screens/trabalho-screen'
import { requireEscolaSection } from '@/server/escola'
import { readActivity, readResults, readThread } from '@/server/school-reads'
import { isUuid } from '@/server/space-bff'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Trabalho do aluno' }

/**
 * P8 Trabalho do aluno com recados (A3): a conversa é a da atividade com o aluno (E4). Só quem
 * recebeu a atividade tem a página; a atividade de outra turma é como não existir.
 */
export default async function TrabalhoPage({
  params,
}: {
  params: Promise<{ id: string; matricula: string }>
}) {
  const access = await requireEscolaSection('atividades')
  if (!access) return null
  const { id, matricula } = await params
  if (!isUuid(id) || !isUuid(matricula)) notFound()
  const institutionId = access.link.institutionId
  const activityId = id.toLowerCase()
  const enrollmentId = matricula.toLowerCase()
  const activity = await readActivity(institutionId, activityId)
  if (!activity.ok) {
    if (activity.status === 404) notFound()
    return (
      <>
        <PageHead
          crumb={{ href: `/atividades/${activityId}`, label: 'Atividade' }}
          title="Trabalho do aluno"
        />
        <ErrorCard title="A atividade não carregou agora." />
      </>
    )
  }
  const recipient = activity.data.activity.recipients.find((r) => r.enrollmentId === enrollmentId)
  if (!recipient) notFound()
  const [results, thread] = await Promise.all([
    readResults(institutionId, activityId),
    readThread(institutionId, activityId, enrollmentId),
  ])
  return (
    <TrabalhoView
      data={{
        now: new Date().toISOString(),
        activity: activity.data.activity,
        recipient,
        row: results.ok
          ? (results.data.rows.find((row) => row.enrollmentId === enrollmentId) ?? null)
          : null,
        thread: thread.ok ? thread.data : null,
        // A gestão e a coordenação leem a conversa sem marcar como lida para quem dá aula.
        markRead: access.link.role === 'professor',
      }}
    />
  )
}
