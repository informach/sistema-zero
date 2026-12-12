import {
  isExecutionRule,
  ProjectStructureAnalysisLimitError,
  ProjectSymbolResolutionError,
  projectEntryReport,
  type SectionJavaScriptProjectCheck,
} from '@sistemazero/core/learning'
import { evaluateStudioSectionObjectives } from '@sistemazero/studio/server-project-checks'
import {
  type ExecutedProjects,
  executionChecksOf,
  OBJECTIVE_PROJECT_ROLES,
  type ObjectivesTestReport,
  type ObjectiveTestRow,
  type ObjectiveVerdict,
  resolveSectionObjectiveProjects,
  type SectionObjectiveProjects,
  sectionObjectiveReferenceProjects,
} from './objective-projects'

export { evaluateStudioSectionObjectives } from '@sistemazero/studio/server-project-checks'
export * from './objective-projects'

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const nameOf = (check: SectionJavaScriptProjectCheck, index: number) =>
  check.label.trim() || `Objetivo ${index + 1}`

export function testSectionObjectives(
  checks: readonly SectionJavaScriptProjectCheck[],
  workspace: unknown,
  executed: ExecutedProjects = {},
  sectionId?: string,
): ObjectivesTestReport {
  return testResolvedSectionObjectives(
    checks,
    resolveSectionObjectiveProjects(workspace, sectionId),
    executed,
  )
}

