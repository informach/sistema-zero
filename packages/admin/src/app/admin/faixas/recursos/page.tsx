import { getSession } from '@/server/session'
import { RecursosClient } from './recursos-client'

export const dynamic = 'force-dynamic'

/** Faixas e trilhas › Recursos das ferramentas: o que cada faixa libera (trilhas por faixa, U4). */
export default async function RecursosPage() {
  const session = await getSession()
  return <RecursosClient currentRole={session?.role ?? ''} />
}
