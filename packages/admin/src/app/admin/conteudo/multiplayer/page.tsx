import { getSession } from '@/server/session'
import { MultiplayerClient } from './multiplayer-client'

export const dynamic = 'force-dynamic'

/** Conteúdo › Multiplayer, aba Salas (MP-48, prancha Admin-Salas). */
export default async function MultiplayerSalasPage() {
  const session = await getSession()
  return <MultiplayerClient tab="salas" currentRole={session?.role ?? ''} />
}
