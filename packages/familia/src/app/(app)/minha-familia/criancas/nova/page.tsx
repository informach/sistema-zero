import { redirect } from 'next/navigation'
import { canViewParentArea } from '@/lib/parent-view-session'
import { getSession } from '@/server/session'
import { FamilyProfileCreationClient } from './family-profile-recovery-client'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Adicionar uma criança' }

/**
 * Criar um perfil pela família (P1-02): o responsável escolhe a fonte de acesso da família, lê os
 * termos publicados e acompanha a admissão. Quem decide guarda, gestão e vaga é o servidor.
 */
export default async function NewFamilyChildPage() {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect('/login')
  return <FamilyProfileCreationClient parentId={session.id} />
}
