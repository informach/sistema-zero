import { redirect } from 'next/navigation'
import { getSession } from '@/server/session'
import { SondagemCliente } from './sondagem-cliente'

export const dynamic = 'force-dynamic'

/** A sondagem do Realizador: o objetivo e seis perguntas antes de escolher a prova. */
export default async function SondagemPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  return <SondagemCliente />
}
