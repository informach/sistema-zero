import {
  type ExecutionObjectiveRequest,
  type ExecutionObservation,
  isExecutionObjectiveList,
  judgeExecutionObservation,
  observedExecutionValue,
  type ProjectCheckResponse,
} from '@sistemazero/core/learning'
import { studioProTemplate } from '@sistemazero/core/studio'
import { verifyStudioBuildPlatformFiles } from '@sistemazero/core/studio/build-contract'
import type { StudioProVerifiedPlatformFiles } from '@sistemazero/core/studio/pro-build'
import { InvalidBuildRequestError, type ProBuildRequest, parseBuildRequest } from './contracts'

/**
 * `POST /v1/check` (etapa 3 dos objetivos, 18/10/2026): roda o projeto da criança num Chromium sem
 * internet e confere os objetivos de execução. O Members manda o projeto e as regras; o Worker
 * valida tudo de novo, monta o jogo (Pro: Vite de sempre; clássico: o documento de prévia que o
 * Members montou) e devolve passou/não passou por objetivo, mais uma captura por objetivo.
 */
export const CHECK_LIMITS = {
  /** O documento clássico leva os materiais embutidos (imagens em base64). */
  maxRequestBytes: 12_000_000,
  maxDocumentChars: 11_000_000,
  /** Prazo do script no contêiner; o Worker ainda compila o Pro antes. */
  runTimeoutMs: 110_000,
  /** O pedido inteiro (contêiner + Vite + navegador) cabe antes de o Members desistir (150 s). */
  totalBudgetMs: 140_000,
  /** Menos que isso não testa nem um objetivo direito: é falha do executor, não resposta. */
  minRunMs: 20_000,
  maxScreenshotBase64: 400_000,
} as const

const SCOPE = /^__sz[a-f0-9]{24}$/
const EXECUTION_ID = /^[a-z0-9][a-z0-9-]{15,95}$/
export function isCheckExecutionId(value: unknown): value is string {
  return typeof value === 'string' && EXECUTION_ID.test(value)
}
/** O arquivo de entrada que o teste acrescenta ao Pro para alcançar as funções exportadas. */
export const CHECK_ENTRY_PATH = '__sz-check-entry.js'

export type CheckRequest =
  | {
      mode: 'classic'
      executionId: string
      scope: string
      document: string
      objectives: ExecutionObjectiveRequest[]
      screenshots: boolean
    }
  | {
      mode: 'pro'
      executionId: string
      scope: string
      build: ProBuildRequest
      objectives: ExecutionObjectiveRequest[]
      screenshots: boolean
    }

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** As cópias publicadas do motor seguem a mesma conferência por hash do build. */
export async function readCheckRequest(value: unknown): Promise<CheckRequest> {
  const platform =
    record(value) && value.mode === 'pro' ? await verifyStudioBuildPlatformFiles(value) : undefined
  return parseCheckRequest(value, platform)
}

