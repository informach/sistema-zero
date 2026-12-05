import { ImportarView } from '@/components/screens/importar-screen'
import { requireEscolaSection } from '@/server/escola'
import { currentYear, readImport, readUnit, readYears } from '@/server/school-reads'
import { isUuid } from '@/server/space-bff'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Importar alunos' }

/** G8 Importar alunos (gestão e coordenação). A prévia aberta vem do endereço (`?planilha=`). */
export default async function ImportarPage({
  searchParams,
}: {
  searchParams: Promise<{ planilha?: string | string[]; ignoradas?: string | string[] }>
}) {
  const access = await requireEscolaSection('alunos')
  if (!access) return null
  const id = access.link.institutionId
  const params = await searchParams
  const batchId =
    typeof params.planilha === 'string' && isUuid(params.planilha) ? params.planilha : null
  const [years, unit, batch] = await Promise.all([
    readYears(id),
    readUnit(id),
    batchId ? readImport(id, batchId.toLowerCase()) : Promise.resolve(null),
  ])
  const ignored =
    typeof params.ignoradas === 'string'
      ? params.ignoradas
          .split('|')
          .map((name) => name.trim().slice(0, 60))
          .filter(Boolean)
          .slice(0, 10)
      : []
  return (
    <ImportarView
      data={{
        hasYear: years.ok ? currentYear(years.data.years) !== null : true,
        batch: batch?.ok ? batch.data.batch : null,
        batchRead: batch === null || batch.ok,
        ignored,
        seats: unit.ok ? unit.data.school.seats : null,
      }}
    />
  )
}
