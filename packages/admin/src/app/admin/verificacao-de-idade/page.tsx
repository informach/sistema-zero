import { redirect } from 'next/navigation'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState } from '@/components/admin/empty-state'
import { getSession } from '@/server/session'
import { AssurancePoliciesClient } from './assurance-policies-client'

export const dynamic = 'force-dynamic'
export default async function AgeAssurancePage() {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!['superadmin', 'admin'].includes(session.role))
    return (
      <div className="space-y-6">
        <AdminHeader
          title="Verificação de idade"
          description="Regras de avaliação por finalidade."
        />
        <EmptyState
          title="Área da administração"
          description="A administração do Sistema Zero revisa e publica as regras de verificação neste espaço."
        />
      </div>
    )
  return <AssurancePoliciesClient key={session.id} operatorId={session.id} />
}
