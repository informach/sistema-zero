import { TabletsView } from '@/components/screens/tablets-screen'
import { requireEscolaSection } from '@/server/escola'
import { readDevices } from '@/server/school-reads'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Tablets da escola' }

/** G11 Tablets da escola (gestão e coordenação). */
export default async function TabletsPage() {
  const access = await requireEscolaSection('tablets')
  if (!access) return null
  const devices = await readDevices(access.link.institutionId)
  return (
    <TabletsView
      data={{ now: new Date().toISOString(), devices: devices.ok ? devices.data.devices : null }}
    />
  )
}
