/**
 * A tabela dos motores que a prévia Multiplayer já roda com o programa real da criança (Etapa 3).
 * Cada linha baixa só o seu módulo (bootstrap empacotado e variante do runtime). Um motor novo
 * entra aqui, no gerador do bootstrap (`scripts/gen-multiplayer-bootstrap.ts`) e no laboratório
 * (`editorHost/labInputs.ts`), com a sua porta nativa.
 */
import type { JavaScriptClassicResources } from '../../../runtime/javascript/classicDocument'
import type { Game2dMultiplayerPreludeData } from './game2dBootstrap'

export type MultiplayerPreviewEngineId = 'game-2d' | 'game-2d-advanced' | 'game-3d'

export type PrepareEngineMultiplayerResources = (
  resources: JavaScriptClassicResources,
  extensionIds: readonly string[],
  data: Game2dMultiplayerPreludeData,
) => JavaScriptClassicResources

const LOADERS: Readonly<
  Record<MultiplayerPreviewEngineId, () => Promise<PrepareEngineMultiplayerResources>>
> = Object.freeze({
  'game-2d': async () => (await import('./game2dPrelude')).prepareGame2dMultiplayerResources,
  'game-2d-advanced': async () =>
    (await import('./gameKitPrelude')).prepareGameKitMultiplayerResources,
  'game-3d': async () => (await import('./game3dPrelude')).prepareGame3dMultiplayerResources,
})

export function isMultiplayerPreviewEngine(id: unknown): id is MultiplayerPreviewEngineId {
  return typeof id === 'string' && Object.hasOwn(LOADERS, id)
}

export function loadEngineMultiplayerPrelude(
  engineId: MultiplayerPreviewEngineId,
): Promise<PrepareEngineMultiplayerResources> {
  return LOADERS[engineId]()
}
