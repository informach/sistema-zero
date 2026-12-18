import { redirect } from 'next/navigation'
import { getEnv } from '@/lib/env'
import { canWriteRole } from '@/lib/types'
import { getSession } from '@/server/session'
import { FamiliaClient } from './familia-client'

export const dynamic = 'force-dynamic'

/** A ficha da família: pessoas, aparelhos, acesso, cobranças, indicação, atendimento e linha do tempo. */
export default async function FamiliaPage({ params }: { params: Promise<{ familyId: string }> }) {
  const session = await getSession()
  if (!session) redirect('/login')
  const { familyId } = await params
  return (
    <FamiliaClient
      familyId={familyId}
      allowMural={process.env.RAILWAY_ENVIRONMENT_NAME === 'staging'}
      canWrite={canWriteRole(session.role)}
      helpdeskAppUrl={getEnv().HELPDESK_APP_URL ?? null}
    />
  )
}
