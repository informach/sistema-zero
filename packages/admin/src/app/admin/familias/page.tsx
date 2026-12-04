import { redirect } from 'next/navigation'
import { getSession } from '@/server/session'
import { FamiliasClient } from './familias-client'

export const dynamic = 'force-dynamic'

/** Pessoas › Famílias: a busca única (responsável, criança, apelido ou pedido). */
export default async function FamiliasPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  return <FamiliasClient />
}
