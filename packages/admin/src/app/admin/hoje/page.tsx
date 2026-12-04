import { redirect } from 'next/navigation'
import { canAccessSection } from '@/components/admin/nav'
import { getSession } from '@/server/session'
import { ProfessorHomeClient } from '../professor/professor-home-client'

export const dynamic = 'force-dynamic'

/**
 * Hoje: o que precisa da equipe no dia, os encontros e as filas, numa tela só. Repete o gate
 * por seção do layout de `/admin/professor`, porque mostra as mesmas filas.
 */
export default async function HojePage() {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!canAccessSection(session.role, '/admin/hoje')) redirect('/login')
  return <ProfessorHomeClient firstName={session.firstName?.trim() ?? ''} />
}
