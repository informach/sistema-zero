import { redirect } from 'next/navigation'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState } from '@/components/admin/empty-state'
import { getSession } from '@/server/session'
import { LearningHistoryClient } from './learning-history-client'

export const dynamic = 'force-dynamic'

/** Classificação dos fatos de aula antigos (P1-02): só a administração; o Members confere no Auth. */
export default async function LearningHistoryPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!['superadmin', 'admin'].includes(session.role))
    return (
      <div className="space-y-6">
        <AdminHeader
          title="Histórico de aprendizagem"
          description="Quem é dono de cada aula antiga."
          community={false}
        />
        <EmptyState
          title="Área da administração"
          description="A administração do Sistema Zero classifica o histórico de aulas neste espaço."
        />
      </div>
    )
  return <LearningHistoryClient key={session.id} />
}
