/**
 * MP-49: o que o "Baixar fonte" de um projeto Python com Multiplayer pede ao editor.
 *
 * - As regras: o mesmo compilador e o mesmo analisador Python do laboratório (`compileForLab`,
 *   no quadro de análise da distribuição aprovada do projeto), com o kernel qualificado.
 * - O kernel: o arquivo servido pelo app em `/multiplayer/`, conferido pelo hash.
 *
 * Os problemas viram `PythonMultiplayerLocalProblem` com a frase para quem baixou: a fonte é
 * baixada mesmo assim (o resgate do projeto nunca depende da partida).
 */
import { COMMITTED_KERNEL_HASH } from '@sistemazero/multiplayer-sim/committed-kernel'
import {
  type PythonMultiplayerEngineId,
  type PythonMultiplayerExportPort,
  PythonMultiplayerLocalProblem,
} from '../../../export/pythonMultiplayerLocal'
import type { StudioRuntimeEnvironment } from '../../../runtime/environment'
import { compileForLab } from './labCompile'
import { isLabPythonEngine, LabProblem, labSupport, loadCommittedKernel } from './labInputs'

type DownloadProject = {
  readonly id: string
  readonly kind?: string
  readonly programmingLanguage?: string
  readonly runtime?: { readonly manifestSha256?: string }
  readonly installedExtensions?: readonly { readonly id: string }[]
}

function phrase(error: unknown): string {
  if (!(error instanceof LabProblem)) return 'não deu para preparar as regras da partida agora.'
  switch (error.code) {
    case 'python-syntax':
      return `o arquivo ${error.params?.file} tem um erro de escrita do Python na linha ${error.params?.line}. Confira esse trecho e baixe de novo.`
    case 'rules':
      return `as regras do Multiplayer têm um problema (${error.detail ?? 'confira os blocos de regra'}).`
    case 'python':
    case 'python-pro':
      return 'o Multiplayer deste projeto não usa um dos cinco motores Python (Turtle, Pygame Zero, pygame-ce, Raylib 2D ou Raylib 3D).'
    case 'python-editor':
      return 'este editor não tem o ambiente Python do projeto.'
    case 'kernel':
      return 'não deu para carregar o kernel da partida. Tente baixar de novo.'
    case 'kernel-tampered':
      return 'o kernel da partida que chegou não é o desta versão do Estúdio (o arquivo foi alterado). Recarregue a página e baixe de novo.'
    default:
      return 'não deu para ler as regras do Python agora. Tente baixar de novo em instantes.'
  }
}

export function createPythonMultiplayerDownloadPort(options: {
  readonly environment: () => StudioRuntimeEnvironment | null | undefined
  readonly document: Document
  readonly fetcher?: (url: string, init: RequestInit) => Promise<Response>
}): PythonMultiplayerExportPort {
  return {
    async compile(project, signal) {
      const declared = project as DownloadProject
      const support = labSupport(declared)
      if (!support.ok || !isLabPythonEngine(support.engineId))
        throw new PythonMultiplayerLocalProblem(
          phrase(new LabProblem(support.ok ? 'python' : support.code)),
        )
      const controller = new AbortController()
      const abort = () => controller.abort(signal?.reason)
      signal?.addEventListener('abort', abort, { once: true })
      let opened: { dispose(): void } | null = null
      try {
        const [{ preparePythonExecutionSnapshot }, { openPythonAnalysisParser }] =
          await Promise.all([
            import('../../../runtime/python/snapshot'),
            import('./analysisParserHost'),
          ])
        const revision = (
          await preparePythonExecutionSnapshot(project, { signal: controller.signal })
        ).revision
        const parser = await openPythonAnalysisParser({
          environment: options.environment(),
          project: declared,
          revision,
          signal: controller.signal,
          title: 'Leitura das regras do Python',
          instanceId: 'multiplayer-download',
          document: options.document,
        })
        opened = parser
        const compiled = await compileForLab(
          project,
          COMMITTED_KERNEL_HASH,
          controller.signal,
          undefined,
          parser.parser,
        )
        return {
          engineId: support.engineId as PythonMultiplayerEngineId,
          rules: compiled.rules,
          rulesHash: compiled.rulesHash,
        }
      } catch (error) {
        signal?.throwIfAborted()
        throw new PythonMultiplayerLocalProblem(phrase(error))
      } finally {
        signal?.removeEventListener('abort', abort)
        opened?.dispose()
      }
    },
    async kernel(signal) {
      try {
        return await loadCommittedKernel(options.fetcher, signal)
      } catch (error) {
        signal?.throwIfAborted()
        throw new PythonMultiplayerLocalProblem(phrase(error))
      }
    },
  }
}
