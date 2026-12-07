/**
 * Compilação das regras no navegador do editor (decisão de 06/12/2026: motores JavaScript
 * compilam aqui; o Python fica para depois). O compilador é o mesmo do servidor e não alcança
 * módulos do Node (`compiler/browser-graph.test.ts`).
 */
import type { World3dCollisionMapExport } from '../../world-3d/runtimeContract'
import { compileMultiplayerProject } from '../compiler'
import { LabProblem, labEngineDescriptor, labSupport } from './labInputs'
import type { LabCompiled } from './labSession'

export async function compileForLab(
  project: unknown,
  kernelHash: string,
  signal: AbortSignal,
  /** A foto do mundo gravado, tirada pelo laboratório num quadro escondido (só no Mundo 3D). */
  worldPhoto?: World3dCollisionMapExport,
): Promise<LabCompiled> {
  const declared = (project && typeof project === 'object' ? project : {}) as {
    readonly kind?: string
    readonly programmingLanguage?: string
    readonly installedExtensions?: readonly { readonly id: string; readonly version?: string }[]
  }
  const support = labSupport(declared)
  if (!support.ok) throw new LabProblem(support.code)
  const installed = declared.installedExtensions?.find((item) => item.id === support.engineId)
  if (!installed?.version) throw new LabProblem('engine', 'Motor sem versão instalada.')
  const descriptor = await labEngineDescriptor(support.engineId, installed.version)
  const result = await compileMultiplayerProject(
    { project, descriptor, kernelHash, minimumPlayers: 2 },
    {
      signal,
      pythonParser: {
        parse: async () => {
          throw new LabProblem('python')
        },
      },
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
