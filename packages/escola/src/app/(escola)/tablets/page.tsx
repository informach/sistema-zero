import { EscolaPlaceholder } from '@/components/escola-placeholder'
import { requireEscolaSection } from '@/server/escola'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Tablets e crachás' }

export default async function TabletsPage() {
  const access = await requireEscolaSection('tablets')
  if (!access) return null
  return <EscolaPlaceholder section="tablets" staffRole={access.link.role} />
}
