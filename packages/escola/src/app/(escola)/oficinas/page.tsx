import { OficinasView } from '@/components/screens/oficinas-screen'
import { requireEscolaSection } from '@/server/escola'
import {
  readClasses,
  readDelegations,
  readPeople,
  readUnit,
  readWorkshopCourses,
  readWorkshopOfferings,
  readWorkshopSchedules,
} from '@/server/school-reads'
import { readWorkshopHelp } from '@/server/teaching-reads'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Oficinas' }

/**
 * Oficinas da escola (E-9): quem conduz (as delegações), o que a escola escolheu (as ofertas) e a
 * agenda de cada turma com a turma do live. A gestão e a coordenação organizam; o professor vê o
 * que a delegação dele permite (o serviço das escolas decide e devolve 403 no resto).
 */
export default async function OficinasPage() {
  const access = await requireEscolaSection('oficinas')
  if (!access) return null
  const id = access.link.institutionId
  const organizes = access.link.role !== 'professor'
  const unit = await readUnit(id)
  const [classes, people, delegations, offerings, courses, schedules, help] = await Promise.all([
    readClasses(id, unit.ok ? unit.data.school.activeYear?.id : undefined),
    organizes ? readPeople(id) : Promise.resolve(null),
    organizes ? readDelegations(id) : Promise.resolve(null),
    readWorkshopOfferings(id),
    readWorkshopCourses(id),
    readWorkshopSchedules(id),
    readWorkshopHelp(),
  ])
  return (
    <OficinasView
      data={{
        organizes,
        classes: classes.ok ? classes.data.classes.filter((c) => c.status === 'ativa') : null,
        people: people?.ok
          ? people.data.people.filter((p) => p.status === 'active' && p.userId !== null)
          : null,
        delegations: delegations?.ok ? delegations.data : null,
        offerings: offerings.ok ? offerings.data.offerings : null,
        courses: courses.ok ? courses.data.courses : null,
        schedules: schedules.ok ? schedules.data.schedules : null,
        help: help.ok ? help.data.conversations : null,
      }}
    />
  )
}
