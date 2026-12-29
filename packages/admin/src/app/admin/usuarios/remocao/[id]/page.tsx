import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { notFound, redirect } from 'next/navigation'
import { getSession } from '@/server/session'
import { AdultRemovalRecoveryClient } from '../../adult-removal-recovery-client'

export const dynamic = 'force-dynamic'

/** Current operator comes from the session; a URL reference never grants authority. */
export default async function AdultRemovalPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) redirect('/login')
  if (session.role !== 'superadmin') redirect('/admin/usuarios')
  const target = IdentityUuidSchema.safeParse((await params).id)
  if (!target.success) notFound()
  return <AdultRemovalRecoveryClient targetId={target.data} operatorId={session.id} />
}
