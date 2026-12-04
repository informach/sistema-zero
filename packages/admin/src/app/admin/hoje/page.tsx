import { redirect } from 'next/navigation'
import { canAccessSection } from '@/components/admin/nav'
import { getSession } from '@/server/session'
import { HojeClient } from './hoje-client'

export const dynamic = 'force-dynamic'

/**
 * Hoje: quem está fora e quem cobre, o que vence para a pessoa, as filas da equipe, os encontros
 * do dia e como foi ontem. Repete o gate por seção do layout de `/admin/professor`, porque mostra
 * as mesmas filas.
 */
export default async function HojePage() {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!canAccessSection(session.role, '/admin/hoje')) redirect('/login')
  return <HojeClient firstName={session.firstName?.trim() ?? ''} userId={session.id} />
}
