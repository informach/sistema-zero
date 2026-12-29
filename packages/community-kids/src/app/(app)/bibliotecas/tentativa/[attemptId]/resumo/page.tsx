import { notFound, redirect } from 'next/navigation'
import { getSession } from '@/server/session'
import { ResumoDaTentativa } from './resumo-da-tentativa'

export const dynamic = 'force-dynamic'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** O resumo do simulado do Realizador, na área da pessoa (só ela vê; o link é ela quem gera). */
export default async function ResumoPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const session = await getSession()
  if (!session) redirect('/login')
  const { attemptId } = await params
  if (!UUID.test(attemptId)) notFound()
  return <ResumoDaTentativa key={attemptId} attemptId={attemptId} />
}
