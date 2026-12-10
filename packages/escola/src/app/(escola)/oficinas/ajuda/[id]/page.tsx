import { notFound } from 'next/navigation'
import { HelpConversationView } from '@/components/screens/oficinas-ajuda-screen'
import { requireEscolaSection } from '@/server/escola'
import { isUuid } from '@/server/space-bff'
import { readWorkshopHelpConversation } from '@/server/teaching-reads'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Pedido de ajuda' }

/** E-7: uma conversa de ajuda de oficina, com a resposta da educadora. */
export default async function OficinasAjudaConversaPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  if (!isUuid(id)) notFound()
  const access = await requireEscolaSection('oficinas', `/oficinas/ajuda/${id}`)
  if (!access) return null
  const read = await readWorkshopHelpConversation(id)
  if (!read.ok && read.status === 404) notFound()
  return <HelpConversationView id={id} data={read.ok ? read.data : null} />
}
