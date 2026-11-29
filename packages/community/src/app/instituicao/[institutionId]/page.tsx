import { AreaReadProblem, problemOf } from '@/components/institution/area-read-problem'
import { CoordinationHome } from '@/components/institution/coordination-home'
import { ProfessionalHome } from '@/components/institution/professional-home'
import { getEnv } from '@/lib/env'
import { familyLink } from '@/lib/institution-area'
import { areaPageSpace } from '@/server/institution-area'
import { shell } from '@/server/shell'

export const dynamic = 'force-dynamic'

/**
 * O Início da área (lote 19, seções 3.4.1 e 3.5.1): a E2 para a coordenação (e a visita da
 * equipe), o que pede ação para o profissional.
 */
export default async function InstitutionHomePage({
  params,
}: {
  params: Promise<{ institutionId: string }>
}) {
  const space = await areaPageSpace(params)
  if (!space) return null
  const now = new Date()
  if (space.role === 'profissional') {
    const read = await shell.institutionSpace.readChildren(space.id)
    if (read.kind !== 'ok' || read.value.role !== 'profissional')
      return <AreaReadProblem problem={problemOf(read)} />
    return <ProfessionalHome space={space} attended={read.value.children} now={now} />
  }
  const [overview, offers] = await Promise.all([
    shell.institutionSpace.readOverview(space.id),
    shell.institutionEnrollments.readCodePlanOffers().catch(() => null),
  ])
  if (overview.kind !== 'ok') return <AreaReadProblem problem={problemOf(overview)} />
  return (
    <CoordinationHome
      space={space}
      overview={overview.value}
      monthlyPriceCents={offers?.monthly.priceCents ?? null}
      familyUrl={familyLink(getEnv().FUNNEL_URL, overview.value.code)}
      now={now}
    />
  )
}
