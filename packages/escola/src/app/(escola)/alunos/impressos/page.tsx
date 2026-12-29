import { ImpressosView } from '@/components/screens/impressos-screen'
import { requireEscolaSection } from '@/server/escola'
import { familiaUrl } from '@/server/print'
import { ticketAddress } from '@/server/print-pdf'
import { currentYear, readClasses, readUnit, readYears } from '@/server/school-reads'
import { isUuid } from '@/server/space-bff'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Bilhetes e crachás' }

/** G10 Bilhetes e crachás (gestão e coordenação): `?turma=` e, para reimprimir, `?alunos=`. */
export default async function ImpressosPage({
  searchParams,
}: {
  searchParams: Promise<{ turma?: string | string[]; alunos?: string | string[] }>
}) {
  const access = await requireEscolaSection('alunos')
  if (!access) return null
  const id = access.link.institutionId
  const params = await searchParams
  const classId =
    typeof params.turma === 'string' && isUuid(params.turma) ? params.turma.toLowerCase() : null
  const enrollmentIds =
    typeof params.alunos === 'string'
      ? [
          ...new Set(
            params.alunos
              .split(',')
              .filter(isUuid)
              .map((v) => v.toLowerCase()),
          ),
        ].slice(0, 40)
      : []
  const [years, unit] = await Promise.all([readYears(id), readUnit(id)])
  const year = years.ok ? currentYear(years.data.years) : null
  const classes = year ? await readClasses(id, year.id) : null
  return (
    <ImpressosView
      data={{
        schoolName: unit.ok ? unit.data.school.institution.name : 'a escola',
        classes: !years.ok ? null : year ? (classes?.ok ? classes.data.classes : null) : [],
        classId,
        enrollmentIds,
        // A prévia segue o PDF: sem a FAMILIA_URL (até o lote F), o bilhete sai sem QR.
        ticketAddress: ticketAddress(familiaUrl())?.shown ?? null,
      }}
    />
  )
}
