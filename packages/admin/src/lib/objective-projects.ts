import {
  isExecutionRule,
  type ProjectEntryReport,
  type ProjectObjectiveVerdict,
  readStudioProjectExamples,
  resolveStudioSectionExamples,
  type SectionJavaScriptProjectCheck,
  studioProjectExampleEnvironmentIssues,
} from '@sistemazero/core/learning'

/** Diagnostics of project objectives only. This never completes a student's part. */
export type ObjectiveVerdict = ProjectObjectiveVerdict

export interface ObjectiveTestRow {
  id: string
  label: string
  optional: boolean
  /** O projeto inicial já cumpre? `null` = sem projeto inicial; `pending` = o executor ainda roda. */
  initial: ObjectiveVerdict
  /** Optional authoring checkpoint; never replaces the initial code-idea baseline. */
  checkpoint: ObjectiveVerdict
  /** O gabarito cumpre? `null` = sem gabarito. */
  solution: ObjectiveVerdict
  /** O que o executor viu no gabarito (só objetivos que rodam o jogo). */
  solutionDetail?: string
  /** A tela do gabarito no fim do teste (JPEG em base64). */
  screenshot?: string
}

export interface ObjectivesTestReport {
  rows: ObjectiveTestRow[]
  /** Problemas que a publicação recusa ou que deixam a parte sem sentido. */
  problems: string[]
  /** Avisos que não impedem publicar. */
  notes: string[]
  initialEntry: ProjectEntryReport
  checkpointEntry: ProjectEntryReport | null
}

/** A resposta do executor para um projeto (o `POST /api/members/project-checks/test`). */
export interface ExecutionTestOutcome {
  results: { id: string; passed: boolean; detail?: string }[]
  screenshots?: Record<string, string>
}

/** O executor RECUSOU o projeto (modelo não escolhido, grande demais…): o motivo é da autoria. */
export interface ExecutionTestRejected {
  rejected: string
}

export interface ExecutedProjects {
  initial?: ExecutionTestOutcome | ExecutionTestRejected | 'pending' | 'error'
  checkpoint?: ExecutionTestOutcome | ExecutionTestRejected | 'pending' | 'error'
  solution?: ExecutionTestOutcome | ExecutionTestRejected | 'pending' | 'error'
}

export const OBJECTIVE_PROJECT_ROLES = ['initial', 'checkpoint', 'solution'] as const
export type ObjectiveProjectRole = (typeof OBJECTIVE_PROJECT_ROLES)[number]
export interface SectionObjectiveProjects {
  initial: unknown
  checkpoint?: unknown
  solution?: unknown
  problems: string[]
}

/** Private snapshots already selected for this exact authoring part, never a global solution. */
export function sectionObjectiveReferenceProjects(
  projects: SectionObjectiveProjects,
): readonly unknown[] {
  return [projects.checkpoint, projects.solution].filter(
    (project) => project !== undefined && project !== null,
  )
}

/** Resolve once per workspace/part change, rather than recopying a large registry per result. */
export function resolveSectionObjectiveProjects(
  workspace: unknown,
  sectionId?: string,
): SectionObjectiveProjects {
  const content = record(workspace) ? workspace : {}
  const projects: SectionObjectiveProjects = { initial: content.initialProject, problems: [] }
  if (Object.hasOwn(content, 'solutionProject')) {
    projects.problems.push('Converta o gabarito global para exemplos por parte antes de testar.')
    return projects
  }
  const read = readStudioProjectExamples(content.projectExamples)
  if (read.kind === 'absent') return projects
  if (read.kind === 'invalid') {
    projects.problems = read.issues.map((issue) => issue.message)
    return projects
  }
  if (!sectionId) {
    projects.problems.push('Escolha a parte para conferir seus exemplos.')
    return projects
  }
  const environmentIssues = studioProjectExampleEnvironmentIssues(read.value, projects.initial)
  if (environmentIssues.length) {
    projects.problems = environmentIssues.map((issue) => issue.message)
    return projects
  }
  const resolved = resolveStudioSectionExamples(read.value, sectionId)
  if (resolved.kind === 'invalid') projects.problems = resolved.issues.map((issue) => issue.message)
  if (resolved.kind === 'resolved') {
    projects.solution = resolved.solution
    projects.checkpoint = resolved.entry
  }
  return projects
}

/** Erro de `runExecutionTest` quando o servidor diz POR QUE o projeto não pode ser testado. */
export class ExecutionTestRejectedError extends Error {}

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export function executionChecksOf(checks: readonly SectionJavaScriptProjectCheck[]) {
  return checks.filter((check) => isExecutionRule(check.rule))
}

/** Roda no executor os objetivos que testam o jogo, contra um projeto. */
export async function runExecutionTest(
  project: unknown,
  checks: readonly SectionJavaScriptProjectCheck[],
  fetchImpl: typeof fetch = fetch,
  /** O projeto inicial do bloco: o servidor confere que o gabarito é do mesmo tipo e modelo. */
  initialProject?: unknown,
  signal?: AbortSignal,
  referenceProjects: readonly unknown[] = [],
): Promise<ExecutionTestOutcome> {
  const response = await fetchImpl('/api/members/project-checks/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      project,
      ...(referenceProjects.length ? { referenceProjects } : {}),
      ...(initialProject === undefined || initialProject === project ? {} : { initialProject }),
      checks: executionChecksOf(checks).map(({ id, rule, optional }) => ({
        id,
        rule,
        ...(optional ? { optional } : {}),
      })),
    }),
  })
  const body = (await response.json().catch(() => null)) as
    | (ExecutionTestOutcome & { error?: { message?: unknown } })
    | null
  // Recusa com motivo (400) ou projeto grande demais (413): a professora precisa ler o porquê.
  if (response.status === 400 || response.status === 413)
    throw new ExecutionTestRejectedError(
      typeof body?.error?.message === 'string'
        ? body.error.message
        : 'O projeto ficou grande demais para o teste.',
    )
  signal?.throwIfAborted()
  if (
    !response.ok ||
    !body ||
    !Array.isArray(body.results) ||
    body.results.some(
      (result) =>
        !record(result) || typeof result.id !== 'string' || typeof result.passed !== 'boolean',
    )
  )
    throw new Error('teste indisponível')
  return body
}
