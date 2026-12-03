import { redirect } from 'next/navigation'
import { getSession } from '@/server/session'
import { AccessRightsClient } from './access-rights-client'

export const dynamic = 'force-dynamic'

/** Direitos de acesso (P1-03): a equipe consulta; só a administração concede e revoga. */
export default async function AccessRightsPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  return <AccessRightsClient canWrite={['superadmin', 'admin'].includes(session.role)} />
}
