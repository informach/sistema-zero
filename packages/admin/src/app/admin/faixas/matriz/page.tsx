import { getSession } from '@/server/session'
import { MatrizClient } from './matriz-client'

export const dynamic = 'force-dynamic'

/** Faixas e trilhas › Matriz de trilhas: uma trilha por área em cada faixa (trilhas por faixa, U4). */
export default async function MatrizPage() {
  const session = await getSession()
  return <MatrizClient currentRole={session?.role ?? ''} />
}
