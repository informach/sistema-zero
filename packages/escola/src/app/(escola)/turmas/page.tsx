import { EscolaPlaceholder } from '@/components/escola-placeholder'
import { TurmasView } from '@/components/screens/turmas-screen'
import { teacherOptions } from '@/lib/school-classes'
import { requireEscolaSection } from '@/server/escola'
import { currentYear, readClasses, readPeople, readYears } from '@/server/school-reads'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Turmas' }

/**
 * G7 Turmas para a gestão e a coordenação. O professor vê "Minhas turmas" (P1), que chega na A3.
 */
export default async function TurmasPage() {
  const access = await requireEscolaSection('turmas')
  if (!access) return null
  if (access.link.role === 'professor')
    return <EscolaPlaceholder section="turmas" staffRole={access.link.role} />
  const id = access.link.institutionId
  const [years, people] = await Promise.all([readYears(id), readPeople(id)])
  const year = years.ok ? currentYear(years.data.years) : null
  const classes = year ? await readClasses(id, year.id) : null
  return (
    <TurmasView
      data={{
        now: new Date().toISOString(),
        year,
        yearsRead: years.ok,
        classes: classes?.ok ? classes.data.classes : year ? null : [],
        teachers: people.ok ? teacherOptions(people.data.people) : null,
      }}
    />
  )
}
