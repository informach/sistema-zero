import { redirect } from 'next/navigation'
import { canWriteRole } from '@/lib/types'
import { getSession } from '@/server/session'
import { ScholarshipsClient } from './scholarships-client'

export const dynamic = 'force-dynamic'

/** Bolsas próprias (P1-09): a equipe acompanha e indica; a administração decide. */
export default async function ScholarshipsPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  return <ScholarshipsClient isAdmin={canWriteRole(session.role)} userId={session.id} />
}
