import { redirect } from 'next/navigation'
import { escolaHome } from '@/lib/escola-menu'
import { readEscolaAccess } from '@/server/escola'

export const dynamic = 'force-dynamic'

/** A raiz abre a primeira tela da função: a unidade para a gestão, as turmas para o professor. */
export default async function EscolaHomePage() {
  const access = await readEscolaAccess()
  if (access.state === 'anonymous') redirect('/login')
  // Recusada ou não confirmada: o layout já mostra a tela com o motivo.
  if (access.state !== 'ok') return null
  redirect(escolaHome(access.link.role))
}
