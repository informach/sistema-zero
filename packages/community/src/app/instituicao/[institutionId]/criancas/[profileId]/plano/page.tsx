import { CREATOR_POST_LABELS } from '@sistemazero/member-shell/lib/creator-journey-presentation'
import { isUuid } from '@sistemazero/member-shell/lib/institution-space'
import { notFound } from 'next/navigation'
import { AreaReadProblem, problemOf } from '@/components/institution/area-read-problem'
import { PlanEditor } from '@/components/institution/plan-editor'
import { areaPageSpace } from '@/server/institution-area'
import { shell } from '@/server/shell'

export const dynamic = 'force-dynamic'

/**
 * Combinar, continuar o rascunho ou rever o plano (E3; lote 19, seção 3.5.3). Só do profissional, e
 * só de uma criança que a pessoa atende (senão 404). O cabeçalho e o plano aberto vêm da ficha; os
 * conjuntos usáveis, das opções do lote 18. O `requestId` nasce aqui, na abertura da página.
 */
export default async function InstitutionPlanPage({
  params,
}: {
  params: Promise<{ institutionId: string; profileId: string }>
}) {
  const { profileId } = await params
  if (!isUuid(profileId)) notFound()
  const space = await areaPageSpace(params)
  if (!space) return null
  if (space.role !== 'profissional') notFound()
  const [file, options] = await Promise.all([
    shell.institutionSpace.readChildFile(space.id, profileId),
    shell.institutionSpace.readPlanOptions(space.id),
  ])
  if (file.kind === 'not-found') notFound()
  if (file.kind !== 'ok') return <AreaReadProblem problem={problemOf(file)} />
  if (options.kind !== 'ok') return <AreaReadProblem problem={problemOf(options)} />
  const view = file.value
  const level = view.child.level
  return (
    <PlanEditor
      institution={view.institution}
      child={{
        ...view.child,
        levelLabel: level === null ? null : (CREATOR_POST_LABELS[level] ?? null),
      }}
      assignment={view.plan?.assignment ?? null}
      lessonSets={options.value.lessonSets}
      requestId={crypto.randomUUID()}
      nowIso={new Date().toISOString()}
    />
  )
}
