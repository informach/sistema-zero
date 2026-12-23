import { getSession } from '@/server/session'
import { MultiplayerClient } from '../multiplayer-client'

export const dynamic = 'force-dynamic'

/** Conteúdo › Multiplayer, aba Denúncias (MP-48, prancha Admin-Denuncias). */
export default async function MultiplayerDenunciasPage() {
  const session = await getSession()
  return <MultiplayerClient tab="denuncias" currentRole={session?.role ?? ''} />
}
