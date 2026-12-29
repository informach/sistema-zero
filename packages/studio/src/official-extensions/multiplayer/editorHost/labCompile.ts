/**
 * Compilação das regras no navegador do editor (decisão de 06/12/2026: motores JavaScript
 * compilam aqui). O compilador é o mesmo do servidor e não alcança módulos do Node
 * (`compiler/browser-graph.test.ts`).
 *
 * Nos motores Python (o Turtle na Etapa 4.1 e o Pygame Zero), o Python passa pelo mesmo analisador
 * do parser de servidor, no quadro de análise da distribuição Python aprovada do projeto
 * (`python/language/analysisParser.ts`).
 */
import {
  type ServerPythonParser,
  ServerPythonSyntaxError,
} from '../../../python/language/serverSyntaxError'
import type { World3dCollisionMapExport } from '../../world-3d/runtimeContract'
import {
  compileMultiplayerProject,
  isCampaignRefusal,
  isMoldaSceneRefusal,
  isWorldBudgetRefusal,
  MultiplayerPythonParserFailure,
} from '../compiler'
import {
  isLabPythonEngine,
  LabProblem,
  type labEngineDescriptor,
  labJavaScriptDescriptor,
  labSupport,
} from './labInputs'
import { readMoldaSceneInWorker } from './labMoldaScene'
import { labPythonDescriptor } from './labPython'
import type { LabCompiled } from './labSession'

const NO_PYTHON: ServerPythonParser = {
  parse: async () => {
    throw new LabProblem('python')
  },
}

export async function compileForLab(
  project: unknown,
  kernelHash: string,
  signal: AbortSignal,
  /** A foto do mundo gravado, tirada pelo laboratório num quadro escondido (só no Mundo 3D). */
  worldPhoto?: World3dCollisionMapExport,
  /** O parser do quadro de análise do projeto (só nos motores Python). */
  pythonParser?: ServerPythonParser,
): Promise<LabCompiled> {
  const declared = (project && typeof project === 'object' ? project : {}) as {
    readonly kind?: string
    readonly programmingLanguage?: string
    readonly runtime?: { readonly manifestSha256?: string }
    readonly installedExtensions?: readonly { readonly id: string; readonly version?: string }[]
    readonly tree?: unknown
  }
  const support = labSupport(declared)
  if (!support.ok) throw new LabProblem(support.code)
  const installed = declared.installedExtensions?.find((item) => item.id === support.engineId)
  if (!installed?.version) throw new LabProblem('engine', 'Motor sem versão instalada.')
  let descriptor: Awaited<ReturnType<typeof labEngineDescriptor>>
  if (isLabPythonEngine(support.engineId)) {
    if (!pythonParser) throw new LabProblem('failed', 'O laboratório não tem o analisador Python.')
    descriptor = labPythonDescriptor(
      support.engineId,
      installed.version,
      declared.runtime?.manifestSha256 ?? '',
    )
  } else descriptor = await labJavaScriptDescriptor(declared, support.engineId, installed.version)
  // O erro de sintaxe vira diagnóstico do compilador; aqui ele guarda o arquivo e a linha.
  let syntax: ServerPythonSyntaxError | null = null
  const watched: ServerPythonParser | undefined = pythonParser && {
    async parse(source, path, parseSignal) {
      try {
        return await pythonParser.parse(source, path, parseSignal)
      } catch (error) {
        if (error instanceof ServerPythonSyntaxError) syntax = error
        throw error
      }
    },
  }
  let result: Awaited<ReturnType<typeof compileMultiplayerProject>>
  try {
    result = await compileMultiplayerProject(
      { project, descriptor, kernelHash, minimumPlayers: 2 },
      {
        signal,
        pythonParser: watched ?? NO_PYTHON,
        ...(worldPhoto ? { captureWorld3dCollisionMap: async () => worldPhoto } : {}),
        // MP-36: o cenário do Molda é lido num Worker (o motor dos cenários fora do editor).
        readMoldaSceneCollision: readMoldaSceneInWorker,
      },
    )
  } catch (error) {
    if (error instanceof MultiplayerPythonParserFailure)
      throw error.reason instanceof LabProblem
        ? error.reason
        : new LabProblem('python-analyzer', error.message)
    throw error
  }
  const found = syntax as ServerPythonSyntaxError | null
  if (!result.ok && found) {
    const files = (project as { files?: Record<string, string> }).files ?? {}
    const text = files[found.location.path] ?? ''
    // A linha pela posição inicial (UTF-16) do trecho que o analisador apontou.
    let line = 1
    for (let index = 0; index < found.location.start && index < text.length; index++)
      if (text.charCodeAt(index) === 10) line++
    throw new LabProblem('python-syntax', found.message, { file: found.location.path, line })
  }
  if (!result.ok) {
    const detail = result.diagnostics.map((item) => item.message).join(' ')
    // MP-38: o mundo grande demais tem a própria frase, com o lugar e a sugestão do diagnóstico.
    if (isWorldBudgetRefusal(result.diagnostics))
      throw new LabProblem('world-budget', detail, { sugestao: detail })
    // MP-35: a aventura que não cabe na partida diz a fase, o lugar e o que trocar.
    if (isCampaignRefusal(result.diagnostics))
      throw new LabProblem('campaign', detail, { sugestao: detail })
    // Lote D e MP-36: o cenário do Molda diz o bloco e o que trocar (ou, no Jogo 3D, o que não
    // coube e onde); o mundo recusado por outra razão (o cenário do Molda na foto) diz o lugar e o
    // que mudar.
    if (isMoldaSceneRefusal(result.diagnostics))
      throw new LabProblem('scene', detail, { sugestao: detail })
    if (
      result.diagnostics.some((item) => item.path === '$.world' || item.path.startsWith('$.world.'))
    )
      throw new LabProblem('world-map', detail, { sugestao: detail })
    throw new LabProblem('rules', detail)
  }
  return {
    rules: result.rules,
    declarationRules: result.declarationRules,
    rulesHash: result.manifest.rulesHash,
    ...(result.world3dMap ? { world3dMap: result.world3dMap } : {}),
  }
}
