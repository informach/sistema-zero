import { HelpListView } from '@/components/screens/oficinas-ajuda-screen'
import { requireEscolaSection } from '@/server/escola'
import { readWorkshopHelp } from '@/server/teaching-reads'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Pedidos de ajuda das oficinas' }

/**
 * E-7: os pedidos de ajuda que as crianças fazem nos encontros das oficinas que a pessoa pode
 * conduzir ou ajudar agora. A conversa é da criança: o responsável também a lê, no Família.
 */
export default async function OficinasAjudaPage() {
  const access = await requireEscolaSection('oficinas', '/oficinas/ajuda')
  if (!access) return null
  const help = await readWorkshopHelp()
  return <HelpListView items={help.ok ? help.data.conversations : null} />
}
