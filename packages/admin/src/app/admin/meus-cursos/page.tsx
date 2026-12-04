import { redirect } from 'next/navigation'
import { getSession } from '@/server/session'
import { MeusCursosClient } from './meus-cursos-client'

export const dynamic = 'force-dynamic'

/** Meus cursos: os cursos em que a pessoa é autora ou revisora (melhoria do admin, Lote 16). */
export default async function MeusCursosPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  return <MeusCursosClient />
}
