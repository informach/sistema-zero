import { EscolaPlaceholder } from '@/components/escola-placeholder'
import { requireEscolaSection } from '@/server/escola'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Ajuda' }

export default async function AjudaPage() {
  const access = await requireEscolaSection('ajuda')
  if (!access) return null
  return <EscolaPlaceholder section="ajuda" staffRole={access.link.role} />
}
