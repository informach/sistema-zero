import { ContratoView } from '@/components/screens/contrato-screen'
import { requireEscolaSection } from '@/server/escola'
import { readCharges, readClasses, readContract, readUnit } from '@/server/school-reads'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Contrato e vagas' }

/** G5 Contrato e vagas: só a gestão (a coordenação não vê o contrato nem as cobranças). */
export default async function ContratoPage() {
  const access = await requireEscolaSection('contrato')
  if (!access) return null
  const id = access.link.institutionId
  const unit = await readUnit(id)
  const yearId = unit.ok ? unit.data.school.activeYear?.id : undefined
  const [contract, charges, classes] = await Promise.all([
    readContract(id),
    readCharges(id),
    readClasses(id, yearId),
  ])
  return (
    <ContratoView
      data={{
        now: new Date().toISOString(),
        yearLabel: unit.ok ? (unit.data.school.activeYear?.label ?? null) : null,
        contract: contract.ok ? contract.data.contract : null,
        contractRead: contract.ok,
        charges: charges.ok ? charges.data.charges : null,
        classes: classes.ok ? classes.data.classes : null,
      }}
    />
  )
}
