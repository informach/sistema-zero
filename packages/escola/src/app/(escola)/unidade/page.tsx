import { EscolaPlaceholder } from '@/components/escola-placeholder'
import { requireEscolaSection } from '@/server/escola'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Visão da unidade' }

export default async function UnidadePage() {
  const access = await requireEscolaSection('unidade')
  if (!access) return null
  return <EscolaPlaceholder section="unidade" staffRole={access.link.role} />
}
