import type { AttemptPolicyStep, AttemptProjectSource } from '@sistemazero/core/activity-attempts'
import { toLearnerActivityContent } from '@sistemazero/core/activity-library'
import { ActivityAccessDeniedError } from '../activity-library/errors'
import { attemptErrors } from './attempt'

/** O que estas regras leem de um material fixado na revisão. */
export type PinnedMaterial = Readonly<{
  materialId: string
  sha256: string
  audience: string
  mime: string
  bytes: number
  title: string
}>

/** A revisão salva mais recente de uma etapa, como o dono do projeto a guardou. */
export type LatestProjectRevision = Readonly<{
  storageKey: string
  sha256: string
  revision: number
}>

/** A revisão mais recente de uma etapa entre as salvas pelo dono do projeto. */
export function latestRevisionOf<T extends Readonly<{ stepId: string; revision: number }>>(
  revisions: readonly T[],
  stepId: string,
): T | null {
  let latest: T | null = null
  for (const item of revisions)
    if (item.stepId === stepId && (!latest || item.revision > latest.revision)) latest = item
  return latest
}

/**
 * Onde o BFF busca o projeto de uma etapa: a revisão salva mais recente ou, sem nenhuma, o começo
 * (o material da criança fixado na revisão, ou a etapa anterior). O material só sai se for da
 * audiência `learner` (nunca a solução). Regra única da tentativa da criança e da demonstração do
 * responsável.
 */
export function resolveProjectSource(
  input: Readonly<{
    steps: readonly AttemptPolicyStep[]
    materials: readonly PinnedMaterial[]
    latest: (stepId: string) => LatestProjectRevision | null
    stepId: string
  }>,
  depth = 0,
): AttemptProjectSource {
  if (depth > 64) throw attemptErrors.stepInvalid()
  const step = projectStepOf(input.steps, input.stepId)
  const latest = input.latest(input.stepId)
  if (latest)
    return {
      kind: 'saved',
      storageKey: latest.storageKey,
      sha256: latest.sha256,
      revision: latest.revision,
    }
  if (!step.start) throw attemptErrors.stepInvalid()
  if (step.start.kind === 'previous_step')
    return resolveProjectSource({ ...input, stepId: step.start.stepId }, depth + 1)
  const start = step.start
  const material = input.materials.find(
    (item) =>
      item.materialId === start.materialId &&
      item.sha256 === start.sha256 &&
      item.audience === 'learner',
  )
  if (!material) throw new ActivityAccessDeniedError()
  return { kind: 'material', materialId: material.materialId, sha256: material.sha256, revision: 0 }
}

/** A etapa de projeto pedida; qualquer outra (jogar, contar, inexistente) é etapa inválida. */
export function projectStepOf(steps: readonly AttemptPolicyStep[], stepId: string) {
  const step = steps.find((item) => item.stepId === stepId)
  if (step?.workspace !== 'project') throw attemptErrors.stepInvalid()
  return step
}

/**
 * Material da criança citado pela variante (documento de uma etapa ou recurso), com o tipo. Fora
 * da audiência `learner` ou não citado pela variante: não encontrado.
 */
export function citedLearnerMaterial(
  input: Readonly<{
    content: unknown
    variantId: string
    materials: readonly PinnedMaterial[]
    materialId: string
  }>,
) {
  const content = toLearnerActivityContent(input.content, input.variantId)
  const cited = new Set(
    content?.steps.flatMap((step) => [
      ...(step.learnerDocument ? [step.learnerDocument.materialId] : []),
      ...step.assets.map((asset) => asset.materialId),
    ]) ?? [],
  )
  const material = input.materials.find(
    (item) => item.materialId === input.materialId && item.audience === 'learner',
  )
  if (!material || !cited.has(input.materialId)) throw attemptErrors.notFound()
  return {
    materialId: material.materialId,
    sha256: material.sha256,
    mime: material.mime,
    bytes: material.bytes,
    title: material.title,
  }
}
