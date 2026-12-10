import { getSession } from '@/server/session'
import { SchoolsClient } from './schools-client'

export const dynamic = 'force-dynamic'

/**
 * Escolas (Sistema Zero Escola, lote G). O papel só decide a tela (a equipe lê, Admin cria e muda);
 * quem confere cada escrita é o gateway.
 */
export default async function SchoolsPage() {
  const session = await getSession()
  return <SchoolsClient currentRole={session?.role ?? ''} />
}
