import { redirect } from 'next/navigation'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState } from '@/components/admin/empty-state'
import { getSession } from '@/server/session'
import { GuardianPoliciesClient } from './guardian-policies-client'

export const dynamic = 'force-dynamic'
export default async function InitialResponsibilityPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!['superadmin', 'admin'].includes(session.role))
    return (
      <div className="space-y-6">
        <AdminHeader
          title="Responsabilidade inicial"
          description="Textos e regras para as famílias."
        />
        <EmptyState
          title="Área da administração"
          description="A administração do Sistema Zero revisa as políticas de responsabilidade neste espaço."
        />
      </div>
    )
  return <GuardianPoliciesClient key={session.id} operatorId={session.id} />
}
