import { getSession } from '@/server/session'
import { FaixasClient } from './faixas-client'

export const dynamic = 'force-dynamic'

/** Faixas e trilhas › Faixas: as sete faixas, o editor da faixa e as áreas (trilhas por faixa, U4). */
export default async function FaixasPage() {
  const session = await getSession()
  return <FaixasClient currentRole={session?.role ?? ''} />
}
