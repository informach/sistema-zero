import { redirect } from 'next/navigation'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState } from '@/components/admin/empty-state'
import { getSession } from '@/server/session'
import { ConsentPoliciesClient } from './consent-policies-client'

export const dynamic = 'force-dynamic'
export default async function ConsentPoliciesPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!['superadmin', 'admin'].includes(session.role))
    return (
      <div className="space-y-6">
        <AdminHeader title="Autorizações" description="Textos apresentados aos responsáveis." />
        <EmptyState
          title="Área da administração"
          description="A administração do Sistema Zero revisa e publica os textos de autorização neste espaço."
        />
      </div>
    )
  return <ConsentPoliciesClient operatorId={session.id} />
}
