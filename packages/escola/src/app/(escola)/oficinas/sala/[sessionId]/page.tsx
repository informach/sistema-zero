import { notFound } from 'next/navigation'
import { EscolaLiveRoom } from '@/components/screens/oficina-sala'
import { requireEscolaSection } from '@/server/escola'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Sala da oficina' }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Oficinas da escola E-9: a sala de quem conduz, pelo app Escola. A sala é a de sempre do Live
 * (`LiveClassroom` em modo professora); o Members só a abre para quem tem a delegação de agora na
 * turma da escola.
 */
export default async function OficinaSalaPage({
  params,
}: {
  params: Promise<{ sessionId: string }>
}) {
  const access = await requireEscolaSection('oficinas')
  if (!access) return null
  const { sessionId } = await params
  if (!UUID.test(sessionId)) notFound()
  return <EscolaLiveRoom sessionId={sessionId.toLowerCase()} />
}
