import { AREA_TEXTS } from '@sistemazero/core/institutions'
import { notFound } from 'next/navigation'
import { AreaReadProblem, problemOf } from '@/components/institution/area-read-problem'
import { AreaBody, AreaHead } from '@/components/institution/area-ui'
import { PlansList, type PlansTab } from '@/components/institution/plans-list'
import { areaPageSpace } from '@/server/institution-area'
import { shell } from '@/server/shell'

export const dynamic = 'force-dynamic'

/** Planos combinados do profissional (lote 19, seção 3.5.4): "Em andamento" e "Encerrados". */
export default async function InstitutionPlansPage({
  params,
  searchParams,
}: {
  params: Promise<{ institutionId: string }>
  searchParams: Promise<{ aba?: string | string[] }>
}) {
  const space = await areaPageSpace(params)
  if (!space) return null
  if (space.role !== 'profissional') notFound()
  const { aba } = await searchParams
  const tab: PlansTab = aba === 'encerrados' ? 'encerrados' : 'andamento'
  const read = await shell.institutionSpace.readPlans(
    space.id,
    tab === 'encerrados' ? 'encerradas' : 'abertas',
  )
  return (
    <>
      <AreaHead title={AREA_TEXTS.plansTitle} lead={AREA_TEXTS.plansText} />
      {read.kind === 'ok' ? (
        <AreaBody>
          <PlansList institutionId={space.id} tab={tab} items={read.value.items} />
        </AreaBody>
      ) : (
        <AreaReadProblem problem={problemOf(read)} />
      )}
    </>
  )
}
