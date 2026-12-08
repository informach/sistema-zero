import { z } from 'zod'
import {
  isSectionCompletion,
  type SectionJavaScriptProjectCheck,
} from '../learning/section-progression'
import type { ActivityPublicationContent } from './content'

/**
 * Conferência automática de uma atividade (P1-11 F3): o critério `native_check` aponta, pelo
 * `ruleRef` `studio-objective:<id>`, para um objetivo do Estúdio guardado DENTRO da variante
 * publicada (o mesmo formato dos objetivos das aulas, conferido pelo mesmo avaliador). A regra é
 * imutável com a revisão: a tentativa fixa a revisão, e a evidência guarda revisão do projeto,
 * SHA-256 e a versão do avaliador. Só objetivos JavaScript: o avaliador das atividades ainda não
 * roda Python.
 */
export const STUDIO_OBJECTIVE_RULE_PREFIX = 'studio-objective:'
export const ACTIVITY_STUDIO_OBJECTIVES_MAX = 20
const OBJECTIVE_ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/

export function studioObjectiveRuleRef(objectiveId: string): string {
  if (!OBJECTIVE_ID.test(objectiveId)) throw new RangeError('Objetivo do Estúdio inválido.')
  return `${STUDIO_OBJECTIVE_RULE_PREFIX}${objectiveId}`
}

/** O id do objetivo, ou `null` quando o `ruleRef` não segue a convenção. */
export function parseStudioObjectiveRuleRef(ruleRef: string | null | undefined): string | null {
  if (typeof ruleRef !== 'string' || !ruleRef.startsWith(STUDIO_OBJECTIVE_RULE_PREFIX)) return null
  const id = ruleRef.slice(STUDIO_OBJECTIVE_RULE_PREFIX.length)
  return OBJECTIVE_ID.test(id) ? id : null
}

const isObjectiveList = (value: unknown): value is SectionJavaScriptProjectCheck[] =>
  Array.isArray(value) &&
  value.every(
    (item) =>
      typeof item === 'object' &&
      item !== null &&
      !Array.isArray(item) &&
      typeof (item as { id?: unknown }).id === 'string' &&
      OBJECTIVE_ID.test((item as { id: string }).id) &&
      (item as { programmingLanguage?: unknown }).programmingLanguage === undefined,
  ) &&
  // A mesma régua dos objetivos das aulas: forma de cada regra, ids únicos e o teto de execução.
  isSectionCompletion({ version: 1, blockIds: [], projectChecks: value })

/** Lista de objetivos de uma variante (validada pela régua das aulas). */
export const ActivityStudioObjectivesSchema = z
  .array(z.unknown())
  .max(ACTIVITY_STUDIO_OBJECTIVES_MAX)
  .refine(isObjectiveList, {
    message: 'Objetivos do Estúdio inválidos: confira cada regra e não repita identificações.',
  })
  .transform((value) => value as readonly SectionJavaScriptProjectCheck[])

export type ActivityStudioObjectiveCheck = Readonly<{
  id: string
  rule: SectionJavaScriptProjectCheck['rule']
}>

/**
 * Régua pura do servidor: a regra executável do critério na variante fixada. `null` quando o
 * critério não existe, não é `native_check`, o `ruleRef` pedido não é o publicado, não segue a
 * convenção ou a variante não tem o objetivo. O objetivo resolvido é sempre obrigatório (o
 * critério decide; `optional` do formato das aulas não vale aqui).
 */
export function resolveActivityStudioObjective(
  content: ActivityPublicationContent,
  input: Readonly<{ variantId: string; criterionId: string; ruleRef: string }>,
): readonly ActivityStudioObjectiveCheck[] | null {
  const criterion = content.criteria.find((item) => item.id === input.criterionId)
  if (criterion?.verification !== 'native_check' || criterion.ruleRef !== input.ruleRef) return null
  const objectiveId = parseStudioObjectiveRuleRef(criterion.ruleRef)
  const variant = content.variants.find((item) => item.id === input.variantId)
  const objective = variant?.studioObjectives?.find((item) => item.id === objectiveId)
  if (!objectiveId || !objective) return null
  return Object.freeze([Object.freeze({ id: objective.id, rule: objective.rule })])
}

type DraftLike = Readonly<{
  criteria: readonly Readonly<{
    id: string
    verification: string | null
    ruleRef: string | null
  }>[]
  variants: readonly Readonly<{
    baseline: Readonly<{ tool: string }> | null
    studioObjectives?: readonly Readonly<{ id: string }>[] | undefined
    steps: readonly Readonly<{
      id: string
      criterionIds: readonly string[]
      workspace:
        | Readonly<{ kind: 'project'; tool: string }>
        | Readonly<{ kind: 'playtest'; projectStepId: string }>
        | Readonly<{ kind: 'reflection' }>
        | Readonly<{ kind: 'interactive' }>
        | null
    }>[]
  }>[]
}>

/**
 * Validação editorial da associação critério → objetivo (prévia): todo `native_check` usa a
 * convenção, só em projeto do Estúdio, e toda variante que o confere tem o objetivo. Devolve as
 * faltas com caminho; vazio = associação coerente.
 */
export function studioObjectiveAssociationIssues(
  draft: DraftLike,
): readonly Readonly<{ path: (string | number)[]; message: string }>[] {
  const issues: { path: (string | number)[]; message: string }[] = []
  const native = new Map<string, string | null>()
  for (const [index, criterion] of draft.criteria.entries()) {
    if (criterion.verification !== 'native_check') continue
    const objectiveId = parseStudioObjectiveRuleRef(criterion.ruleRef)
    native.set(criterion.id, objectiveId)
    if (!objectiveId)
      issues.push({
        path: ['criteria', index, 'ruleRef'],
        message: `A conferência automática precisa apontar para um objetivo do Estúdio (${STUDIO_OBJECTIVE_RULE_PREFIX}<id>).`,
      })
  }
  for (const [variantIndex, variant] of draft.variants.entries()) {
    const objectives = new Set((variant.studioObjectives ?? []).map((item) => item.id))
    const missing = new Set<string>()
    const tools = new Map<string, string>()
    for (const step of variant.steps)
      if (step.workspace?.kind === 'project') tools.set(step.id, step.workspace.tool)
    for (const [stepIndex, step] of variant.steps.entries()) {
      const workspace = step.workspace
      const projectStepId =
        workspace?.kind === 'project'
          ? step.id
          : workspace?.kind === 'playtest'
            ? workspace.projectStepId
            : null
      for (const criterionId of step.criterionIds) {
        if (!native.has(criterionId)) continue
        if (projectStepId === null) {
          issues.push({
            path: ['variants', variantIndex, 'steps', stepIndex, 'criterionIds'],
            message: 'A conferência automática precisa estar ligada ao projeto que será conferido.',
          })
          continue
        }
        const objectiveId = native.get(criterionId)
        if (tools.get(projectStepId) !== 'studio')
          issues.push({
            path: ['variants', variantIndex, 'steps', stepIndex, 'criterionIds'],
            message: 'A conferência automática só existe para projetos do Estúdio.',
          })
        else if (objectiveId && !objectives.has(objectiveId) && !missing.has(objectiveId)) {
          missing.add(objectiveId)
          issues.push({
            path: ['variants', variantIndex, 'studioObjectives'],
            message: `Esta variante não tem o objetivo do Estúdio "${objectiveId}".`,
          })
        }
      }
    }
  }
  return issues
}
