import { redirect } from 'next/navigation'
import { AdminHeader } from '@/components/admin/admin-header'
import { CatalogTabs } from '@/components/admin/catalog-tabs'
import { EmptyState } from '@/components/admin/empty-state'
import { familyApprovalScope } from '@/server/family-catalog'
import { getSession } from '@/server/session'
import { FamilyCatalogClient } from './family-catalog-client'

export const dynamic = 'force-dynamic'
export default async function FamilyCatalogPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!['superadmin', 'admin'].includes(session.role))
    return (
      <div className="space-y-6">
        <AdminHeader title="Catálogo" description="Condições comerciais das famílias." />
        <CatalogTabs />
        <EmptyState
          title="Área da gestão comercial"
          description="A administração do Sistema Zero confere os preços e prepara as ofertas das famílias neste espaço."
        />
      </div>
    )
  return <FamilyCatalogClient scope={familyApprovalScope()} />
}