export function parseCheckRequest(
  value: unknown,
  platform?: StudioProVerifiedPlatformFiles,
): CheckRequest {
  if (!record(value)) throw new InvalidBuildRequestError('Pedido de teste inválido.')
  const { mode, executionId, scope, objectives } = value
  if (typeof executionId !== 'string' || !EXECUTION_ID.test(executionId))
    throw new InvalidBuildRequestError('Identificador de execução inválido.')
  if (typeof scope !== 'string' || !SCOPE.test(scope))
    throw new InvalidBuildRequestError('Escopo do teste inválido.')
  if (!isExecutionObjectiveList(objectives))
    throw new InvalidBuildRequestError('Objetivos do teste inválidos.')
  // A captura da tela é da equipe ("Testar agora"); a verificação da criança não a pede.
  const screenshots = value.screenshots === true
  if (mode === 'classic') {
    if (
      typeof value.document !== 'string' ||
      value.document.length === 0 ||
      value.document.length > CHECK_LIMITS.maxDocumentChars
    )
      throw new InvalidBuildRequestError('Documento do jogo inválido.')
    if (
      objectives.some(
        (objective) =>
          objective.rule.type === 'behavior' &&
          [
            objective.rule.expect,
            ...(objective.rule.checkpoints ?? []).map((point) => point.expect),
          ].some((expectation) => expectation.target.kind === 'moduleValue'),
      )
    )
      throw new InvalidBuildRequestError('Valores exportados só valem no projeto Pro.')
    if (
      objectives.some(
        (objective) => objective.rule.type === 'functionReturns' && objective.rule.module,
      )
    )
      throw new InvalidBuildRequestError('O arquivo da função só vale no projeto Pro.')
    return { mode, executionId, scope, document: value.document, objectives, screenshots }
  }
  if (mode === 'pro') {
    const build = parseBuildRequest(
      {
        executionId,
        templateId: value.templateId,
        files: value.files,
        ...(value.binaries === undefined ? {} : { binaries: value.binaries }),
        parentOrigin: 'https://studio-check.invalid',
      },
      platform,
    )
    if (Object.hasOwn(build.files, CHECK_ENTRY_PATH))
      throw new InvalidBuildRequestError('O projeto usa um caminho reservado ao teste.')
    for (const objective of objectives) {
      const rule = objective.rule
      if (rule.type === 'behavior' && rule.expect.target.kind === 'spritePosition')
        throw new InvalidBuildRequestError(
          'Movimento de sprite só vale no Jogo 2D clássico JavaScript.',
        )
      if (
        rule.type !== 'functionReturns' &&
        rule.steps.some((step) => step.action === 'approachObject3d')
      )
        throw new InvalidBuildRequestError('Navegação 3D só vale no Jogo 3D clássico JavaScript.')
      if (
        rule.type !== 'functionReturns' &&
        rule.steps.some((step) => step.action === 'clickTarget' || step.action === 'approachSprite')
      )
        throw new InvalidBuildRequestError(
          'Cliques em alvos só valem no Jogo 2D clássico JavaScript.',
        )
      if (
        rule.type === 'functionReturns' &&
        (!rule.module || !Object.hasOwn(build.files, rule.module))
      )
        throw new InvalidBuildRequestError('A função precisa estar num arquivo do projeto.')
      if (
        rule.type === 'behavior' &&
        [rule.expect, ...(rule.checkpoints ?? []).map((point) => point.expect)].some(
          (expectation) =>
            expectation.target.kind === 'moduleValue' &&
            !Object.hasOwn(build.files, expectation.target.module),
        )
      )
        throw new InvalidBuildRequestError(
          'O valor exportado precisa estar num arquivo do projeto.',
        )
      if (
        rule.type === 'behavior' &&
        [rule.expect, ...(rule.checkpoints ?? []).map((point) => point.expect)].some(
          (expectation) => expectation.target.kind === 'value',
        )
      )
        throw new InvalidBuildRequestError('Projeto Pro não confere variáveis diretamente.')
    }
    return { mode, executionId, scope, build, objectives, screenshots }
  }
  throw new InvalidBuildRequestError('Tipo de projeto inválido.')
}

/** Os módulos que o teste precisa alcançar no Pro (as funções exportadas). */
export function proCheckModules(objectives: readonly ExecutionObjectiveRequest[]): string[] {
  return [
    ...new Set(
      objectives.flatMap(({ rule }) =>
        rule.type === 'functionReturns' && rule.module
          ? [rule.module]
          : rule.type === 'behavior'
            ? [rule.expect, ...(rule.checkpoints ?? []).map((point) => point.expect)].flatMap(
                (expectation) =>
                  expectation.target.kind === 'moduleValue' ? [expectation.target.module] : [],
              )
            : [],
      ),
    ),
  ].sort()
}

/** A entrada extra do Pro: importa os módulos e os guarda num nome que o jogo não conhece. */
export function proCheckEntry(scope: string, modules: readonly string[]): string {
  const imports = modules.map(
    (module, index) => `import * as m${index} from ${JSON.stringify(`./${module}`)}`,
  )
  const table = modules.map((module, index) => `${JSON.stringify(module)}: m${index}`).join(', ')
  return `${imports.join('\n')}\nObject.defineProperty(globalThis, ${JSON.stringify(scope)}, { value: { modules: { ${table} } } })\n`
}

/** O `index.html` do Pro com a entrada do teste no fim do corpo. */
export function withCheckEntry(indexHtml: string): string {
  const tag = `<script type="module" src="./${CHECK_ENTRY_PATH}"></script>`
  const close = indexHtml.search(/<\/body\s*>/i)
  return close >= 0
    ? `${indexHtml.slice(0, close)}${tag}${indexHtml.slice(close)}`
    : `${indexHtml}${tag}`
}

export function isKitTemplate(templateId: unknown): boolean {
  return Boolean(studioProTemplate(templateId)?.kitVersion)
}

/** Junta o que o navegador viu com a régua do core. */
export function judgeCheck(
  objectives: readonly ExecutionObjectiveRequest[],
  observations: readonly ExecutionObservation[],
): Extract<ProjectCheckResponse, { ok: true }>['results'] {
  return objectives.map((objective) => {
    const observation = observations.find((item) => item.id === objective.id)
    const verdict = judgeExecutionObservation(objective.rule, observation)
    // O que o jogo mostrou no fim, para a coluna "Aconteceu" do Construtor (nunca o esperado).
    const observado = observedExecutionValue(objective.rule, observation)
    return {
      id: objective.id,
      passed: verdict.passed,
      ...(verdict.detail ? { detail: verdict.detail } : {}),
      ...(observado !== undefined ? { observado } : {}),
    }
  })
}
