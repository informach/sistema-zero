import { EscolaPlaceholder } from '@/components/escola-placeholder'
import { requireEscolaSection } from '@/server/escola'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Contrato e vagas' }

export default async function ContratoPage() {
  const access = await requireEscolaSection('contrato')
  if (!access) return null
  return <EscolaPlaceholder section="contrato" staffRole={access.link.role} />
}
