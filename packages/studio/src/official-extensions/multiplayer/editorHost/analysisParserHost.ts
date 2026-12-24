/**
 * O parser Python do compilador das regras no editor: o quadro de análise (escondido) da
 * distribuição Python aprovada do projeto. É o mesmo para o laboratório das quatro telas e para o
 * pacote local do "Baixar fonte" (MP-49). `dispose` fecha a sessão e tira o quadro da página.
 */

import type { ServerPythonParser } from '../../../python/language/serverSyntaxError'
import type { StudioRuntimeEnvironment } from '../../../runtime/environment'
import { LabProblem } from './labInputs'

export async function openPythonAnalysisParser(input: {
  readonly environment: StudioRuntimeEnvironment | null | undefined
  readonly project: { readonly id: string; readonly runtime?: { readonly manifestSha256?: string } }
  readonly revision: string
  readonly signal: AbortSignal
  readonly title: string
  readonly instanceId: string
  readonly document: Document
}): Promise<{ readonly parser: ServerPythonParser; dispose(): void }> {
  const current = input.environment
  const manifest = input.project.runtime?.manifestSha256
  if (!current || !manifest)
    throw new LabProblem('python-editor', 'O editor não tem o ambiente Python deste projeto.')
  const resolved = await current.resolvePythonAnalysis(
    input.project as Parameters<typeof current.resolvePythonAnalysis>[0],
    input.signal,
  )
  const [{ preparePythonAnalysisSession }, { createAnalysisPythonParser }] = await Promise.all([
    import('../../../python/language/session'),
    import('../../../python/language/analysisParser'),
  ])
  const frame = input.document.createElement('iframe')
  frame.title = input.title
  frame.hidden = true
  input.document.body.append(frame)
  try {
    const session = await preparePythonAnalysisSession({
      frame,
      ...resolved,
      runtimeManifestSha256: manifest,
      signal: input.signal,
    })
    return {
      parser: createAnalysisPythonParser({
        session,
        projectId: input.project.id,
        revision: input.revision,
        instanceId: input.instanceId,
      }),
      dispose() {
        session.dispose()
        frame.remove()
      },
    }
  } catch (error) {
    frame.remove()
    throw error
  }
}
