import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { redirect } from 'next/navigation'
import { canViewParentArea } from '@/lib/parent-view-session'
import { getSession } from '@/server/session'
import { GuardiansClient } from './guardians-client'

export const dynamic = 'force-dynamic'
export default async function GuardiansPage({
  searchParams,
}: {
  searchParams: Promise<{ perfil?: string }>
}) {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect('/login')
  const selected = IdentityUuidSchema.safeParse((await searchParams).perfil)
  return (
    <GuardiansClient
      parentName={session.firstName}
      userId={session.id}
      initialProfileId={selected.success ? selected.data : null}
    />
  )
}
