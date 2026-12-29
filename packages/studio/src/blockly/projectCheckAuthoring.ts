import {
  EXECUTION_LIMITS,
  evaluateProjectStructure,
  executionProjectChecks,
  executionRuleBudgetMs,
  inspectLessonStudioProjectExamples,
  isExecutionRule,
  isSectionCompletion,
  type LessonSection,
  type ProjectBlockFieldMatcher,
  type ProjectEntryReport,
  type ProjectObjectiveVerdictRow,
  projectEntryReport,
  resolveStudioSectionExamples,
  type SectionExecutionRule,
  type SectionJavaScriptProjectCheck,
  type SectionObjectiveRule,
  sectionCompletionIssues,
  summarizeSectionObjectives,
} from '@sistemazero/core/learning'
import {
  bindInitialProjectSymbolNames,
  MissingProjectRoleError,
} from '../check/initialProjectSymbols'
import { createProjectConceptSymbolEvaluator } from '../check/projectConceptSymbols'
import {
  bindExecutionRuleSymbols,
  bindStructureRuleSymbols,
  createBlockSymbolFieldMatcher,
} from '../check/projectRuleSymbols'
import { sceneNamesAsText } from '../official-extensions/scene-2d/catalog'
import { SERVER_BLOCK_CATALOG } from './blockCatalog'
import { codeIdeasPass, projectCodeIdeas } from './codeIdeas'
import { projectCheckAuthoring } from './projectCheckModel'

export {
  CHECK_VIEWPORT,
  kitStateFields,
  projectCheckAuthoring,
  projectCheckInputs,
} from './projectCheckModel'

const valueBlockTypes = new Set(
  SERVER_BLOCK_CATALOG.filter((block) => block.connections.output !== undefined).map(
    (block) => block.type,
  ),
)

/**
 * O avaliador lê literais de texto e número. Os blocos-lista de nome (cenário e pista
 * das extensões de jogo 2D) são texto para o programa, então entram na conferência
 * como o texto que guardam. Sem isso, uma regra "usou este cenário, com este nome"
 * reprovaria justamente quem escolheu o nome na lista.
 */
function readableProject(project: unknown): unknown {
  if (typeof project !== 'object' || project === null || !('blocksState' in project)) return project
  const known = readableProjects.get(project)
  if (known) return known
  const blocksState = sceneNamesAsText(project.blocksState)
  const readable = blocksState === project.blocksState ? project : { ...project, blocksState }
  readableProjects.set(project, readable)
  return readable
}
// Uma aula confere o MESMO projeto contra várias regras: a varredura (e a cópia,
// quando há bloco-lista) acontece uma vez por projeto, e não uma vez por regra.
const readableProjects = new WeakMap<object, unknown>()

/**
 * Uma regra contra um projeto, com a régua do Estúdio: os blocos pela IR e, para as ideias de
 * programação (laço, variável, função, chamada), também o CÓDIGO (etapa 2, 18/10/2026). É o que
 * faz o objetivo valer no Pro (que não tem IR) e no código digitado na Ponte (`rawJS`).
 *
 * `baseline` é o projeto INICIAL da autora: no código, só conta o que a criança acrescentou. Sem
 * ele, um modelo Pro (que já traz laços e funções) cumpriria o objetivo antes de qualquer gesto.
 */
function evaluateStructureWithSymbols(
  rule: SectionObjectiveRule,
  project: unknown,
  baseline: unknown,
  symbolsFor: () => ReturnType<typeof bindInitialProjectSymbolNames>,
  fieldMatcher: ProjectBlockFieldMatcher,
  concept: ReturnType<typeof createProjectConceptSymbolEvaluator>,
) {
  // O que o jogo FAZ não se lê na estrutura: quem responde é o executor (`executed`, abaixo).
  if (isExecutionRule(rule)) return false
  const conceptVerdict = concept(rule)
  if (conceptVerdict !== undefined) return conceptVerdict
  rule = bindStructureRuleSymbols(rule, symbolsFor)
  if (
    rule.type === 'collectionMemory' ||
    rule.type === 'changedGamePosition' ||
    rule.type === 'gameCausality' ||
    rule.type === 'cenaVivaResult'
  )
    return evaluateProjectStructure(rule, project)
  if (
    rule.type !== 'usesBlock' &&
    codeIdeasPass(
      rule,
      projectCodeIdeas(project),
      baseline === undefined ? undefined : projectCodeIdeas(baseline),
    )
  )
    return true
  return evaluateProjectStructure(rule, readableProject(project), valueBlockTypes, fieldMatcher)
}

