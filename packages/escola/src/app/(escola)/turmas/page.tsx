import { EscolaPlaceholder } from '@/components/escola-placeholder'
import { requireEscolaSection } from '@/server/escola'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Turmas' }

export default async function TurmasPage() {
  const access = await requireEscolaSection('turmas')
  if (!access) return null
  return <EscolaPlaceholder section="turmas" staffRole={access.link.role} />
}
