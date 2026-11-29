import { AREA_PREVIEW_ROWS, AREA_TEXTS, areaKindNoun } from '@sistemazero/core/institutions'
import { notFound } from 'next/navigation'
import { AreaReadProblem, problemOf } from '@/components/institution/area-read-problem'
import { AreaBody, AreaHead } from '@/components/institution/area-ui'
import { CoordinationVagas } from '@/components/institution/coordination-vagas'
import { areaPageSpace } from '@/server/institution-area'
import { shell } from '@/server/shell'

export const dynamic = 'force-dynamic'

/**
 * Vagas e famílias (E6; lote 19, seção 3.4.4). Quem entrou pelo código vem do Início da
 * coordenação (as 3 mais recentes, o total e o código, numa leitura só). A cortesia (lote 16) e o
 * mural da clínica (lote 17) só fora da visita: as rotas deles continuam exigindo a coordenação.
 */
export default async function InstitutionVagasPage({
  params,
}: {
  params: Promise<{ institutionId: string }>
}) {
  const space = await areaPageSpace(params)
  if (!space) return null
  if (space.role === 'profissional') notFound()
  const visit = space.role === null
  const [overview, courtesy, mural] = await Promise.all([
    shell.institutionSpace.readOverview(space.id),
    visit ? null : shell.institutionSpace.readCourtesy(space.id),
    visit || space.kind !== 'clinica' ? null : shell.institutionSpace.readMural(space.id),
  ])
  const head = (
    <AreaHead
      title={AREA_TEXTS.vagasPageTitle}
      lead={`Quem entrou pelo código ${areaKindNoun(space.kind, 'da')}, o plano de cortesia e o mural.`}
    />
  )
  if (overview.kind !== 'ok')
    return (
      <>
        {head}
        <AreaReadProblem problem={problemOf(overview)} />
      </>
    )
  return (
    <>
      {head}
      <AreaBody>
        <CoordinationVagas
          institution={{ id: space.id, name: space.name, kind: space.kind }}
          code={overview.value.code}
          visit={visit}
          joined={overview.value.children.slice(0, AREA_PREVIEW_ROWS)}
          joinedTotal={overview.value.counts.children}
          courtesy={
            courtesy === null ? null : courtesy.kind === 'ok' ? courtesy.value : 'unavailable'
          }
          mural={mural === null ? null : mural.kind === 'ok' ? mural.value : 'unavailable'}
        />
      </AreaBody>
    </>
  )
}
