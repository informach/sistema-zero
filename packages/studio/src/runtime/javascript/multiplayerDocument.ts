import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import { hasRegionalPintaReference } from '../../core/pintaRegionalReference'
import type { Project } from '../../core/project'
import { assetManifest, soundManifest } from '../../core/projectAssets'
import { extensionBootstrapContext, uniqueExtensionIds } from '../../extensions/runtime'
import { resolveGameUiFontId } from '../../official-extensions/gameUiFonts/resolve'
import type { LocalMultiplayerExecution } from '../../official-extensions/multiplayer/bridge/localExecution'
import { prepareGame2dMultiplayerResources } from '../../official-extensions/multiplayer/preview/game2dPrelude'
import type { BuildPreviewDocInput } from '../../preview/bootstrap'
import type {
  PreviewDocumentRequest,
  PreviewDocumentResult,
} from '../../state/previewDocumentFactory'
import { sanitizeProjectForHost } from '../../state/projectValidation'
import { buildJavaScriptClassicDocument, loadJavaScriptClassicResources } from './classicDocument'

/** The mounted PreviewIframe calls this after its normal flush/save, with the same document recipe. */
export async function buildSavedGame2dMultiplayerDocument(
  project: Project,
  request: PreviewDocumentRequest,
  lifetime: AbortSignal,
  current: () => boolean,
  security: Pick<BuildPreviewDocInput, 'fetchAllowedOrigins' | 'loopBudgetMs' | 'securityProfile'>,
): Promise<PreviewDocumentResult> {
  const preparation = request.multiplayer
  if (!preparation) throw new Error('Esta execução não tem uma preparação Multiplayer.')
  const signal = AbortSignal.any([lifetime, preparation.signal])
  const live = () => !signal.aborted && current()
  if (!live()) return { unavailable: 'loading' }
  if (project.kind === 'pro' || project.assets?.some(hasRegionalPintaReference))
    throw new Error(
      'Este projeto precisa do executor aprovado para seus materiais. Seu projeto foi preservado.',
    )
  const ids = uniqueExtensionIds(
    (project.installedExtensions ?? []).map((extension) => extension.id),
  )
  let execution: LocalMultiplayerExecution | null = null
  function retire() {
    if (execution)
      void execution.close('replaced').catch((error) => {
        console.error('[multiplayer] a execução foi revogada, mas seu encerramento falhou', error)
      })
  }
  try {
    // Use the existing host boundary: transient room data must not reach compilation or storage.
    const snapshot = sanitizeProjectForHost(project)
    if (!snapshot)
      throw new Error('Não foi possível preparar este projeto. O original foi preservado.')
    const prepared = await preparation.prepare(copyStudioProjectJson(snapshot), signal)
    execution = prepared.execution
    if (!live()) {
      await execution.close('replaced')
      return { unavailable: 'loading' }
    }
    signal.addEventListener('abort', retire, { once: true })
    void execution.closed.then(() => {
      signal.removeEventListener('abort', retire)
    })
    const resources = await loadJavaScriptClassicResources(
      ids,
      resolveGameUiFontId({ files: project.files }),
      extensionBootstrapContext({
        html: project.files['index.html'],
        js: project.files['script.js'],
        extraFiles: project.extraFiles,
      }),
    )
    if (!live() || execution.signal.aborted) {
      await execution.close('replaced')
      return { unavailable: 'loading' }
    }
    const multiplayerResources = prepareGame2dMultiplayerResources(resources, ids, {
      parentOrigin: request.parentOrigin,
      context: execution.context,
      rules: execution.rules,
      declarationRules: prepared.declarationRules,
      initial: execution.initial,
      appearance: prepared.appearance,
      controls: prepared.controls,
    })
    return {
      execution,
      document: buildJavaScriptClassicDocument({
        ...security,
        html: project.files['index.html'],
        css: project.files['style.css'],
        js: request.transformScript(project.files['script.js']),
        resources: {
          ...multiplayerResources,
          extensionScripts: [...multiplayerResources.extensionScripts, ...request.trustedScripts],
        },
        extraFiles: project.extraFiles,
        parentOrigin: request.parentOrigin,
        assets: assetManifest(project.assets ?? []),
        sounds: soundManifest(project.assets ?? []),
        runtimeInspection: request.runtimeInspection === true,
      }),
    }
  } catch (error) {
    signal.removeEventListener('abort', retire)
    if (execution) {
      try {
        await execution.close('replaced')
      } catch (closingError) {
        throw new AggregateError(
          [error, closingError],
          'A preparação foi recusada e seu encerramento falhou.',
        )
      }
    }
    throw error
  }
}