function structureEvaluation(
  project: unknown,
  baseline?: unknown,
  references: readonly unknown[] = [],
) {
  let symbols: ReturnType<typeof bindInitialProjectSymbolNames> | undefined
  const symbolsFor = () =>
    (symbols ??= bindInitialProjectSymbolNames(project, baseline, references))
  const fieldMatcher = createBlockSymbolFieldMatcher(readableProject(project), symbolsFor)
  const concept = createProjectConceptSymbolEvaluator(symbolsFor)
  return {
    evaluate: (rule: SectionObjectiveRule) => {
      try {
        return evaluateStructureWithSymbols(
          rule,
          project,
          baseline,
          symbolsFor,
          fieldMatcher,
          concept,
        )
      } catch (error) {
        if (error instanceof MissingProjectRoleError) return false
        throw error
      }
    },
    bindExecution: (rule: SectionExecutionRule) => bindExecutionRuleSymbols(rule, symbolsFor),
  }
}

export function evaluateStudioProjectStructure(
  rule: SectionObjectiveRule,
  project: unknown,
  baseline?: unknown,
  references: readonly unknown[] = [],
) {
  return structureEvaluation(project, baseline, references).evaluate(rule)
}
type ObjectiveCheck = { id: string; rule: SectionObjectiveRule; optional?: true }

export function evaluateStudioSectionProject(
  checks: readonly (ObjectiveCheck & { label: string })[],
  project: unknown,
  baseline?: unknown,
  references: readonly unknown[] = [],
) {
  const { evaluate } = structureEvaluation(project, baseline, references)
  return checks.map((check) => ({
    checkId: check.id,
    label: check.label,
    passed: evaluate(check.rule),
  }))
}
/**
 * A verificação de uma parte ("Verificar esta parte"), com a régua do Estúdio. Os objetivos de
 * EXECUÇÃO chegam prontos em `executed` (o resultado do `studio-runtime`): sem ele, não passam.
 */
export function evaluateStudioSectionObjectives(
  checks: readonly ObjectiveCheck[],
  project: unknown,
  baseline?: unknown,
  executed?: ReadonlyMap<string, boolean>,
  references: readonly unknown[] = [],
) {
  return prepareStudioSectionObjectives(checks, project, baseline, references).finish(executed)
}

/** Prepare the captured source before starting paid execution. Each structural
 * proof runs once; the later execution result supplies only execution objectives.
 * Callers retain responsibility for revision/ownership checks before persistence.
 */
export function prepareStudioSectionObjectives(
  checks: readonly ObjectiveCheck[],
  project: unknown,
  baseline?: unknown,
  references: readonly unknown[] = [],
) {
  const { evaluate, bindExecution } = structureEvaluation(project, baseline, references)
  const prepared = checks.map((check) => ({
    checkId: check.id,
    passed: isExecutionRule(check.rule) ? undefined : evaluate(check.rule),
    optional: Boolean(check.optional),
  }))
  const executionChecks = checks.flatMap((check) => {
    if (!isExecutionRule(check.rule)) return []
    try {
      return [{ id: check.id, rule: bindExecution(check.rule) }]
    } catch (error) {
      if (!(error instanceof MissingProjectRoleError)) throw error
      // An absent required actor/target cannot satisfy its objective. Do not
      // start paid execution or let a supplied result override this proof.
      const result = prepared.find((result) => result.checkId === check.id)
      if (result) result.passed = false
      return []
    }
  })
  const finish = (executed?: ReadonlyMap<string, boolean>) =>
    summarizeSectionObjectives(
      prepared.map((check) => ({
        checkId: check.checkId,
        passed: check.passed ?? executed?.get(check.checkId) === true,
        optional: check.optional,
      })),
    )
  return { executionChecks, finish }
}

