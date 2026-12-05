import { EscolaPlaceholder } from '@/components/escola-placeholder'
import { requireEscolaSection } from '@/server/escola'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Jornada' }

export default async function JornadaPage() {
  const access = await requireEscolaSection('jornada')
  if (!access) return null
  return <EscolaPlaceholder section="jornada" staffRole={access.link.role} />
}
