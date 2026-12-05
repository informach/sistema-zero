import { SchoolHome } from '@/components/escola/school-home'
import { readSchoolActivities, readSchoolNickname, readSchoolSession } from '@/server/school-tablet'

export const dynamic = 'force-dynamic'

/** Lote K (K2): o Início no tablet da escola, com o cartão "Da escola" no topo. */
export default async function SchoolHomePage() {
  const session = await readSchoolSession()
  const [activities, nickname] = await Promise.all([
    readSchoolActivities(),
    session ? readSchoolNickname(session.sessionId) : Promise.resolve(null),
  ])
  return <SchoolHome nickname={nickname ?? 'você'} activities={activities} />
}
