import { SchoolHome } from '@/components/escola/school-home'
import {
  readSchoolActivities,
  readSchoolClassRooms,
  readSchoolNickname,
  readSchoolSession,
} from '@/server/school-tablet'

export const dynamic = 'force-dynamic'

/** Lote K (K2): o Início no tablet da escola, com o cartão "Da escola" no topo. */
export default async function SchoolHomePage() {
  const session = await readSchoolSession()
  const [activities, nickname, classRooms] = await Promise.all([
    readSchoolActivities(),
    session ? readSchoolNickname(session.sessionId) : Promise.resolve(null),
    // Multiplayer na escola: o cartão "Salas da turma" (só com o combinado da turma ligado).
    readSchoolClassRooms(),
  ])
  return (
    <SchoolHome nickname={nickname ?? 'você'} activities={activities} classRooms={classRooms} />
  )
}
