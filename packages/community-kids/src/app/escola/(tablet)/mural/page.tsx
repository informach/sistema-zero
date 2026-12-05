import { SchoolMuralView } from '@/components/escola/school-mural-view'
import { readSchoolDevice } from '@/server/school-tablet'

export const dynamic = 'force-dynamic'

/** Lote K (K5): o Mural da escola, contido pela coordenação desde 03/12 (estado em texto). */
export default async function SchoolMuralPage() {
  const device = await readSchoolDevice()
  return (
    <SchoolMuralView
      institutionName={device && device !== 'unavailable' ? device.institutionName : null}
    />
  )
}
