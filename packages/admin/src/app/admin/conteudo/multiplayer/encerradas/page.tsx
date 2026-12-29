import { getSession } from '@/server/session'
import { MultiplayerClient } from '../multiplayer-client'

export const dynamic = 'force-dynamic'

/**
 * Conteúdo › Multiplayer, aba Encerradas (MP-48, 28/12/2026): as salas que fecharam nos últimos 30
 * dias, com a causa do fim que o serviço gravou e o direito de quem abriu.
 */
export default async function MultiplayerEncerradasPage() {
  const session = await getSession()
  return <MultiplayerClient tab="encerradas" currentRole={session?.role ?? ''} />
}
