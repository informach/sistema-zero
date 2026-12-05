import { EscolaPlaceholder } from '@/components/escola-placeholder'
import { requireEscolaSection } from '@/server/escola'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Relatórios' }

export default async function RelatoriosPage() {
  const access = await requireEscolaSection('relatorios')
  if (!access) return null
  return <EscolaPlaceholder section="relatorios" staffRole={access.link.role} />
}
