import { ActivitiesView } from '@/components/escola/activities-view'
import { readSchoolActivities, readSchoolDevice } from '@/server/school-tablet'

export const dynamic = 'force-dynamic'

/**
 * Lote K (K7): Atividades no tablet da escola. Só o "Da escola": as bibliotecas e o "Continuar" são
 * os da família, que a sessão do crachá não lê (ficam no Kids de casa, em `/atividades`).
 */
export default async function SchoolActivitiesPage() {
  const [activities, device] = await Promise.all([readSchoolActivities(), readSchoolDevice()])
  return (
    <ActivitiesView
      sections={{
        school: activities ?? [],
        schoolFailed: activities === null,
        home: null,
        libraries: null,
        continuing: null,
      }}
      tab="para-fazer"
      basePath="/escola/atividades"
      schoolHref={(id) => `/escola/atividades/${id}`}
      institutionName={device && device !== 'unavailable' ? device.institutionName : null}
      atHome={false}
    />
  )
}
