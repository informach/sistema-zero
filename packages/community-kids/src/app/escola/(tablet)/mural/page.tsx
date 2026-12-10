import { SchoolMuralView } from '@/components/escola/school-mural-view'
import { readSchoolDevice } from '@/server/school-tablet'

export const dynamic = 'force-dynamic'

/**
 * K5, o Mural da escola. C4: os jogos aprovados pela professora vêm do serviço das escolas pelo BFF
 * do tablet (`/api/escola/mural*`); a página lê o nome da escola do tablet para o título.
 */
export default async function SchoolMuralPage() {
  const device = await readSchoolDevice()
  return (
    <SchoolMuralView
      institutionName={device && device !== 'unavailable' ? device.institutionName : null}
    />
  )
}
