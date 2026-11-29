import { getSession } from '@/server/session'
import { InstitutionsClient } from './institutions-client'

export const dynamic = 'force-dynamic'

/**
 * Escolas e parceiras (Instituições; Famílias e Escolas, lote 11). O papel só decide a tela (a
 * equipe lê, Admin cria e convida); quem confere cada escrita é o gateway.
 */
export default async function InstitutionsPage() {
  const session = await getSession()
  return <InstitutionsClient currentRole={session?.role ?? ''} />
}
