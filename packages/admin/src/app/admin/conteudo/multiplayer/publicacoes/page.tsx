import { getSession } from '@/server/session'
import { MultiplayerClient } from '../multiplayer-client'

export const dynamic = 'force-dynamic'

/**
 * Conteúdo › Multiplayer, aba Publicações (MP-48, 28/12/2026): as salas de jogos publicados no
 * Mural, com o estado da revisão do post e as ações que o Hub já tinha (aprovar e retirar).
 */
export default async function MultiplayerPublicacoesPage() {
  const session = await getSession()
  return <MultiplayerClient tab="publicacoes" currentRole={session?.role ?? ''} />
}
