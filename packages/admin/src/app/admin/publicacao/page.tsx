import { redirect } from 'next/navigation'
import { getSession } from '@/server/session'
import { PublicacaoClient } from './publicacao-client'

export const dynamic = 'force-dynamic'

/** Conteúdo › Publicação: a esteira de cada conteúdo, da pauta à publicação. */
export default async function PublicacaoPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  return <PublicacaoClient currentUser={{ id: session.id, role: session.role }} />
}
