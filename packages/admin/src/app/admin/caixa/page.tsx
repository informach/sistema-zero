import { redirect } from 'next/navigation'
import { canWriteRole } from '@/lib/types'
import { getSession } from '@/server/session'
import { CaixaClient } from './caixa-client'

export const dynamic = 'force-dynamic'

/** Caixa: tudo o que espera a equipe numa lista só, com dono, substituto e prazo por fila. */
export default async function CaixaPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  return (
    <CaixaClient
      currentUser={{ id: session.id, role: session.role, admin: canWriteRole(session.role) }}
    />
  )
}
