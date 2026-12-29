import { getSession } from '@/server/session'
import { MultiplayerClient } from '../multiplayer-client'

export const dynamic = 'force-dynamic'

/** Conteúdo › Multiplayer, aba Uso (MP-48, prancha Admin-Uso). */
export default async function MultiplayerUsoPage() {
  const session = await getSession()
  return <MultiplayerClient tab="uso" currentRole={session?.role ?? ''} />
}
