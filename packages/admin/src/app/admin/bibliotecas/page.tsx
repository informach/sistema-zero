import { redirect } from 'next/navigation'
import { canWriteRole } from '@/lib/types'
import { getSession } from '@/server/session'
import { ActivityLibrariesClient } from './activity-libraries-client'

export const dynamic = 'force-dynamic'

/** Bibliotecas de atividades (P1-10): a equipe lê; a administração escreve, revisa e publica. */
export default async function ActivityLibrariesPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  return (
    <ActivityLibrariesClient
      key={`${session.id}:${session.role}:${session.status}`}
      canWrite={canWriteRole(session.role)}
      userId={session.id}
    />
  )
}
