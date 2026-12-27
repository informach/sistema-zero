import { redirect } from 'next/navigation'
import { entryRedirect } from '@/lib/entry-destination'
import { getSession } from '@/server/session'
import { type ConsultaDeEntrada, EntradaDoCriador } from './entrada-do-criador'

export const dynamic = 'force-dynamic'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<ConsultaDeEntrada>
}) {
  const query = await searchParams
  const session = await getSession().catch(() => null)
  const target = entryRedirect(session, query.next)
  if (target) redirect(target)
  return <EntradaDoCriador query={query} />
}
