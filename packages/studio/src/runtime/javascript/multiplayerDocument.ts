import { inspectExtensionRoles } from '@sistemazero/core/multiplayer/composition'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import { hasRegionalPintaReference } from '../../core/pintaRegionalReference'
import type { Project } from '../../core/project'
import {
  asset3DManifest,
  assetManifest,
  assetMetaManifest,
  soundManifest,
} from '../../core/projectAssets'
import { criarTransporteDeCenas3D } from '../../core/scene3d/transporte'
import { extensionBootstrapContext, uniqueExtensionIds } from '../../extensions/runtime'
import { resolveGameUiFontId } from '../../official-extensions/gameUiFonts/resolve'
import type { LocalMultiplayerExecution } from '../../official-extensions/multiplayer/bridge/localExecution'
import {
  isMultiplayerPreviewEngine,
  loadEngineMultiplayerPrelude,
  MULTIPLAYER_PREVIEW_LOADING,
  pageRunsCodeWhileParsing,
} from '../../official-extensions/multiplayer/preview/enginePreludes'
import type { BuildPreviewDocInput } from '../../preview/bootstrap'
import { prepareEditableStudioProject } from '../../state/editableProjectValidation'
import type {
  PreviewDocumentRequest,
  PreviewDocumentResult,
} from '../../state/previewDocumentFactory'
import { buildJavaScriptClassicDocument, loadJavaScriptClassicResources } from './classicDocument'

/**
 * The mounted PreviewIframe calls this after its normal flush/save, with the same document recipe.
 * The primary engine picks its line in `enginePreludes.ts`; an engine without a native port is
 * refused before any room is prepared.
 */
export async function buildSavedMultiplayerDocument(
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
  let execution: LocalMultiplayerExecution | null = null
  function retire() {
    if (execution)
      void execution.close('replaced').catch((error) => {
        console.error('[multiplayer] a execução foi revogada, mas seu encerramento falhou', error)
      })
  }
  try {
    // Use the existing host boundary: transient room data must not reach compilation or storage.
    const snapshot = await prepareEditableStudioProject(project)
    if (!snapshot || snapshot.programmingLanguage === 'python')
      throw new Error('Não foi possível preparar este projeto. O original foi preservado.')
    if (!live()) return { unavailable: 'loading' }
    const ids = uniqueExtensionIds(
      (snapshot.installedExtensions ?? []).map((extension) => extension.id),
    )
    const roles = inspectExtensionRoles(ids)
    if (!roles.ok || !isMultiplayerPreviewEngine(roles.primaryId))
      throw new Error(
        'Este motor ainda não abre a partida com quatro jogadores. Seu projeto foi preservado.',
      )
    if (
      MULTIPLAYER_PREVIEW_LOADING[roles.primaryId] === 'module' &&
      pageRunsCodeWhileParsing(snapshot.files['index.html'], snapshot.extraFiles)
    )
      throw new Error(
        'Este projeto tem código na página (index.html), que ainda não abre a partida com quatro jogadores neste motor. Seu projeto foi preservado.',
      )
    const prepareEngine = await loadEngineMultiplayerPrelude(roles.primaryId)
    if (!live()) return { unavailable: 'loading' }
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
    const bootstrapContext = extensionBootstrapContext({
      html: snapshot.files['index.html'],
      js: snapshot.files['script.js'],
      extraFiles: snapshot.extraFiles,
    })
    // O cenário do Molda (MP-36): o mesmo transporte das cenas da prévia individual. O chão e as
    // paredes dele já estão nas regras (o kernel colide); o jogo da criança desenha o cenário.
    const cenas3d = criarTransporteDeCenas3D(snapshot.assets)
    const resources = await loadJavaScriptClassicResources(
      ids,
      resolveGameUiFontId({ files: snapshot.files }),
      bootstrapContext,
      !!cenas3d,
    )
    if (!live() || execution.signal.aborted) {
      await execution.close('replaced')
      return { unavailable: 'loading' }
    }
    const multiplayerResources = prepareEngine(resources, ids, {
      parentOrigin: request.parentOrigin,
      context: execution.context,
      rules: execution.rules,
      declarationRules: prepared.declarationRules,
      initial: execution.initial,
      appearance: prepared.appearance,
      controls: prepared.controls,
      ...(prepared.engineData === undefined ? {} : { engineData: prepared.engineData }),
    })
    return {
      execution,
      document: buildJavaScriptClassicDocument({
        ...security,
        html: snapshot.files['index.html'],
        css: snapshot.files['style.css'],
        js: request.transformScript(snapshot.files['script.js']),
        resources: {
          ...multiplayerResources,
          extensionScripts: [...multiplayerResources.extensionScripts, ...request.trustedScripts],
        },
        extraFiles: snapshot.extraFiles,
        parentOrigin: request.parentOrigin,
        assets: assetManifest(snapshot.assets ?? []),
        assetsMeta: assetMetaManifest(snapshot.assets ?? [], bootstrapContext),
        sounds: soundManifest(snapshot.assets ?? []),
        models3d: asset3DManifest(snapshot.assets ?? []),
        ...(cenas3d ? { cenas3d } : {}),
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
