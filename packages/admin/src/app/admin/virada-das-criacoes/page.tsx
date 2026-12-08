import { redirect } from 'next/navigation'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState } from '@/components/admin/empty-state'
import { getSession } from '@/server/session'
import { CreationCutClient } from './creation-cut-client'

export const dynamic = 'force-dynamic'

/**
 * Virada das criações (lote V7b-admin): os passos da V7b, com prévia e aplicação, pela sessão da
 * administradora. Só a administração; o Gateway e o Members conferem de novo em cada passo.
 */
export default async function CreationCutPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!['superadmin', 'admin'].includes(session.role))
    return (
      <div className="space-y-6">
        <AdminHeader
          title="Virada das criações"
          description="A passagem das criações para o armazenamento novo."
          community={false}
        />
        <EmptyState
          title="Área da administração"
          description="A administração do Sistema Zero conduz a virada das criações neste espaço."
        />
      </div>
    )
  return <CreationCutClient key={session.id} />
}
