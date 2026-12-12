import { getSession } from '@/server/session'
import { ForaDeTrilhaClient } from './fora-de-trilha-client'

export const dynamic = 'force-dynamic'

/**
 * Faixas e trilhas › Atividades fora de trilha (Marco B, prancha ADM-2): as atividades e as
 * bibliotecas no ar que a criança ainda não vê, porque só se chega a uma atividade pela trilha.
 */
export default async function ForaDeTrilhaPage() {
  const session = await getSession()
  return <ForaDeTrilhaClient currentRole={session?.role ?? ''} />
}
