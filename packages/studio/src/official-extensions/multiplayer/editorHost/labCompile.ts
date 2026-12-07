/**
 * Compilação das regras no navegador do editor (decisão de 06/12/2026: motores JavaScript
 * compilam aqui). O compilador é o mesmo do servidor e não alcança módulos do Node
 * (`compiler/browser-graph.test.ts`).
 *
 * No Turtle (Etapa 4.1), o Python passa pelo mesmo analisador do parser de servidor, no quadro de
 * análise da distribuição Python aprovada do projeto (`python/language/analysisParser.ts`).
 */
import type { ServerPythonParser } from '../../../python/language/serverSyntaxError'
import type { World3dCollisionMapExport } from '../../world-3d/runtimeContract'
import { compileMultiplayerProject } from '../compiler'
import { isLabPythonEngine, LabProblem, labEngineDescriptor, labSupport } from './labInputs'
import { labTurtleDescriptor } from './labPython'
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
  /** O parser do quadro de análise do projeto (só no Turtle). */
  pythonParser?: ServerPythonParser,
): Promise<LabCompiled> {
  const declared = (project && typeof project === 'object' ? project : {}) as {
    readonly kind?: string
    readonly programmingLanguage?: string
    readonly runtime?: { readonly manifestSha256?: string }
    readonly installedExtensions?: readonly { readonly id: string; readonly version?: string }[]
  }
  const support = labSupport(declared)
  if (!support.ok) throw new LabProblem(support.code)
  const installed = declared.installedExtensions?.find((item) => item.id === support.engineId)
  if (!installed?.version) throw new LabProblem('engine', 'Motor sem versão instalada.')
  let descriptor: Awaited<ReturnType<typeof labEngineDescriptor>>
  if (isLabPythonEngine(support.engineId)) {
    if (!pythonParser) throw new LabProblem('failed', 'O laboratório não tem o analisador Python.')
    descriptor = labTurtleDescriptor(installed.version, declared.runtime?.manifestSha256 ?? '')
  } else descriptor = await labEngineDescriptor(support.engineId, installed.version)
  const result = await compileMultiplayerProject(
    { project, descriptor, kernelHash, minimumPlayers: 2 },
    {
      signal,
      pythonParser: pythonParser ?? NO_PYTHON,
      ...(worldPhoto ? { captureWorld3dCollisionMap: async () => worldPhoto } : {}),
    },
  )
  if (!result.ok)
    throw new LabProblem('rules', result.diagnostics.map((item) => item.message).join(' '))
  return {
    rules: result.rules,
    declarationRules: result.declarationRules,
    rulesHash: result.manifest.rulesHash,
    ...(result.world3dMap ? { world3dMap: result.world3dMap } : {}),
  }
}
