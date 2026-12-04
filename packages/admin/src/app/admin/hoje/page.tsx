import { redirect } from 'next/navigation'
import { canAccessSection } from '@/components/admin/nav'
import { getSession } from '@/server/session'
import { HojeClient } from './hoje-client'
import { ProfessorHoje } from './professor-hoje'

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
  // O professor (Lote 16) tem o Hoje dele: as dúvidas, a Publicação e os cursos em que trabalha.
  if (session.role === 'professor')
    return <ProfessorHoje firstName={session.firstName?.trim() ?? ''} userId={session.id} />
  return <HojeClient firstName={session.firstName?.trim() ?? ''} userId={session.id} />
}
