import { EquipeView } from '@/components/screens/equipe-screen'
import { requireEscolaSection } from '@/server/escola'
import { readClasses, readPeople, readUnit } from '@/server/school-reads'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Equipe' }

/** G6 Equipe: só a gestão convida, reenvia e tira pessoas (o serviço confere de novo). */
export default async function EquipePage() {
  const access = await requireEscolaSection('equipe')
  if (!access) return null
  const id = access.link.institutionId
  const unit = await readUnit(id)
  const [people, classes] = await Promise.all([
    readPeople(id),
    readClasses(id, unit.ok ? unit.data.school.activeYear?.id : undefined),
  ])
  return (
    <EquipeView
      data={{
        userId: access.user.id,
        people: people.ok ? people.data.people : null,
        classes: classes.ok ? classes.data.classes : null,
        teachers: unit.ok ? unit.data.school.teachers : null,
      }}
    />
  )
}
