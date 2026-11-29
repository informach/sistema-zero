import { AREA_TEXTS, institutionPhrase } from '@sistemazero/core/institutions'
import { AreaReadProblem, problemOf } from '@/components/institution/area-read-problem'
import { AreaBody, AreaHead } from '@/components/institution/area-ui'
import { ProfessionalChildrenView } from '@/components/institution/attended-page'
import { CoordinationChildren } from '@/components/institution/coordination-children'
import { areaPageSpace } from '@/server/institution-area'
import { shell } from '@/server/shell'

export const dynamic = 'force-dynamic'

/**
 * Crianças (lote 19): a lista da coordenação (3.4.2; só leitura na visita) ou a E4 do profissional
 * com a ficha da primeira criança com plano (3.5.2).
 */
export default async function InstitutionChildrenPage({
  params,
  searchParams,
}: {
  params: Promise<{ institutionId: string }>
  searchParams: Promise<{ recado?: string | string[] }>
}) {
  const space = await areaPageSpace(params)
  if (!space) return null
  const read = await shell.institutionSpace.readChildren(space.id)
  if (read.kind !== 'ok') return <AreaReadProblem problem={problemOf(read)} />
  const view = read.value
  if (space.role === 'profissional') {
    if (view.role !== 'profissional') return <AreaReadProblem problem={{ kind: 'unavailable' }} />
    const first = view.children.find((child) => child.plan !== null) ?? view.children[0] ?? null
    const { recado } = await searchParams
    return (
      <ProfessionalChildrenView
        space={space}
        attended={view.children}
        selectedId={first?.profileId ?? null}
        notice={typeof recado === 'string' ? recado : undefined}
      />
    )
  }
  if (view.role !== 'coordenacao') return <AreaReadProblem problem={{ kind: 'unavailable' }} />
  return (
    <>
      <AreaHead
        title={AREA_TEXTS.childrenTitle}
        lead={`As crianças que entraram pelo código ${institutionPhrase(space.name, 'de')}, com quem atende cada uma.`}
      />
      <AreaBody>
        <CoordinationChildren
          institution={{ id: space.id, name: space.name }}
          rows={view.children}
          professionals={view.professionals}
          canEdit={space.role === 'coordenacao' && !view.visit}
          nowIso={new Date().toISOString()}
        />
        <p className="m-0 text-muted-foreground">{AREA_TEXTS.childrenFootnote}</p>
      </AreaBody>
    </>
  )
}
