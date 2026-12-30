import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { awaitWithSignal } from '@sistemazero/core/http/await-with-signal'
import {
  canonicalRulesBytes,
  type EngineDescriptor,
  inspectExtensionRoles,
  MULTIPLAYER_AUTHORING_VERSION,
  MULTIPLAYER_COMPILER_VERSION,
  type MultiplayerCompileResult,
  type MultiplayerSourceMapping,
  parseMultiplayerManifest,
  type RulesArtifact,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { sha256Hex } from '@sistemazero/core/security/sha256'
import {
  copyStudioProjectJson,
  STUDIO_PROJECT_JSON_LIMITS,
} from '@sistemazero/core/studio/project-json'
import { inspectProMultiplayerCopies } from '../../../modes/pro/multiplayerDescriptor'
import { isIntactProSceneLoader, PRO_SCENE_LOADER_PATH } from '../../../modes/pro/proSceneLoader'
import {
  type ServerPythonParser,
  ServerPythonSyntaxError,
} from '../../../python/language/serverSyntaxError'
import { type World3dPublishedMap, withWorld3dMap } from '../../world-3d/multiplayerMap'
import type {
  World3dCollisionMapExport,
  World3dCollisionMapResult,
} from '../../world-3d/runtimeContract'
import {
  type CampaignDeclaration,
  type CampaignKernelLayout,
  withCampaignStages,
} from '../adapters/game2dAdvancedCampaign'
import { multiplayerEngineDimension } from '../engineDimension'
import type { MoldaSceneRead, MoldaSceneReader } from '../moldaScene'
import { type CompilerDocument, readCompilerDocument } from './document'
import { CAMPAIGN_DECLARATION_METHODS, lowerJavaScript, MOLDA_SCENE_METHODS } from './lower-js'
import { lowerPython } from './lower-python'
import { compilerProjectHash } from './project-hash'
import {
  CompilerProblem,
  compilerLimits,
  type EngineCall,
  record,
  type StaticCall,
} from './source-map'

/**
 * O parser Python não respondeu (tempo, versão divergente, fonte não confirmada como compilável):
 * é falha da análise, não das regras. Quem compila decide o que dizer; nunca vira `RULES_INVALID`.
 */
export class MultiplayerPythonParserFailure extends Error {
  constructor(readonly reason: unknown) {
    super(reason instanceof Error ? reason.message : String(reason))
    this.name = 'MultiplayerPythonParserFailure'
  }
}

/**
 * A porta da foto do Mundo 3D falhou (o ambiente aprovado fora do ar, sem o mapa ainda, o mundo
 * que não se montou): não é erro das regras. Quem compila decide o que dizer e nunca publica.
 */
export class MultiplayerWorldCaptureFailure extends Error {
  constructor(readonly reason: unknown) {
    super(reason instanceof Error ? reason.message : String(reason))
    this.name = 'MultiplayerWorldCaptureFailure'
  }
}

export interface CompileInput {
  /**
   * O documento é conferido de novo (`./document.ts`: o formato 3 ou o JavaScript do formato 2, que
   * o Estúdio ainda grava); caches visuais derivados nunca dão autoridade.
   */
  project: unknown
  /** Resolved by the trusted approved runtime/adapter inventory, never a student manifest. */
  descriptor: EngineDescriptor
  kernelHash: string
  minimumPlayers: 2 | 3 | 4
}
export interface CompilerServices {
  pythonParser: ServerPythonParser
  signal?: AbortSignal
  /** Approved isolated runtime host; a map uploaded by the author never supplies this port. */
  captureWorld3dCollisionMap?(
    project: CompilerDocument,
    signal: AbortSignal,
  ): Promise<World3dCollisionMapExport | World3dCollisionMapResult>
  /**
   * O leitor da colisão do cenário do Molda (MP-36, `moldaSceneReader.ts`), entregue pelo anfitrião
   * aprovado: direto no serviço de salas, num Worker no editor. Sem ele, o cenário é recusado.
   */
  readMoldaSceneCollision?: MoldaSceneReader
}
export type CompileResult =
  | (Extract<MultiplayerCompileResult, { ok: true }> & {
      /** Author data before engine-owned terrain. Derived per compilation, not a stored session. */
      readonly declarationRules: RulesArtifact
      readonly world3dMap?: World3dPublishedMap
      /** A aventura do Jogo 2D Avançado no mundo do kernel (MP-35): onde cada fase ficou. */
      readonly campaignLayout?: CampaignKernelLayout
    })
  | (Extract<MultiplayerCompileResult, { ok: false }> & {
      readonly declarationRules?: never
      readonly world3dMap?: never
      readonly campaignLayout?: never
    })
/**
 * O Mundo 3D passou do orçamento da partida (MP-38): a recusa é do mundo, não dos blocos de
 * regra. A mensagem do diagnóstico já traz o lugar e a sugestão (`withWorld3dMap`); quem mostra a
 * recusa escolhe a frase do mundo grande demais por aqui.
 */
export function isWorldBudgetRefusal(
  diagnostics: readonly { readonly code: string; readonly path: string }[],
): boolean {
  return diagnostics.some(
    (diagnostic) =>
      diagnostic.code === 'RULES_BUDGET_EXCEEDED' &&
      (diagnostic.path === '$.world' || diagnostic.path.startsWith('$.world.')),
  )
}

/**
 * A aventura do Jogo 2D Avançado não coube na partida (MP-35): a mensagem do diagnóstico já traz a
 * fase, a peça e o que trocar (`withCampaignStages`); quem mostra a recusa usa a mensagem inteira.
 */
export function isCampaignRefusal(
  diagnostics: readonly { readonly code: string; readonly path: string }[],
): boolean {
  return diagnostics.some(
    (diagnostic) => diagnostic.path === '$.campaign' || diagnostic.path.startsWith('$.campaign.'),
  )
}

/** Uma recusa dos blocos de aventura: vai no caminho `$.campaign`, com o lugar no código. */
class CampaignProblem extends CompilerProblem {}

/**
 * O cenário do Molda (lote D; MP-36, MP-37 e MP-38): no Jogo 3D, no Jogo 3D Avançado e no Mundo 3D
 * a colisão do cenário entra no kernel (`moldaScene.ts`; no Mundo 3D, como o chão do mapa). O que a
 * partida não abre (o nome calculado, dois cenários, o cenário ausente ou grande demais) é recusado
 * com o lugar do bloco no caminho `$.scene`.
 */
class MoldaSceneProblem extends CompilerProblem {}

/** O projeto pede um cenário do Molda que a partida ainda não abre (lote D). */
export function isMoldaSceneRefusal(
  diagnostics: readonly { readonly code: string; readonly path: string }[],
): boolean {
  return diagnostics.some((diagnostic) => diagnostic.path === '$.scene')
}

/**
 * As chamadas da aventura do projeto viram a declaração que o compilador junta às regras. Só valem
 * literais no nível principal; uma troca de fase local recusa, porque na partida quem troca a fase
 * é o kernel (a saída da aventura), em todas as telas juntas.
 */
/** `boundedInteger(requiredGems, 0, 0, 128)` do motor: ausente ou não numérico, zero. */
function campaignRequiredGems(value: unknown): number {
  // O valor é um literal do projeto (JSON): o `Number` do motor não roda código da criança.
  const number = value === null || value === undefined || value === '' ? 0 : Number(value)
  return Math.max(0, Math.min(128, Math.round(Number.isFinite(number) ? number : 0)))
}

function campaignDeclaration(calls: readonly EngineCall[]): CampaignDeclaration | null {
  if (!calls.length) return null
  for (const call of calls) {
    if (!CAMPAIGN_DECLARATION_METHODS.has(call.method))
      throw new CampaignProblem(
        'Na partida, a fase muda quando um herói chega à saída da aventura, igual em todas as telas. Tire este bloco de trocar de fase para jogar junto. Seu projeto foi preservado.',
        call.location,
      )
    if (!call.topLevel)
      throw new CampaignProblem(
        'Para jogar junto, prepare a aventura e as fases no começo do projeto, fora de outros blocos. Seu projeto foi preservado.',
        call.location,
      )
    if (call.value === undefined)
      throw new CampaignProblem(
        'Para jogar junto, a aventura e as fases precisam ter valores fixos, como os blocos de aventura escrevem. Seu projeto foi preservado.',
        call.location,
      )
  }
  const prepared = calls.filter((call) => call.method === 'defineCampaign')
  if (prepared.length > 1)
    throw new CampaignProblem(
      'Para jogar junto, prepare uma aventura só. Seu projeto foi preservado.',
      prepared[1]!.location,
    )
  const options = prepared[0]?.value
  const campaign =
    record(options) && typeof options.id === 'string' && typeof options.firstStage === 'string'
      ? {
          id: options.id,
          firstStage: options.firstStage,
          // As gemas que completam a jornada, como `boundedInteger(requiredGems, 0, 0, 128)`.
          requiredGems: campaignRequiredGems(options.requiredGems),
        }
      : null
  if (prepared.length && !campaign)
    throw new CampaignProblem(
      'A aventura precisa de nome e primeira fase. Seu projeto foi preservado.',
      prepared[0]!.location,
    )
  const starts = calls.filter((call) => call.method === 'startCampaign')
  const started = starts[starts.length - 1]?.value
  return {
    campaign,
    stages: calls.filter((call) => call.method === 'defineCampaignStage').map((call) => call.value),
    start: typeof started === 'string' ? started : null,
  }
}

const compiledHere = new WeakSet<object>()
const compiledWorlds = new WeakMap<object, World3dPublishedMap>()
const compiledDeclarations = new WeakMap<object, string>()
const utf8 = new TextEncoder()
// SHA-256 portátil do Core: o mesmo resultado do node:crypto, também no navegador do editor.
const hash = (value: string | Uint8Array) =>
  sha256Hex(typeof value === 'string' ? utf8.encode(value) : value)
function projectHash(project: CompilerDocument) {
  return compilerProjectHash(project)
}
/**
 * The authored sources. In JavaScript Pro, the engine and Multiplayer copies whose bytes the
 * descriptor verified (`modes/pro/multiplayerDescriptor.ts`) are platform files, never rules:
 * only those two exact paths are skipped, and an altered copy never reaches this point.
 * Declaration files (`.d.ts`) never run in the game, so a rule written there would exist only on
 * the server: they are types, not sources (the platform types declare `var mp`, MP-44).
 */
function sources(project: CompilerDocument, platformPaths: ReadonlySet<string>) {
  const files: [string, string][] = []
  if (project.kind === 'pro') {
    for (const [path, item] of Object.entries(project.tree))
      if (
        item.kind === 'file' &&
        /\.(?:[cm]?[jt]sx?|py)$/.test(path) &&
        !/\.d\.[cm]?ts$/.test(path) &&
        !platformPaths.has(path)
      )
        files.push([path, item.content])
  } else if (project.programmingLanguage === 'python') files.push(...Object.entries(project.files))
  else {
    files.push(['script.js', project.files['script.js']])
    for (const item of project.extraFiles ?? [])
      if (item.language === 'javascript' || item.language === 'typescript')
        files.push([item.name, item.content])
  }
  const selected = files.filter(([path]) =>
    project.programmingLanguage === 'python' ? path.endsWith('.py') : !path.endsWith('.py'),
  )
  if (
    selected.length > compilerLimits.files ||
    selected.reduce((n, [, text]) => n + utf8.encode(text).byteLength, 0) >
      compilerLimits.sourceBytes
  )
    throw new CompilerProblem('O projeto excede o limite de análise Multiplayer.')
  return selected.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
}
async function parsePython(
  parser: ServerPythonParser,
  text: string,
  path: string,
  signal: AbortSignal,
) {
  try {
    return await parser.parse(text, path, signal)
  } catch (error) {
    signal.throwIfAborted()
    // O erro de sintaxe é do projeto e continua um diagnóstico com o lugar.
    if (error instanceof ServerPythonSyntaxError) throw error
    throw new MultiplayerPythonParserFailure(error)
  }
}

/** Server-only parser/compiler. Student JavaScript/Python is data, never a callable server rule. */
export async function compileMultiplayerProject(
  input: CompileInput,
  services: CompilerServices,
): Promise<CompileResult> {
  const budget = AbortSignal.timeout(30_000)
  const signal = services.signal ? AbortSignal.any([services.signal, budget]) : budget
  try {
    signal.throwIfAborted()
    const captured = copyStudioProjectJson(input, {
      nodes: STUDIO_PROJECT_JSON_LIMITS.nodes + 1024,
      textChars: STUDIO_PROJECT_JSON_LIMITS.textChars + 4096,
      depth: STUDIO_PROJECT_JSON_LIMITS.depth + 4,
    }) as CompileInput
    const project = readCompilerDocument(captured.project)
    const header = parseMultiplayerManifest({
      formatVersion: 1,
      mode: 'cooperative',
      enabledModes: ['cooperative'],
      minimumPlayers: captured.minimumPlayers,
      engine: captured.descriptor,
      rulesHash: '0'.repeat(64),
      kernelHash: captured.kernelHash,
      protocolVersion: 1,
      limitsVersion: 1,
    })
    if (!header.ok) return header
    const composition = inspectExtensionRoles(project.installedExtensions.map((e) => e.id))
    if (
      !composition.ok ||
      !composition.multiplayer ||
      project.installedExtensions.some(
        (e) => e.id === 'multiplayer' && e.version !== MULTIPLAYER_AUTHORING_VERSION,
      ) ||
      (composition.primaryId !== captured.descriptor.engineId &&
        !(project.kind === 'pro' && composition.primaryId === null)) ||
      project.programmingLanguage !== captured.descriptor.language ||
      project.installedExtensions.some(
        (e) =>
          e.id === captured.descriptor.engineId && e.version !== captured.descriptor.engineVersion,
      )
    )
      throw new CompilerProblem(
        'Confira o motor e a extensão Multiplayer antes de publicar. O projeto foi preservado.',
      )
    let platformPaths: ReadonlySet<string> = new Set()
    if (project.kind === 'pro' && project.programmingLanguage === 'javascript') {
      // MP-44: the Pro engine is the verified copy in the tree, not a descriptor the caller made.
      const pro = inspectProMultiplayerCopies(project.tree, project)
      if (!pro.ok) return { ok: false, diagnostics: pro.diagnostics }
      if (canonicalJson(pro.descriptor) !== canonicalJson(captured.descriptor))
        throw new CompilerProblem(
          'O motor informado não é o das cópias deste projeto Pro. O projeto foi preservado.',
        )
      // MP-50: o carregador do cenário do Molda que a conversão escreve, intacto, também é da
      // plataforma (o mesmo módulo do jogo individual; o cenário entra pela leitura da colisão).
      const scene = project.tree[PRO_SCENE_LOADER_PATH]
      platformPaths = new Set([
        ...pro.platformPaths,
        ...(scene?.kind === 'file' && isIntactProSceneLoader(scene.content)
          ? [PRO_SCENE_LOADER_PATH]
          : []),
      ])
    }
    const calls: StaticCall[] = [],
      sourceMap: MultiplayerSourceMapping[] = [],
      engineCalls: EngineCall[] = []
    for (const [path, text] of sources(project, platformPaths)) {
      signal.throwIfAborted()
      const lowered =
        project.programmingLanguage === 'javascript'
          ? lowerJavaScript(text, path)
          : lowerPython(
              await parsePython(services.pythonParser, text, path, signal),
              path,
              text.length,
            )
      calls.push(...lowered.calls)
      sourceMap.push(...lowered.sourceMap)
      engineCalls.push(...(lowered.engineCalls ?? []))
    }
    // O cenário do Molda (MP-36): o módulo dele só carrega quando o projeto tem um bloco de cenário.
    const sceneModule = engineCalls.some((call) => MOLDA_SCENE_METHODS.has(call.method))
      ? await import('../moldaScene')
      : null
    const sceneChoice = sceneModule?.moldaSceneOf(
      captured.descriptor.engineId,
      engineCalls.filter((call) => MOLDA_SCENE_METHODS.has(call.method)),
    )
    if (sceneChoice && 'refusal' in sceneChoice)
      throw new MoldaSceneProblem(sceneChoice.refusal, sceneChoice.location)
    const moldaScene = sceneChoice?.call ?? null
    const configurations = calls.filter((call) => call.method === 'configure')
    if (configurations.length !== 1 || !record(configurations[0]!.value))
      throw new CompilerProblem('Declare uma configuração Multiplayer para este jogo.')
    const configuration = configurations[0]!.value
    if (
      Object.hasOwn(configuration, 'actions') ||
      configuration.compilerVersion !== MULTIPLAYER_COMPILER_VERSION
    )
      throw new CompilerProblem(
        'Declare as ações com os blocos de regra na versão aprovada.',
        configurations[0]!.location,
      )
    const rules: Record<string, unknown> = { ...configuration, actions: [] }
    const actions: unknown[] = [],
      globals = Array.isArray(rules.globals) ? [...rules.globals] : [],
      objectives = Array.isArray(rules.objectives) ? [...rules.objectives] : []
    for (const call of calls) {
      if (call.method === 'configure') {
        sourceMap.push({ ...call.location, rulePath: '$', blockId: null })
        continue
      }
      if (!record(call.value))
        throw new CompilerProblem('Preencha os parâmetros da regra.', call.location)
      let rulePath: string, blockId: MultiplayerSourceMapping['blockId']
      if (call.method === 'action' || call.method === 'define_action_rule') {
        const { when, ...rest } = call.value
        if (when === undefined || Object.hasOwn(rest, 'condition'))
          throw new CompilerProblem('Declare a condição estruturada no campo when.', call.location)
        rulePath = `$.actions[${actions.length}]`
        blockId = 'multiplayer_define_action_rule'
        actions.push({ ...rest, condition: when })
      } else if (call.method === 'define_shared') {
        rulePath = `$.globals[${globals.length}]`
        blockId = 'multiplayer_define_shared'
        globals.push(call.value)
      } else if (call.method === 'define_objective') {
        rulePath = `$.objectives[${objectives.length}]`
        blockId = 'multiplayer_define_objective'
        objectives.push(call.value)
      } else
        throw new CompilerProblem('Esta declaração Multiplayer não é reconhecida.', call.location)
      sourceMap.push({ ...call.location, rulePath, blockId })
    }
    rules.actions = actions
    rules.globals = globals
    rules.objectives = objectives
    const checked = validateRules(rules)
    if (!checked.ok)
      return {
        ok: false,
        diagnostics: checked.diagnostics.map((d) => ({
          ...d,
          // A entrada mais específica vence. `$` (a configuração) serve a todo caminho e pode vir
          // depois da regra, na ordem dos arquivos ou do código.
          location: sourceMap
            .filter((m) => m.rulePath !== null && d.path.startsWith(m.rulePath))
            .sort((a, b) => b.rulePath!.length - a.rulePath!.length)[0],
        })),
      }
    if (checked.value.dimension !== multiplayerEngineDimension(captured.descriptor.engineId))
      throw new CompilerProblem('A dimensão das regras precisa corresponder ao motor do jogo.')
    let compiledRules = checked.value
    // O cenário do Molda (MP-36): o chão e as paredes do cenário, lidos da cena do projeto como o
    // jogo individual os lê. No Mundo 3D (MP-38) eles viram o chão do mapa; nos outros motores,
    // corpos parados depois das regras. A leitura vem antes da foto do mundo: um cenário ausente ou
    // grande demais é recusado sem chamar o ambiente aprovado.
    let sceneRead: Extract<MoldaSceneRead, { ok: true }> | null = null
    if (moldaScene && sceneModule) {
      const reader = services.readMoldaSceneCollision
      if (!reader)
        return {
          ok: false,
          diagnostics: [
            {
              code: 'RULES_INVALID',
              path: '$.scene',
              message:
                'O cenário do Molda precisa ser lido pelo ambiente aprovado antes de jogar junto. Seu projeto foi preservado.',
              location: moldaScene.location,
            },
          ],
        }
      const read = await awaitWithSignal(
        () =>
          reader(
            structuredClone((project as { assets?: unknown }).assets),
            moldaScene.value as string,
            signal,
          ),
        signal,
      ).catch((): MoldaSceneRead => {
        // O leitor falhou (o Worker caiu, a cena quebrou no meio): recusa do cenário, não das regras.
        signal.throwIfAborted()
        return {
          ok: false,
          issue: {
            code: 'SCENE_INVALID',
            message:
              'O cenário do Molda não pôde ser lido agora. Tente de novo; se continuar, traga o cenário do Molda de novo. Seu projeto foi preservado.',
          },
        }
      })
      signal.throwIfAborted()
      if (!read.ok)
        return {
          ok: false,
          diagnostics: [
            {
              code:
                read.issue.code === 'SCENE_BUDGET_EXCEEDED'
                  ? 'RULES_BUDGET_EXCEEDED'
                  : 'RULES_INVALID',
              path: '$.scene',
              message: read.issue.message,
              location: moldaScene.location,
            },
          ],
        }
      sceneRead = read
    }
    let world3dMap: World3dPublishedMap | undefined
    if (captured.descriptor.engineId === 'world-3d') {
      const capture = services.captureWorld3dCollisionMap
      if (!capture)
        return {
          ok: false,
          diagnostics: [
            {
              code: 'RULES_INVALID',
              path: '$.world',
              message:
                'O mapa do Mundo 3D precisa ser conferido pelo ambiente aprovado antes de publicar.',
            },
          ],
        }
      const photo = await awaitWithSignal(
        () => capture(structuredClone(project), signal),
        signal,
      ).catch((reason: unknown) => {
        signal.throwIfAborted()
        throw new MultiplayerWorldCaptureFailure(reason)
      })
      signal.throwIfAborted()
      // Capture the response before asynchronous hashing; readers cannot change it mid-compilation.
      const frozenPhoto = copyStudioProjectJson(photo)
      const merged = await withWorld3dMap(
        compiledRules,
        frozenPhoto,
        moldaScene && sceneRead
          ? {
              id: moldaScene.value as string,
              name: sceneRead.name,
              collision: sceneRead.collision,
            }
          : undefined,
      )
      signal.throwIfAborted()
      if (!merged.ok)
        return {
          ok: false,
          diagnostics: merged.issues.map((issue) => ({
            code: issue.code.endsWith('_EXCEEDED') ? 'RULES_BUDGET_EXCEEDED' : 'RULES_INVALID',
            path: issue.location
              ? `$.world.cells[${issue.location.cell.row}][${issue.location.cell.column}]`
              : '$.world',
            message: `${issue.message} ${issue.suggestion}`.trim(),
          })),
        }
      compiledRules = merged.rules
      world3dMap = merged.map
    } else if (moldaScene && sceneModule && sceneRead) {
      const { withMoldaSceneCollision } = sceneModule
      const merged = await withMoldaSceneCollision(
        compiledRules,
        sceneRead.collision,
        sceneRead.name,
      )
      signal.throwIfAborted()
      if (!merged.ok)
        return {
          ok: false,
          diagnostics: [
            {
              code:
                merged.issue.code === 'SCENE_BUDGET_EXCEEDED'
                  ? 'RULES_BUDGET_EXCEEDED'
                  : 'RULES_INVALID',
              path: '$.scene',
              message: merged.issue.message,
              location: moldaScene.location,
            },
          ],
        }
      compiledRules = merged.rules
    }
    let campaignLayout: CampaignKernelLayout | undefined
    const campaign =
      captured.descriptor.engineId === 'game-2d-advanced'
        ? campaignDeclaration(engineCalls.filter((call) => !MOLDA_SCENE_METHODS.has(call.method)))
        : null
    if (campaign) {
      const merged = await withCampaignStages(compiledRules, campaign)
      signal.throwIfAborted()
      if (!merged.ok)
        return {
          ok: false,
          diagnostics: merged.issues.map((issue) => ({
            code:
              issue.code === 'CAMPAIGN_BUDGET_EXCEEDED' ? 'RULES_BUDGET_EXCEEDED' : 'RULES_INVALID',
            path: issue.stageId ? `$.campaign.${issue.stageId}` : '$.campaign',
            message: [issue.message, issue.place ? `(${issue.place})` : '', issue.suggestion]
              .filter(Boolean)
              .join(' '),
          })),
        }
      compiledRules = merged.rules
      campaignLayout = merged.layout
    }
    const manifest = parseMultiplayerManifest({
      formatVersion: 1,
      mode: compiledRules.mode,
      enabledModes: compiledRules.enabledModes,
      minimumPlayers: captured.minimumPlayers,
      engine: captured.descriptor,
      rulesHash: hash(canonicalRulesBytes(compiledRules)),
      kernelHash: captured.kernelHash,
      protocolVersion: 1,
      limitsVersion: 1,
    })
    if (!manifest.ok) return manifest
    const result: CompileResult = {
      ok: true,
      rules: compiledRules,
      declarationRules: checked.value,
      ...(world3dMap ? { world3dMap } : {}),
      ...(campaignLayout ? { campaignLayout } : {}),
      manifest: manifest.value,
      sourceMap,
      evidence: {
        version: 1,
        compilerVersion: MULTIPLAYER_COMPILER_VERSION,
        projectHash: projectHash(project),
        sourceMapHash: hash(canonicalJson(sourceMap)),
        manifestHash: hash(canonicalJson(manifest.value)),
      },
      diagnostics: [],
    }
    compiledHere.add(result)
    compiledDeclarations.set(result, hash(canonicalRulesBytes(checked.value)))
    if (world3dMap) compiledWorlds.set(result, world3dMap)
    return result
  } catch (error) {
    services.signal?.throwIfAborted()
    if (error instanceof MultiplayerPythonParserFailure) throw error
    if (error instanceof MultiplayerWorldCaptureFailure) throw error
    if (budget.aborted)
      return {
        ok: false,
        diagnostics: [
          {
            code: 'RULES_BUDGET_EXCEEDED',
            path: '$',
            message:
              'A análise Multiplayer excedeu o tempo permitido. Simplifique as regras e tente novamente.',
          },
        ],
      }
    return {
      ok: false,
      diagnostics: [
        {
          code: 'RULES_INVALID',
          path:
            error instanceof CampaignProblem
              ? '$.campaign'
              : error instanceof MoldaSceneProblem
                ? '$.scene'
                : '$',
          message:
            error instanceof CompilerProblem || error instanceof ServerPythonSyntaxError
              ? error.message
              : 'Confira a sintaxe do projeto e a configuração do compilador. O original foi preservado.',
          ...((error instanceof CompilerProblem || error instanceof ServerPythonSyntaxError) &&
          error.location
            ? { location: error.location }
            : {}),
        },
      ],
    }
  }
}
/** In-process publication gate, never a client-provided receipt. Persistent publications recompile. */
export async function compilationMatchesProject(
  result: CompileResult,
  project: unknown,
  descriptor: EngineDescriptor,
  kernelHash: string,
  minimumPlayers: 2 | 3 | 4,
): Promise<boolean> {
  try {
    if (!result.ok || !compiledHere.has(result)) return false
    if (
      !result.declarationRules ||
      compiledDeclarations.get(result) !== hash(canonicalRulesBytes(result.declarationRules))
    )
      return false
    if (
      descriptor.engineId === 'world-3d' &&
      (!compiledWorlds.has(result) || compiledWorlds.get(result) !== result.world3dMap)
    )
      return false
    const current = readCompilerDocument(project)
    return (
      result.evidence.projectHash === projectHash(current) &&
      result.manifest.kernelHash === kernelHash &&
      result.manifest.minimumPlayers === minimumPlayers &&
      canonicalJson(result.manifest.engine) === canonicalJson(descriptor) &&
      result.evidence.sourceMapHash === hash(canonicalJson(result.sourceMap)) &&
      result.evidence.manifestHash === hash(canonicalJson(result.manifest)) &&
      result.manifest.rulesHash === hash(canonicalRulesBytes(result.rules))
    )
  } catch {
    return false
  }
}
