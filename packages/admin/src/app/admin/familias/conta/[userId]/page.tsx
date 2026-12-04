import type { FamilyDirectoryDetail } from '@sistemazero/core/family-directory'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AdminHeader } from '@/components/admin/admin-header'
import { familyTitle } from '@/lib/family-format'
import { canWriteRole } from '@/lib/types'
import { getFamily, getFamilyOfUser } from '@/server/families'
import { getSession } from '@/server/session'
import { GrantWithoutFamily } from './grant-without-family'

export const dynamic = 'force-dynamic'

/**
 * Da conta para a família: abre a ficha da família da conta (titular ou responsável com vínculo
 * ativo). Sem família, diz isso e leva à ficha da conta, sem inventar uma família; a
 * administração concede acesso aqui mesmo (a conta anterior às famílias não tem outra ficha).
 */
export default async function ContaFamiliaPage({
  params,
}: {
  params: Promise<{ userId: string }>
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  const { userId } = await params
  const result = await getFamilyOfUser(userId)
  const familyIds =
    result.status === 200 ? ((result.body as { familyIds: string[] }).familyIds ?? []) : null
  if (familyIds && familyIds.length === 1) redirect(`/admin/familias/${familyIds[0]}`)
  const families =
    familyIds && familyIds.length > 1
      ? await Promise.all(
          familyIds.map(async (id) => {
            const result = await getFamily(id)
            return {
              id,
              title:
                result.status === 200
                  ? familyTitle(result.body as FamilyDirectoryDetail)
                  : 'Família (não carregou o nome)',
            }
          }),
        )
      : []
  return (
    <div className="space-y-6">
      <AdminHeader
        title="Família da conta"
        description={
          familyIds === null
            ? 'A busca da família não respondeu agora.'
            : familyIds.length === 0
              ? 'Esta conta ainda não faz parte de uma família.'
              : 'Esta conta faz parte de mais de uma família.'
        }
        community={false}
      />
      {families.length > 0 ? (
        <ul className="space-y-2">
          {families.map((family) => (
            <li key={family.id}>
              <Link href={`/admin/familias/${family.id}`} className="font-bold text-primary">
                {family.title}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {familyIds && familyIds.length === 0 && canWriteRole(session.role) ? (
        <GrantWithoutFamily userId={userId} />
      ) : null}
      <Link
        href={`/admin/membros/${encodeURIComponent(userId)}`}
        className="font-bold text-primary"
      >
        Abrir a ficha da conta
      </Link>
    </div>
  )
}
