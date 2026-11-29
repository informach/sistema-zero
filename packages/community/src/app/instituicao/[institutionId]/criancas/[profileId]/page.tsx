import { isUuid } from '@sistemazero/member-shell/lib/institution-space'
import { notFound } from 'next/navigation'
import { AreaReadProblem, problemOf } from '@/components/institution/area-read-problem'
import { ProfessionalChildrenView } from '@/components/institution/attended-page'
import { areaPageSpace } from '@/server/institution-area'
import { shell } from '@/server/shell'

export const dynamic = 'force-dynamic'

/**
 * A E4 com a ficha desta criança (lote 19, seção 3.5.2). Só do profissional: a coordenação (e a
 * visita) recebe 404 (o menu nunca leva aqui). Criança que a pessoa não atende = 404.
 */
export default async function InstitutionChildFilePage({
  params,
  searchParams,
}: {
  params: Promise<{ institutionId: string; profileId: string }>
  searchParams: Promise<{ recado?: string | string[] }>
}) {
  const { profileId } = await params
  if (!isUuid(profileId)) notFound()
  const space = await areaPageSpace(params)
  if (!space) return null
  if (space.role !== 'profissional') notFound()
  const read = await shell.institutionSpace.readChildren(space.id)
  if (read.kind !== 'ok' || read.value.role !== 'profissional')
    return <AreaReadProblem problem={problemOf(read)} />
  const { recado } = await searchParams
  return (
    <ProfessionalChildrenView
      space={space}
      attended={read.value.children}
      selectedId={profileId.toLowerCase()}
      notice={typeof recado === 'string' ? recado : undefined}
      notFoundWhenMissing
    />
  )
}
