import { EscolaPlaceholder } from '@/components/escola-placeholder'
import { requireEscolaSection } from '@/server/escola'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Formação' }

export default async function FormacaoPage() {
  const access = await requireEscolaSection('formacao')
  if (!access) return null
  return <EscolaPlaceholder section="formacao" staffRole={access.link.role} />
}
