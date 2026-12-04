import { redirect } from 'next/navigation'
import { getSession } from '@/server/session'
import { EquipeClient } from './equipe-client'

export const dynamic = 'force-dynamic'

/** Configuração › Equipe e filas: quem cuida de cada fila da Caixa, ausências e horas planejadas. */
export default async function EquipePage() {
  const session = await getSession()
  if (!session) redirect('/login')
  return <EquipeClient currentUser={{ id: session.id, role: session.role }} />
}
