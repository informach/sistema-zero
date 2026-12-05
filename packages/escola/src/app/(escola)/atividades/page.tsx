import { EscolaPlaceholder } from '@/components/escola-placeholder'
import { requireEscolaSection } from '@/server/escola'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Atividades' }

export default async function AtividadesPage() {
  const access = await requireEscolaSection('atividades')
  if (!access) return null
  return <EscolaPlaceholder section="atividades" staffRole={access.link.role} />
}
