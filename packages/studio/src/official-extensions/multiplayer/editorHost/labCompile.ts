/**
 * Compilação das regras no navegador do editor (decisão de 06/12/2026: motores JavaScript
 * compilam aqui; o Python fica para depois). O compilador é o mesmo do servidor e não alcança
 * módulos do Node (`compiler/browser-graph.test.ts`).
 */
import { compileMultiplayerProject } from '../compiler'
import { LabProblem, labEngineDescriptor, labSupport } from './labInputs'
import type { LabCompiled } from './labSession'

export async function compileForLab(
  project: unknown,
  kernelHash: string,
  signal: AbortSignal,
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
    },
  )
  if (!result.ok)
    throw new LabProblem('rules', result.diagnostics.map((item) => item.message).join(' '))
  return {
    rules: result.rules,
    declarationRules: result.declarationRules,
    rulesHash: result.manifest.rulesHash,
  }
}