/** Perfis 3D usam o Three oficial empacotado no executor; não são sprites 2D. */
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export function studioSectionCompletionReview(
  sections: LessonSection[],
  blocks: { id: string; content: unknown }[],
) {
  const examples = inspectLessonStudioProjectExamples(sections, blocks)
  const entryReports: {
    sectionId: string
    initial: ProjectEntryReport
    checkpoint: ProjectEntryReport | null
  }[] = []
  if (examples.issues.length) return { issues: examples.issues, entryReports }
  const issues = [
    ...sectionCompletionIssues(sections, blocks),
    ...sections.flatMap((section) => {
      if (!isSectionCompletion(section.completion)) return []
      const workspace = blocks.find((block) => block.id === section.workspaceBlockId)
      const checks = section.completion?.projectChecks ?? []
      if (!workspace || !checks.length) return []
      const authoring = projectCheckAuthoring(workspace.content)
      const ruleIssues = checks.flatMap((check) =>
        check.programmingLanguage === 'python'
          ? []
          : authoring
              .issues(check.rule)
              .map((message) => ({ sectionId: section.id, message: `${check.label}: ${message}` })),
      )
      if (ruleIssues.length) return ruleIssues
      const budget = executionProjectChecks(checks).reduce(
        (sum, check) => sum + executionRuleBudgetMs(check.rule as SectionExecutionRule),
        0,
      )
      if (budget > EXECUTION_LIMITS.maxSectionWaitMs)
        return [
          {
            sectionId: section.id,
            message: `Os objetivos que rodam o jogo desta parte esperam ${Math.ceil(budget / 1000)} segundos somados; o teste aceita até ${EXECUTION_LIMITS.maxSectionWaitMs / 1000}. Encurte as esperas ou tire casos.`,
          },
        ]
      const content = record(workspace.content) ? workspace.content : {}
      const initial = content.initialProject
      const resolved = resolveStudioSectionExamples(
        examples.registries.get(workspace.id),
        section.id,
      )
      if (resolved.kind === 'invalid')
        return resolved.issues.map((issue) => ({ sectionId: section.id, message: issue.message }))
      const solution = resolved.kind === 'resolved' ? resolved.solution : undefined
      const checkpoint = resolved.kind === 'resolved' ? resolved.entry : undefined
      const referenceProjects = [checkpoint, solution].filter((project) => project !== undefined)
      const nameOf = (id: string) => checks.find((check) => check.id === id)?.label ?? id
      // Inicial e gabarito são conferidos aqui só na ESTRUTURA; a execução é do "Testar agora".
      const structural = checks.filter(
        (check): check is SectionJavaScriptProjectCheck =>
          check.programmingLanguage !== 'python' && !isExecutionRule(check.rule),
      )
      const syncing = (project: unknown) => record(project) && project.bridgeCodeAhead === true
      const entryReport = (project: unknown) => {
        const results =
          project === undefined || syncing(project)
            ? []
            : evaluateStudioSectionObjectives(
                structural.filter((check) => !syncing(initial) || check.rule.type === 'usesBlock'),
                project,
                initial,
                undefined,
                referenceProjects,
              ).results
        return projectEntryReport(
          checks.map<ProjectObjectiveVerdictRow>((check) => ({
            id: check.id,
            optional: Boolean(check.optional),
            verdict:
              syncing(project) || (syncing(initial) && check.rule.type !== 'usesBlock')
                ? 'inconclusive'
                : check.programmingLanguage === 'python' || isExecutionRule(check.rule)
                  ? 'pending'
                  : project === undefined
                    ? 'inconclusive'
                    : (results.find((result) => result.checkId === check.id)?.passed ??
                      'inconclusive'),
          })),
        )
      }
      entryReports.push({
        sectionId: section.id,
        initial: entryReport(initial),
        checkpoint: checkpoint === undefined ? null : entryReport(checkpoint),
      })
      if (syncing(solution))
        return [
          {
            sectionId: section.id,
            message:
              'A solução desta parte ainda está sincronizando o código e os blocos. Aguarde a sincronização e guarde um snapshot atualizado antes de publicar.',
          },
        ]
      if (
        solution !== undefined &&
        syncing(initial) &&
        structural.some((check) => !check.optional && check.rule.type !== 'usesBlock')
      )
        return [
          {
            sectionId: section.id,
            message:
              'O projeto inicial ainda está sincronizando. Aguarde antes de comparar as ideias da solução com a base da aula.',
          },
        ]
      // Prepared prerequisites are legitimate. An all-true aggregate is an authoring warning,
      // never a claim that video, quiz, delivery or the whole part is already complete.
      if (
        executionProjectChecks(checks.filter((check) => !check.optional)).length &&
        solution === undefined
      )
        return [
          {
            sectionId: section.id,
            message:
              'Objetivos obrigatórios que rodam o jogo precisam de uma solução desta parte. Prepare a solução na parte e use "Testar agora".',
          },
        ]
      // O gabarito da professora precisa cumprir o que a parte exige: um objetivo obrigatório que
      // nem o gabarito cumpre é um objetivo que a criança não consegue cumprir.
      if (solution === undefined) return []
      const { results } = evaluateStudioSectionObjectives(
        structural,
        solution,
        initial,
        undefined,
        referenceProjects,
      )
      return [
        ...results
          .filter((result) => !result.optional && !result.passed)
          .map((result) => ({
            sectionId: section.id,
            message: `O gabarito não cumpre o objetivo obrigatório "${nameOf(
              result.checkId,
            )}". Ajuste o gabarito ou o objetivo.`,
          })),
      ]
    }),
  ]
  return { issues, entryReports }
}

export function studioSectionCompletionIssues(
  sections: LessonSection[],
  blocks: { id: string; content: unknown }[],
) {
  return studioSectionCompletionReview(sections, blocks).issues
}
