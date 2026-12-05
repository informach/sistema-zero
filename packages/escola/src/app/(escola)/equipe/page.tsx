import { EscolaPlaceholder } from '@/components/escola-placeholder'
import { requireEscolaSection } from '@/server/escola'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Equipe' }

export default async function EquipePage() {
  const access = await requireEscolaSection('equipe')
  if (!access) return null
  return <EscolaPlaceholder section="equipe" staffRole={access.link.role} />
}