export function testResolvedSectionObjectives(
  checks: readonly SectionJavaScriptProjectCheck[],
  projects: SectionObjectiveProjects,
  executed: ExecutedProjects = {},
): ObjectivesTestReport {
  const { initial, solution, checkpoint } = projects
  const syncing = (project: unknown) => record(project) && project.bridgeCodeAhead === true
  let analysisLimited = false
  let symbolsUnresolved = false
  const referenceProjects = sectionObjectiveReferenceProjects(projects)
  // No código só conta o que mudou em relação ao projeto inicial (o mesmo critério do servidor).
  const passedBy = (project: unknown): Map<string, boolean> | null | 'inconclusive' => {
    if (project === undefined || project === null) return null
    if (syncing(project)) return 'inconclusive'
    try {
      return new Map(
        evaluateStudioSectionObjectives(
          checks.filter(
            (check) =>
              !isExecutionRule(check.rule) &&
              (!syncing(initial) || check.rule.type === 'usesBlock'),
          ),
          project,
          initial ?? undefined,
          undefined,
          referenceProjects,
        ).results.map((r) => [r.checkId, r.passed]),
      )
    } catch (error) {
      if (error instanceof ProjectStructureAnalysisLimitError) {
        analysisLimited = true
        return 'inconclusive'
      }
      if (error instanceof ProjectSymbolResolutionError) {
        symbolsUnresolved = true
        return 'inconclusive'
      }
      throw error
    }
  }
  const byInitial = passedBy(initial)
  const bySolution = passedBy(solution)
  const byCheckpoint = passedBy(checkpoint)
  const verdict = (
    check: SectionJavaScriptProjectCheck,
    structural: Map<string, boolean> | null | 'inconclusive',
    run: ExecutedProjects['initial'],
  ): ObjectiveVerdict => {
    if (!structural) return null
    if (structural === 'inconclusive') return 'inconclusive'
    if (syncing(initial) && check.rule.type !== 'usesBlock') return 'inconclusive'
    if (!isExecutionRule(check.rule)) return structural.get(check.id) ?? 'inconclusive'
    if (run === undefined || run === 'pending') return 'pending'
    if (run === 'error' || 'rejected' in run) return 'error'
    return run.results.find((r) => r.id === check.id)?.passed ?? 'inconclusive'
  }
  const rows = checks.map((check, index): ObjectiveTestRow => {
    const solutionRun =
      typeof executed.solution === 'object' && 'results' in executed.solution
        ? executed.solution
        : undefined
    const detail = solutionRun?.results.find((r) => r.id === check.id)?.detail
    const screenshot = solutionRun?.screenshots?.[check.id]
    return {
      id: check.id,
      label: nameOf(check, index),
      optional: check.optional === true,
      initial: verdict(check, byInitial, executed.initial),
      checkpoint: projects.problems.length
        ? 'error'
        : verdict(check, byCheckpoint, executed.checkpoint),
      solution: projects.problems.length ? 'error' : verdict(check, bySolution, executed.solution),
      ...(detail ? { solutionDetail: detail } : {}),
      ...(screenshot ? { screenshot } : {}),
    }
  })
  const problems: string[] = [...projects.problems]
  const notes: string[] = []
  for (const row of rows) {
    if (!row.optional && row.solution === false)
      problems.push(
        `O gabarito não cumpre "${row.label}". Ajuste o gabarito ou o objetivo antes de publicar.`,
      )
    if (row.optional && row.solution === false)
      notes.push(`O gabarito não cumpre o desafio extra "${row.label}".`)
  }
  for (const [which, label] of [
    ['initial', 'No projeto inicial'],
    ['checkpoint', 'No exemplo de entrada desta parte'],
    ['solution', 'No gabarito'],
  ] as const) {
    const run = executed[which]
    if (typeof run === 'object' && 'rejected' in run) problems.push(`${label}: ${run.rejected}`)
  }
  const unavailable = (run: ExecutedProjects['initial']) => run === 'error'
  if (analysisLimited)
    notes.push(
      'Não consegui conferir todo o código dentro dos limites do teste. A análise ficou inconclusiva; peça ajuda à equipe.',
    )
  if (symbolsUnresolved)
    notes.push(
      'Não consegui relacionar com segurança os nomes privados do projeto aos exemplos desta parte. A análise ficou inconclusiva; confira se os snapshots estão atualizados.',
    )
  if (OBJECTIVE_PROJECT_ROLES.some((role) => unavailable(executed[role])))
    notes.push(
      'Não consegui rodar o jogo agora para conferir os objetivos que o testam. Tente de novo.',
    )
  if (checks.length > 0 && rows.every((row) => row.optional))
    notes.push(
      'Todos os objetivos são desafios extras: a parte não exige nada do projeto para seguir.',
    )
  if (!projects.problems.length && bySolution === null && checks.length > 0)
    (executionChecksOf(checks.filter((check) => !check.optional)).length ? problems : notes).push(
      executionChecksOf(checks.filter((check) => !check.optional)).length
        ? 'Sem gabarito: objetivos obrigatórios que rodam o jogo precisam do gabarito desta parte para publicar. Prepare uma solução possível nesta parte.'
        : 'Sem gabarito desta parte: prepare uma solução possível para conferir se os objetivos podem ser cumpridos.',
    )
  if (syncing(solution))
    problems.push(
      'A solução desta parte ainda está sincronizando código e blocos. Guarde um snapshot atualizado antes de publicar.',
    )
  if (syncing(initial) || syncing(checkpoint))
    notes.push(
      'Um projeto de entrada ainda está sincronizando código e blocos. Aguarde a sincronização antes de conferir seus objetivos.',
    )
  if (
    syncing(initial) &&
    solution !== undefined &&
    checks.some(
      (check) => !check.optional && !isExecutionRule(check.rule) && check.rule.type !== 'usesBlock',
    )
  )
    problems.push(
      'O projeto inicial ainda está sincronizando. Aguarde antes de comparar as ideias da solução com a base da aula.',
    )
  const entry = (which: 'initial' | 'checkpoint') =>
    projectEntryReport(
      rows.map((row) => ({
        id: row.id,
        optional: row.optional,
        verdict: row[which],
      })),
    )
  const initialEntry = entry('initial')
  const checkpointEntry = checkpoint === undefined ? null : entry('checkpoint')
  for (const [label, report] of [
    ['O projeto inicial', initialEntry],
    ['O exemplo de entrada desta parte', checkpointEntry],
  ] as const)
    if (report?.kind === 'already-satisfied')
      notes.push(
        `${label} já cumpre todos os objetivos obrigatórios do projeto. Confira se isso combina com a proposta da parte. Este aviso não avalia vídeo, quiz e envio do projeto nem conclui a parte.`,
      )
  if (rows.some((row) => OBJECTIVE_PROJECT_ROLES.some((role) => row[role] === 'inconclusive')))
    notes.push(
      'Há resultados inconclusivos. Eles não significam objetivo cumprido ou não cumprido.',
    )
  return { rows, problems, notes, initialEntry, checkpointEntry }
}
