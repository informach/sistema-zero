import { EscolaPlaceholder } from '@/components/escola-placeholder'
import { requireEscolaSection } from '@/server/escola'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Alunos e famílias' }

export default async function AlunosPage() {
  const access = await requireEscolaSection('alunos')
  if (!access) return null
  return <EscolaPlaceholder section="alunos" staffRole={access.link.role} />
}
