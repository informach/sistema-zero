import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { redirect } from 'next/navigation'
import { AdultosDaCasa } from '@/components/familia/minha-familia/adultos-da-casa'
import { canViewParentArea } from '@/lib/parent-view-session'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Adultos da casa' }

/** Adultos da casa (Mesa da família, lote 3, 16/12/2026; antes "Responsáveis"). */
export default async function GuardiansPage({
  searchParams,
}: {
  searchParams: Promise<{ perfil?: string }>
}) {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect('/login')
  const selected = IdentityUuidSchema.safeParse((await searchParams).perfil)
  return (
    <AdultosDaCasa userId={session.id} initialProfileId={selected.success ? selected.data : null} />
  )
}
